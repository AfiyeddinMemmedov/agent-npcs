import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Npc, NpcStatus } from '../types'

const PANE = 'agent-npcs'
const TITLE = 'Agent kəndi'
const MAIN = 'main'

// Bump the shape tag when Npc's fields change: it declines older stored lists.
const npcs = atom({ plugin: 'agent-npcs', key: 'npcs' } as const, [], {
  shape: 'npcs-1',
})

// ---------- helpers ----------

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function short(text: string, max = 46): string {
  const one = text.replace(/\s+/g, ' ').trim()
  return one.length > max ? one.slice(0, max - 1) + '…' : one
}

function baseName(path: string): string {
  const parts = path.split(/[\\/]/)
  return parts[parts.length - 1] || path
}

/** One short line saying what a tool call is about. */
function describeCall(e: Record<string, unknown>): string {
  const pick = (k: string) => (typeof e[k] === 'string' ? (e[k] as string) : undefined)
  const path = pick('file_path') ?? pick('notebook_path') ?? pick('path')
  const text =
    pick('description') ??
    pick('command') ??
    (path ? baseName(path) : undefined) ??
    pick('pattern') ??
    pick('url') ??
    pick('query') ??
    pick('prompt') ??
    ''
  return short(text)
}

const NAMES = [
  'Lalə', 'Murad', 'Nərmin', 'Tural', 'Aysel', 'Orxan', 'Günel', 'Elvin',
  'Səbinə', 'Rauf', 'Fidan', 'Kamran', 'Leyla', 'Vüsal', 'Nigar', 'Ramil',
]

function npcName(id: string): string {
  return NAMES[hash(id) % NAMES.length] ?? 'Agent'
}

const STATUS_TEXT: Record<NpcStatus, string> = {
  running: 'işləyir',
  waiting: 'gözləyir',
  done: 'bitib',
  error: 'xəta',
}

const STATUS_COLOR: Record<NpcStatus, string> = {
  running: '#3fa66b',
  waiting: '#d9a03b',
  done: '#7d8aa0',
  error: '#d9534f',
}

function statusFromList(s: string): NpcStatus {
  if (s === 'running' || s === 'pending') return 'running'
  if (s === 'waiting' || s === 'idle') return 'waiting'
  if (s === 'failed' || s === 'killed') return 'error'
  return 'done'
}

// ---------- pixel-art sprite (original design: a capped clerk) ----------

const SPRITE = [
  '.....HH.....',
  '....HHHH....',
  '...HHHHHH...',
  '..CCCCCCCC..',
  '...ssssss...',
  '...sesses...',
  '...ssmmss...',
  '....ssss....',
  '..BBBBBBBB..',
  '.sBBbBBbBBs.',
  '.sBBBBBBBBs.',
  '...BBBBBB...',
  '...LL..LL...',
  '...FF..FF...',
]

const HATS = ['#e4572e', '#4e8fd6', '#8a5cc7', '#2fa38c', '#e0a526', '#d45a9a', '#5b6ee1', '#c46b3c']
const COATS = ['#3d5a80', '#6a994e', '#9c6644', '#5e548e', '#bc4749', '#386641', '#4a4e69', '#b56576']
const SKINS = ['#f3c9a4', '#d9a179', '#a8714f', '#f0d2b6']

