import { FINAL_WORKSPACE_TITLE } from './final-agent.js'

const SCRIPT_TITLE = /^EP\.\d+ 对话·口播$/i

/** Match the live title, Workspace membership and the workbench's durable session mapping. */
export function scriptSessionDraft(ctx, service, agent) {
  const session = agent?.session
  if (!session || !agent.id) return null
  try {
    const title = ctx.get?.('sessionTitle')?.get?.(session)?.title
    if (!SCRIPT_TITLE.test(title ?? '')) return null
    const workspaces = ctx.get?.('workspaceRegistry')?.list?.() ?? []
    if (!workspaces.some((group) => group.title === FINAL_WORKSPACE_TITLE && group.sessionIds.includes(agent.id))) return null
    return service.scriptSessionDraft?.(agent.id, title) ?? null
  } catch {
    return null
  }
}

export function scriptSessionPrompt(draft) {
  if (!draft) return ''
  return [
    '【视频工作台 · 口播会话改稿】',
    `项目 slug：${draft.slug}；项目目录：${draft.dir}`,
    `当前文案版本：${draft.version ?? '无'}${draft.file ? `；lines.json 数据文件：${draft.file}` : ''}`,
    '必要时从这个文件读取当前稿。格式是按播出顺序排列的 JSON 数组，每项 {key, text, silent}：key 为句子 ID，text 为原文（保留 | 字幕、^ 画面标记），silent 为静音秒数或 null；保留已有逐句 rate/pitch。',
    '平时只讨论，不落盘。无论从会话还是对话坞发来，开哥的消息里明确要求更新或保存一版（如「更新一版」「存一版」「保存这版」），就调用一次 vwb_save_copy。否定、举例或普通改稿不是存稿要求；普通对话坞改稿仍走文字补丁。',
    '提交整份完整稿（包括未改的句子和静音行），不是片段或补丁。只用该工具存稿；不得批准或采用阶段、不得改其他阶段文件。',
    '存完只回复一句：新版本号、字数、估算时长、是否超预算；请开哥回工作台看新版，不要代点按钮。',
  ].join('\n')
}

const SAVE_PHRASE = /更新一版|更新这版|更新个版本|存一版|存这版|保存这版|保存一版|存成新版|另存一版/u
const NOT_A_REQUEST = /不|别|还没|如果|假如|要是|比如|例如|举例/u
export const DOCK_TEXT_ONLY_SUFFIX = '（本条只用文字回复，不调工具。）'

/** 对话坞路由与工具执行共用：只判本条用户要求，不判随坞附带的画布或格式。 */
export function isCopySaveRequest(text) {
  let body = String(text ?? '').replace(/\r\n/g, '\n').trim()
  if (body.endsWith(DOCK_TEXT_ONLY_SUFFIX)) {
    body = body.slice(0, -DOCK_TEXT_ONLY_SUFFIX.length)
    const start = body.lastIndexOf('\n\n要求：')
    if (start >= 0) body = body.slice(start + 2)
  }
  body = body.replace(/^要求[：:]\s*/u, '')
  return body.split(/[，,。.!！?？；;、\n]/u).some((clause) => {
    const phrase = SAVE_PHRASE.exec(clause)
    return phrase !== null && !NOT_A_REQUEST.test(clause.slice(0, phrase.index))
  })
}

function confirmedTurn(session) {
  const events = session.ownEvents?.() ?? []
  let latestHuman = null
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i]
    if (event.type === 'turn/end') return null
    if (event.type === 'turn/start') {
      const content = latestHuman?.content ?? []
      const text = content.filter((block) => block.type === 'text').map((block) => block.text).join('\n').trim()
      return isCopySaveRequest(text) ? event.seq : null
    }
    if (!latestHuman && event.type === 'user/message' && event.data?.source?.kind === 'user') latestHuman = event.data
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
    description: '把本口播会话的完整文案存成新版本并返回版本与预算；仅在收到明确存稿指令后使用。',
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
      if (!draft) throw new Error('仅限「视频工作台」下与项目绑定的口播会话。')
      const session = exec.agent.session
      const turn = confirmedTurn(session)
      if (turn == null) throw new Error('没看到存稿要求，请说『更新一版』')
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
