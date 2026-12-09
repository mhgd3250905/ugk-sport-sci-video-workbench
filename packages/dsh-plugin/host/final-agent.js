/**
 * 「派给负责 AI 做终稿」的 DSH 会话接口（Hark 2026-12-10 开哥）。
 *
 * 用 DSH 0.2.2 的 sessionController（DS 只读核对原文，见 docs/subsystems/session.zh.md:880-1017、
 * dsh-api-session-controller/src/types.ts:268-337）：
 *   create({ cwd, agentPreset? }) → { sessionId }；selectModel({ sessionId, provider, model })；
 *   prompt({ requestId, sessionId, mode: 'queue', content: [{ type: 'text', text }] }, signal) → { accepted: true }
 * 状态：ctx.agents.get(sessionId)?.status（'idle' | 'running'，runtime-types.ts:136）。
 * 最后一条回复：ctx.sessionQuery.readSurface(sessionId).events 里最后一条 assistant 文本（尽力而为，读不到就不给）。
 *
 * 服务都在调用时 ctx.get 取（不写进 inject）：缺服务时 available() = false，界面只给「导出交接包」。
 * DSH 没有打开单个会话的 URL（SPA 内存态），所以只回 sessionId，会话在 DSH 左侧会话列表里按标题找。
 */
import { randomUUID } from 'node:crypto'

const get = (ctx, name) => {
  try {
    return ctx.get?.(name) ?? ctx[name] ?? null
  } catch {
    return null
  }
}

/** 从会话事件里尽力取最后一条助手文字。事件形状随版本变，只收字符串文本。 */
export function lastAssistantText(events) {
  if (!Array.isArray(events)) return null
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i] ?? {}
    const role = e.role ?? e.message?.role ?? e.payload?.role ?? ''
    const kind = String(e.kind ?? e.type ?? '')
    if (role !== 'assistant' && !/assistant/i.test(kind)) continue
    const parts = e.content ?? e.message?.content ?? e.payload?.content ?? e.blocks ?? e.text
    if (typeof parts === 'string' && parts.trim()) return parts.trim()
    if (Array.isArray(parts)) {
      const text = parts.map((p) => (typeof p === 'string' ? p : p?.type === 'text' || typeof p?.text === 'string' ? p.text ?? '' : '')).join('').trim()
      if (text) return text
    }
  }
  return null
}

/**
 * @param {any} ctx
 * @param {{ logger?: any, route?: () => ({provider: string, model: string} | null), agentPreset?: string }} [options]
 */
export function createFinalAgent(ctx, options = {}) {
  const logger = options.logger ?? console
  return {
    label: 'DSH 会话',
    available() {
      const sc = get(ctx, 'sessionController')
      return Boolean(sc && typeof sc.create === 'function' && typeof sc.prompt === 'function')
    },
    async start({ title, prompt, cwd }) {
      const sc = get(ctx, 'sessionController')
      if (!sc) throw new Error('DSH 没有 sessionController 服务')
      const created = await sc.create({ cwd, ...(options.agentPreset ? { agentPreset: options.agentPreset } : {}) })
      const sessionId = created?.sessionId
      if (!sessionId) throw new Error('DSH 建会话没返回 sessionId')
      const route = options.route?.() ?? null
      if (route?.provider && route?.model && typeof sc.selectModel === 'function') {
        try {
          await sc.selectModel({ sessionId, provider: route.provider, model: route.model, ...(route.effort ? { reasoningEffort: route.effort } : {}) })
        } catch (error) {
          logger.warn?.(`video-workbench: 终稿会话选模型失败，用默认模型：${error?.message ?? error}`)
        }
      }
      const controller = new AbortController()
      const text = title ? `【${title}】\n${prompt}` : prompt
      const accepted = await sc.prompt({ requestId: randomUUID(), sessionId, mode: 'queue', content: [{ type: 'text', text }], clientTimeZone: 'Asia/Shanghai' }, controller.signal)
      if (accepted && accepted.accepted === false) throw new Error('DSH 没接受这条消息')
      return { sessionId, url: null }
    },
    async status(sessionId) {
      const agents = get(ctx, 'agents')
      const agent = agents?.get?.(sessionId)
      let lastText = null
      try {
        const surface = await get(ctx, 'sessionQuery')?.readSurface?.(sessionId)
        lastText = lastAssistantText(surface?.events)
      } catch {
        lastText = null
      }
      return { state: agent?.status ?? (agent ? 'idle' : 'unknown'), lastText }
    },
  }
}
