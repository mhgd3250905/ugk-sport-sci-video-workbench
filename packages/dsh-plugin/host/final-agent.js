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
 *
 * 分组（开哥 2026-12-10 09:10）：只给 cwd 建的会话落「未分组」。左侧分组 = Workspace.sessionIds，组名 = Workspace.title
 * （dsh-client-ui-workspace/src/client/tree.ts:26-31、:347）。所以先 workspaceRegistry.create(项目根, '视频工作台')
 * 拿 id（同路径已存在时原样返回、不改 title，标题还是目录名就 setTitle），再 sessionController.create({ workspaceId })。
 * 会话标题用 sessionController.rename 钉成「EP.xxx 终稿 h###」，和工作台交接卡对得上。
 */
export const FINAL_WORKSPACE_TITLE = '视频工作台'
import { randomUUID } from 'node:crypto'

const get = (ctx, name) => {
  try {
    return ctx.get?.(name) ?? ctx[name] ?? null
  } catch {
    return null
  }
}

const SKIP_KEYS = new Set(['reasoning', 'thinking', 'thought', 'reasoningText', 'signature', 'redacted', 'toolCalls', 'tool_calls', 'input', 'arguments', 'id', 'seq', 'role', 'kind', 'type'])

/** 从一个事件/消息里取正文文字：认 text/content/blocks/parts/message/payload/data 各层，跳过 reasoning/thinking/工具参数。 */
export function eventText(node, depth = 0) {
  if (node == null || depth > 6) return ''
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map((p) => {
    if (p && typeof p === 'object' && /^(reasoning|thinking|tool)/i.test(String(p.type ?? ''))) return ''
    return eventText(p, depth + 1)
  }).join('')
  if (typeof node !== 'object') return ''
  for (const key of ['text', 'content', 'blocks', 'parts', 'message', 'payload', 'data', 'value', 'delta']) {
    if (SKIP_KEYS.has(key) || !(key in node)) continue
    const t = eventText(node[key], depth + 1)
    if (t.trim()) return t
  }
  return ''
}

const isAssistantEvent = (e) => {
  const role = e.role ?? e.message?.role ?? e.payload?.role ?? e.data?.role ?? e.payload?.message?.role ?? ''
  const kind = String(e.kind ?? e.type ?? e.event ?? e.name ?? '')
  return role === 'assistant' || /assistant/i.test(kind)
}

/** 从会话事件里尽力取最后一条助手文字。事件形状随版本变（role/content、kind=assistant/message + payload.text 等都认）。 */
export function lastAssistantText(events) {
  if (!Array.isArray(events)) return null
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i] ?? {}
    if (typeof e !== 'object' || !isAssistantEvent(e)) continue
    const text = eventText(e).trim()
    if (text) return text
  }
  return null
}

/** readSurface 的返回：events / items / messages / entries，或本身就是数组。 */
export function surfaceEvents(surface) {
  if (Array.isArray(surface)) return surface
  if (!surface || typeof surface !== 'object') return null
  for (const key of ['events', 'items', 'messages', 'entries', 'turns']) if (Array.isArray(surface[key])) return surface[key]
  return null
}

/** 诊断用：最后几条事件的形状（键名 + kind/type/role），不含正文。 */
export function describeEvents(events, n = 4) {
  if (!Array.isArray(events)) return { isArray: false, type: events === null ? 'null' : typeof events }
  const shape = (v, d = 0) => (v && typeof v === 'object' && !Array.isArray(v) && d < 2 ? Object.fromEntries(Object.keys(v).slice(0, 12).map((k) => [k, shape(v[k], d + 1)])) : Array.isArray(v) ? `array(${v.length})` : typeof v)
  return { length: events.length, tail: events.slice(-n).map((e) => ({ kind: e?.kind ?? e?.type ?? null, role: e?.role ?? e?.payload?.role ?? null, shape: shape(e) })) }
}


/** 会话事件里助手文字条数（判断这一轮是否有新回复）。 */
export function countAssistantTexts(events) {
  if (!Array.isArray(events)) return 0
  let n = 0
  for (let i = 0; i < events.length; i++) if (lastAssistantText([events[i]])) n++
  return n
}

