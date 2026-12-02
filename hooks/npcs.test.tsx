import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'agent-npcs',
  component: 'Pane',
  requestId: 'agent-npcs',
  props: {
    title: 'Agent kəndi',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

test('a subagent appears as an NPC, shows its tool, then ends done', async ($, on) => {
  on('command.register', () => ({ value: { command: 'npc' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('agent.list', () => ({ value: [] }))
  on('clock.now', () => ({ value: 1_000_000 }))
  on('clock.every', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.spawn', () => ({ model: 'haiku', agentId: 'a1' }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn({ prompt: 'count files', description: 'Fayl sayı', subagentType: 'Explore' } as never)

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Fayl sayı/ }))?.text).toContain('Fayl sayı')
    expect((await ui.find({ type: 'Text', text: /işləyir/ })) !== undefined).toBe(true)
    await ui.unmount()
  }

  await $.tool.call({ tool: 'Glob', pattern: '**/*.ts', agentId: 'a1' })
  {
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    expect((await ui.find({ type: 'Text', text: /Glob/ }))?.text).toContain('**/*.ts')
    await ui.unmount()
  }

  await $.turn.complete({
    answer: '3',
    durationMs: 10,
    isAborted: false,
    turnId: 't1',
    agentId: 'a1',
    reason: 'answer',
  } as never)
  {
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    expect((await ui.find({ type: 'Text', text: /Hazırdır/ }))?.text).toContain('1 addım')
    await ui.unmount()
  }
})