function spriteSvg(npc: Npc, isHero: boolean): string {
  const h = hash(npc.id)
  const px = 5
  const pal: Record<string, string> = {
    H: isHero ? '#f2c14e' : (HATS[h % HATS.length] ?? '#e4572e'),
    C: isHero ? '#b8860b' : '#2b2d42',
    s: SKINS[(h >>> 4) % SKINS.length] ?? '#f3c9a4',
    e: '#1b1b1b',
    m: npc.status === 'error' ? '#7a1f1f' : '#9b4a3a',
    B: isHero ? '#7b2cbf' : (COATS[(h >>> 8) % COATS.length] ?? '#3d5a80'),
    b: '#f4f1de',
    L: '#2b2d42',
    F: '#4a3728',
  }
  const rects: string[] = []
  const legRects: string[] = []
  SPRITE.forEach((row, y) => {
    ;[...row].forEach((c, x) => {
      if (c === '.') return
      const r = `<rect x="${x * px}" y="${y * px}" width="${px}" height="${px}" fill="${pal[c]}"/>`
      if (c === 'L' || c === 'F') legRects.push(r)
      else rects.push(r)
    })
  })

  const w = 12 * px
  const top = 16 // room above the head for marks
  const H = 14 * px + top + 4
  let mark = ''
  let anim = ''
  let filter = ''
  if (npc.status === 'running') {
    anim = 'animation: bob .6s ease-in-out infinite;'
    // a small tool spark beside the hand
    mark = `<g class="spark"><rect x="${w - 4}" y="${top + 44}" width="4" height="4" fill="#ffd166"/><rect x="${w - 8}" y="${top + 40}" width="3" height="3" fill="#ffe8a3"/></g>`
  } else if (npc.status === 'waiting') {
    anim = 'animation: sway 2.4s ease-in-out infinite;'
    mark = `<text class="zz" x="${w - 14}" y="12" font-family="monospace" font-size="11" font-weight="bold" fill="#d9a03b">z z</text>`
  } else if (npc.status === 'done') {
    filter = 'filter: saturate(.35); opacity:.8;'
    mark = `<g><rect x="${w / 2 - 1}" y="0" width="2" height="14" fill="#555"/><rect x="${w / 2 + 1}" y="0" width="10" height="7" fill="#3fa66b"/><text x="${w / 2 + 2}" y="6" font-size="6" fill="#fff" font-family="monospace">✓</text></g>`
  } else {
    anim = 'animation: shake .35s linear infinite;'
    mark = `<text x="${w / 2 - 3}" y="13" font-family="monospace" font-size="14" font-weight="bold" fill="#d9534f">!</text>`
  }

  const css =
    '@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}' +
    '@keyframes sway{0%,100%{transform:rotate(0)}50%{transform:rotate(2deg)}}' +
    '@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}' +
    '@keyframes step{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}' +
    '@keyframes blink{0%,100%{opacity:1}50%{opacity:.15}}' +
    '@keyframes float{0%{transform:translateY(3px);opacity:.2}50%{opacity:1}100%{transform:translateY(-3px);opacity:.2}}' +
    `.body{transform-origin:${w / 2}px ${H}px;transform-box:view-box;${anim}${filter}}` +
    (npc.status === 'running' ? '.legs{animation:step .3s steps(2) infinite}' : '') +
    '.spark{animation:blink .4s steps(2) infinite}.zz{animation:float 2s ease-in-out infinite}'

  const shadow = `<ellipse cx="${w / 2}" cy="${H - 3}" rx="${w / 2.6}" ry="2.5" fill="rgba(0,0,0,.18)"/>`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" shape-rendering="crispEdges">` +
    `<style>${css}</style>${shadow}` +
    `<g class="body"><g transform="translate(0 ${top})">${rects.join('')}<g class="legs">${legRects.join('')}</g></g>${mark}</g>` +
    `</svg>`
  )
}

/** Terminal fallback: a tiny text NPC. */
function textFace(npc: Npc): string {
  switch (npc.status) {
    case 'running':
      return '(•̀ᴗ•́)⚒'
    case 'waiting':
      return '(-_-)zz'
    case 'done':
      return '(^‿^)✓'
    default:
      return '(°□°)!'
  }
}

function bubble(npc: Npc): string {
  if (npc.status === 'running') {
    if (npc.tool) return `${npc.tool}${npc.detail ? ': ' + npc.detail : ''}`
    return 'Düşünürəm…'
  }
  if (npc.status === 'waiting') return npc.id === MAIN ? 'Əmr gözləyirəm…' : 'Gözləyirəm…'
  if (npc.status === 'done') return `Hazırdır! (${npc.toolCount} addım)`
  return 'Xəta baş verdi!'
}

