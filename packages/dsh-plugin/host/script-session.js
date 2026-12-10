import { stageSessionBinding } from './stage-session.js'

/** 本期任一阶段会话都能存口播（开哥 12-10：各会话可管全阶段，只是优先管自己那步）。 */
export function scriptSessionDraft(ctx, service, agent) {
  return stageSessionBinding(ctx, service, agent)
}

/** 绑定为口播阶段的会话。 */
export function copySessionDraft(ctx, service, agent) {
  const binding = stageSessionBinding(ctx, service, agent)
  return binding?.stageId === 'copy' ? binding : null
}

/** 意图由口播技能理解；这里只找当前轮，用于写入去重。 */
function openTurn(session) {
  const events = session.ownEvents?.() ?? []
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].type === 'turn/end') return null
    if (events[i].type === 'turn/start') return events[i].seq
  }
  return null
}

const lineSchema = {
  type: 'object',
  properties: {
    key: { type: 'string' }, text: { type: 'string' }, silent: { type: ['number', 'null'] },
    rate: { type: 'string' }, pitch: { type: 'string' },
  },
  required: ['key', 'text', 'silent'],
  additionalProperties: false,
}

export function registerScriptSessionTool(ctx, tools, service) {
  const savedTurn = new WeakMap()
  return tools.register({
    name: 'vwb_save_copy',
    description: '把完整口播稿存成新版本并返回版本与预算；本期任一阶段会话可用，口播改稿一律走这里。',
    parameters: {
      type: 'object',
      properties: {
        lines: { type: 'array', items: lineSchema, minItems: 1, description: '整份口播行，含未改句、静音行及既有 key。' },
        note: { type: 'string', description: '简短改动备注，可省略。' },
      },
      required: ['lines'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: { version: { type: 'string' }, chars: { type: 'number' }, estimatedSeconds: { type: 'number' }, overBudget: { type: 'boolean' } },
        required: ['version', 'chars', 'estimatedSeconds', 'overBudget'],
        additionalProperties: false,
      },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    async execute(args, exec) {
      const draft = scriptSessionDraft(ctx, service, exec?.agent)
      if (!draft) throw new Error('仅限「视频工作台」下与项目绑定的阶段会话。')
      const session = exec.agent.session
      const turn = openTurn(session)
      if (turn == null) throw new Error('只能在当前会话轮次内存稿。')
      if (savedTurn.get(session) === turn) throw new Error('本轮已存稿或正在保存，不要重复存稿。')
      exec.signal?.throwIfAborted()
      savedTurn.set(session, turn)
      try {
        return await service.saveScriptSessionDraft(draft.slug, args?.lines, args?.note)
      } catch (error) {
        if (savedTurn.get(session) === turn) savedTurn.delete(session)
        throw error
      }
    },
  }, { when: ({ agent }) => scriptSessionDraft(ctx, service, agent) !== null })
}