/** 「视频工作台」分组：拿不到就返回 null，退回按 cwd 建（落未分组）。 */
export async function ensureWorkspace(ctx, root, logger = console, title = FINAL_WORKSPACE_TITLE, { rename = true } = {}) {
  const registry = get(ctx, 'workspaceRegistry')
  if (!root || !registry || typeof registry.create !== 'function') return null
  try {
    const workspace = await registry.create(root, title)
    if (!workspace?.id) return null
    const base = String(workspace.path ?? root).split(/[\\/]/).filter(Boolean).pop()
    // 已存在的同路径 Workspace 不会改名；还是默认目录名时才改，开哥自己改过的名字不动
    if (rename && workspace.title !== title && (!workspace.title || workspace.title === base) && typeof workspace.setTitle === 'function') {
      await workspace.setTitle(title)
    }
    return workspace.id
  } catch (error) {
    logger.warn?.(`video-workbench: 建「${title}」分组失败，会话会落在未分组：${error?.message ?? error}`)
    return null
  }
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
    /** route / workspaceTitle / renameWorkspace 可按次覆盖（派给 PoseHub 用自己的模型和分组，且不改已有分组名）。 */
    async start({ title, prompt, cwd, workspaceRoot, route: routeOverride, workspaceTitle, renameWorkspace = true, onCreated, rawPrompt = false, permission = null }) {
      const sc = get(ctx, 'sessionController')
      if (!sc) throw new Error('DSH 没有 sessionController 服务')
      const groupTitle = workspaceTitle || FINAL_WORKSPACE_TITLE
      const workspaceId = await ensureWorkspace(ctx, workspaceRoot, logger, groupTitle, { rename: renameWorkspace })
      const preset = options.agentPreset ? { agentPreset: options.agentPreset } : {}
      const created = await sc.create(workspaceId ? { workspaceId, ...preset } : { cwd, ...preset })
      const sessionId = created?.sessionId
      if (!sessionId) throw new Error('DSH 建会话没返回 sessionId')
      const route = routeOverride ?? options.route?.() ?? null
      if (route?.provider && route?.model && typeof sc.selectModel === 'function') {
        try {
          await sc.selectModel({ sessionId, provider: route.provider, model: route.model, ...(route.effort ? { reasoningEffort: route.effort } : {}) })
        } catch (error) {
          logger.warn?.(`video-workbench: 会话选模型失败，用默认模型：${error?.message ?? error}`)
        }
      }
      // 权限档（12-10 22:14 开哥：素材会话要「完全权限」）：create 没有权限字段，建好后用 permissionPresets.set 切
      if (permission) {
        try {
          const presets = get(ctx, 'permissionPresets')
          const agent = typeof sc.resolveAgent === 'function' ? await sc.resolveAgent(sessionId) : get(ctx, 'agents')?.get?.(sessionId)
          const session = agent?.session ?? agent
          if (!presets?.set || !session) throw new Error('拿不到 permissionPresets 或会话')
          presets.set(session, permission)
        } catch (error) {
          logger.warn?.(`video-workbench: 会话切权限「${permission}」失败，用默认档：${error?.message ?? error}`)
        }
      }
      if (title && typeof sc.rename === 'function') {
        try {
          await sc.rename({ sessionId, title })
        } catch (error) {
          logger.warn?.(`video-workbench: 终稿会话改标题失败：${error?.message ?? error}`)
        }
      }
      // Publish the workbench mapping before submitting the first prompt: the Agent can assemble immediately.
      onCreated?.(sessionId)
      const controller = new AbortController()
      const text = title && !rawPrompt ? `【${title}】\n${prompt}` : prompt
      const accepted = await sc.prompt({ requestId: randomUUID(), sessionId, mode: 'queue', content: [{ type: 'text', text }], clientTimeZone: 'Asia/Shanghai' }, controller.signal)
      if (accepted && accepted.accepted === false) throw new Error('DSH 没接受这条消息')
      return { sessionId, url: null, group: workspaceId ? groupTitle : null }
    },
    /** 往已有会话再发一条（对话坞复用 DSH 会话，开哥 12-10）。 */
    async send({ sessionId, text, route }) {
      const sc = get(ctx, 'sessionController')
      if (!sc) throw new Error('DSH 没有 sessionController 服务')
      if (route?.provider && route?.model && typeof sc.selectModel === 'function') {
        try {
          await sc.selectModel({ sessionId, provider: route.provider, model: route.model, ...(route.effort ? { reasoningEffort: route.effort } : {}) })
        } catch {
          /* 用会话当前模型 */
        }
      }
      if (typeof sc.resolveAgent === 'function') {
        try {
          await sc.resolveAgent(sessionId) // 冷恢复（DSH 重启后会话未加载）
        } catch {
          /* prompt 自己会报 */
        }
      }
      const accepted = await sc.prompt({ requestId: randomUUID(), sessionId, mode: 'queue', content: [{ type: 'text', text }], clientTimeZone: 'Asia/Shanghai' }, new AbortController().signal)
      if (accepted && accepted.accepted === false) throw new Error('DSH 没接受这条消息')
      return true
    },
    /** 会话快照：状态 + 助手回复条数 + 最后一条助手文字。 */
    async snapshot(sessionId) {
      const agent = get(ctx, 'agents')?.get?.(sessionId)
      let events = null
      try {
        events = surfaceEvents(await get(ctx, 'sessionQuery')?.readSurface?.(sessionId))
      } catch {
        events = null
      }
      return { exists: Boolean(agent || events), state: agent?.status ?? (agent ? 'idle' : 'unknown'), count: countAssistantTexts(events), lastText: lastAssistantText(events), shape: describeEvents(events) }
    },
    /** 停掉会话当前这一轮（DSH 各版本接口名不同，挨个试）。 */
    async interrupt(sessionId) {
      const sc = get(ctx, 'sessionController')
      const agent = get(ctx, 'agents')?.get?.(sessionId)
      const tries = [
        () => sc?.interrupt?.({ sessionId }),
        () => sc?.cancel?.({ sessionId }),
        () => sc?.stop?.({ sessionId }),
        () => agent?.interrupt?.(),
        () => agent?.abort?.(),
        () => agent?.cancel?.(),
      ]
      for (const attempt of tries) {
        try {
          const r = attempt()
          if (r === undefined) continue
          await r
          return true
        } catch (error) {
          logger.warn?.(`video-workbench: 停会话失败：${error?.message ?? error}`)
        }
      }
      return false
    },
    async status(sessionId) {
      const agents = get(ctx, 'agents')
      const agent = agents?.get?.(sessionId)
      let lastText = null
      try {
        const surface = await get(ctx, 'sessionQuery')?.readSurface?.(sessionId)
        lastText = lastAssistantText(surfaceEvents(surface))
      } catch {
        lastText = null
      }
      return { state: agent?.status ?? (agent ? 'idle' : 'unknown'), lastText }
    },
  }
}