function age(npc: Npc, now: number): string {
  const end = npc.endedAt ?? now
  const s = Math.max(0, Math.round((end - npc.startedAt) / 1000))
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}d ${s % 60}s`
}

// ---------- state edits ----------

type Patch = Partial<Npc> & { id: string }

async function upsert($: EngineInterface, patch: Patch, init?: Omit<Npc, 'id'>) {
  await update($, npcs, list => {
    const at = list.findIndex(n => n.id === patch.id)
    if (at < 0) {
      if (!init) return list
      const fresh: Npc = { ...init, ...patch } as Npc
      return [...list, fresh].slice(-40)
    }
    return list.map((n, i) => (i === at ? ({ ...n, ...patch } as Npc) : n))
  })
}

// ---------- hooks ----------

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'npc',
      description: 'Agent NPC panelini aç (/npc) və ya bağla (/npc off)',
    })
    const now = await $.clock.now()
    await upsert(
      $,
      { id: MAIN },
      {
        name: 'Baş usta',
        kind: 'əsas sessiya',
        task: 'Sənin söhbətin',
        status: 'waiting',
        toolCount: 0,
        startedAt: now,
      },
    )
    void $.ui.open({ id: PANE, title: TITLE })

    // Keep NPCs honest with the engine's own agent list (waiting, failed, killed…).
    $.clock.every(2500, async () => {
      const agents = await $.agent.list()
      const t = await $.clock.now()
      await update($, npcs, list => {
        let changed = false
        const out = list.map(n => {
          const a = agents.find(x => x.id === n.id)
          if (!a) return n
          const st = statusFromList(a.status)
          if (st === n.status) return n
          // tool.call / turn.complete are fresher for running/done; trust the list for waiting/error.
          if (n.status === 'done' && st === 'running') return n
          changed = true
          return { ...n, status: st, endedAt: st === 'done' || st === 'error' ? n.endedAt ?? t : undefined }
        })
        for (const a of agents) {
          if (out.some(n => n.id === a.id)) continue
          changed = true
          out.push({
            id: a.id,
            name: a.name ?? npcName(a.id),
            kind: a.type,
            task: short(a.description || a.label, 60),
            status: statusFromList(a.status),
            toolCount: 0,
            startedAt: a.startTime,
          })
        }
        return changed ? out.slice(-40) : list
      })
    })

    return next(e)
  })

  on('command.run', { command: 'npc' }, async ($, e) => {
    const args = String((e as { args?: string }).args ?? '').trim().toLowerCase()
    if (args === 'off' || args === 'bağla' || args === 'close') {
      await $.ui.close({ id: PANE })
      return { text: 'NPC paneli bağlandı. Yenidən açmaq üçün: /npc' }
    }
    if (args === 'clear' || args === 'təmizlə') {
      await update($, npcs, list => list.filter(n => n.id === MAIN || n.status === 'running' || n.status === 'waiting'))
      return { text: 'Bitmiş NPC-lər təmizləndi.' }
    }
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: 'NPC paneli açıldı.' }
  })

  // A new agent appears as a new NPC.
  on('agent.spawn', async ($, e, next) => {
    const res = await next(e)
    if (res.agentId) {
      const now = await $.clock.now()
      await upsert(
        $,
        { id: res.agentId },
        {
          name: (e as { name?: string }).name ?? npcName(res.agentId),
          kind: e.subagentType || 'agent',
          task: short(String((e as { description?: string }).description ?? e.prompt ?? ''), 60),
          status: 'running',
          toolCount: 0,
          startedAt: now,
        },
      )
    }
    return res
  })

  on('turn.start', async ($, e, next) => {
    const id = (e as { agentId?: string }).agentId ?? MAIN
    await upsert($, { id, status: 'running', tool: undefined, detail: undefined, endedAt: undefined })
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const id = e.agentId ?? MAIN
    await update($, npcs, list =>
      list.map(n =>
        n.id === id
          ? { ...n, status: 'running', tool: e.tool, detail: describeCall(e as Record<string, unknown>), toolCount: n.toolCount + 1 }
          : n,
      ),
    )
    const ran = await next(e)
    if (ran.deny !== undefined || ran.isError) {
      await update($, npcs, list =>
        list.map(n => (n.id === id ? { ...n, detail: `${n.detail ?? ''} ✗`.trim() } : n)),
      )
    }
    return ran
  })

  on('turn.complete', async ($, e, next) => {
    const id = e.agentId ?? MAIN
    const now = await $.clock.now()
    const status: NpcStatus =
      e.reason === 'error' || e.reason === 'refusal'
        ? 'error'
        : id === MAIN
          ? 'waiting'
          : e.reason === 'aborted'
            ? 'error'
            : 'done'
    await upsert($, {
      id,
      status,
      tool: undefined,
      detail: undefined,
      endedAt: id === MAIN ? undefined : now,
    })
    return next(e)
  })

  // ---------- drawing ----------

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Text, Button } = els
    const list = await read($, npcs)
    const now = await $.clock.now()
    const Svg = 'Svg' in els ? els.Svg : undefined
    const isWidget = e.props.placement === 'widget'

    const hero = list.find(n => n.id === MAIN)
    const agents = list.filter(n => n.id !== MAIN)
    const ordered = [
      ...agents.filter(n => n.status === 'running' || n.status === 'waiting' || n.status === 'error'),
      ...agents.filter(n => n.status === 'done'),
    ]
    const working = agents.filter(n => n.status === 'running').length
    const done = agents.filter(n => n.status === 'done').length

    const card = (npc: Npc) => {
      const isHero = npc.id === MAIN
      const color = STATUS_COLOR[npc.status]
      return (
        <Box key={`npc-${npc.id}`} flexDirection="row" gap={1} borderStyle="round" borderColor={color} paddingX={1}>
          {Svg ? (
            <Svg
              source={spriteSvg(npc, isHero)}
              alt={`${npc.name}: ${STATUS_TEXT[npc.status]}`}
              width={isWidget ? 36 : 54}
            />
          ) : (
            <Text color={color}>{textFace(npc)}</Text>
          )}
          <Box flexDirection="column" flexGrow={1}>
            <Text>
              <Text weight="bold">{npc.name}</Text>
              <Text dimColor> · {npc.kind}</Text>
            </Text>
            <Text color={color}>
              ● {STATUS_TEXT[npc.status]} <Text dimColor>· {age(npc, now)}</Text>
            </Text>
            {!isWidget && npc.task ? <Text dimColor>📜 {npc.task}</Text> : null}
            <Text>💬 “{bubble(npc)}”</Text>
          </Box>
        </Box>
      )
    }

    if (isWidget) {
      const live = [hero, ...ordered].filter((n): n is Npc => !!n).slice(0, 4)
      return (
        <Box flexDirection="column" gap={1}>
          <Text weight="bold">
            {working} işləyir · {done} bitib
          </Text>
          {live.map(card)}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap={1}>
        <Text>
          <Text weight="bold">🏘 Agent kəndi</Text>
          <Text dimColor>
            {'  '}
            {working} işləyir · {agents.length - working - done} gözləyir/xəta · {done} bitib
          </Text>
        </Text>
        {hero ? card(hero) : null}
        {ordered.length === 0 ? (
          <Text dimColor>Hələ agent yoxdur. Subagent başladılanda burada NPC kimi görünəcək.</Text>
        ) : (
          ordered.map(card)
        )}
        {done > 0 ? (
          <Button
            key="clear"
            label="Bitmişləri təmizlə"
            onPress={async () => {
              await update($, npcs, l => l.filter(n => n.id === MAIN || n.status !== 'done'))
            }}
          />
        ) : null}
      </Box>
    )
  })
}
