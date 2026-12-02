export type NpcStatus = 'running' | 'waiting' | 'done' | 'error'

export type Npc = {
  /** agentId, or 'main' for the session itself */
  id: string
  name: string
  kind: string
  task: string
  status: NpcStatus
  tool?: string
  detail?: string
  toolCount: number
  startedAt: number
  endedAt?: number
}

declare module 'claude-code' {
  interface PluginState {
    'agent-npcs': { npcs: Shaped<Npc[]> }
  }
}
