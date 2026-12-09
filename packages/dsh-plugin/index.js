/**
 * 插件宿主入口。
 *
 * 职责刻意保持很小（薄适配）：
 *  1. 从 Config 里拿根目录与默认设置；
 *  2. 若宿主有 `ctx.llm`，把模型接进 core（工作台里用的就是开哥当前选的模型）；
 *  3. 注册 `/video-workbench/*` HTTP 路由（已过 connection 信任围栏）；
 *  4. 把所有业务逻辑委托给 `packages/core`（纯 Node，不依赖 DSH）。
 *
 * 之所以不在这里写业务：开哥要「以后别的模型也能接手」，所以任何能跑 Node 的
 * 环境都应该能用 `vwb` CLI 做完一期；插件只是把同一套 core 暴露成界面。
 */
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { appendFileSync } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'
import { core } from './host/core.js'
import { createService } from './host/service.js'
import { registerRoutes } from './host/routes.js'
import { installDshChat } from './host/chat-bridge.js'
import { createFinalAgent } from './host/final-agent.js'

/** 把任意名字（如 vwb-<slug>-<stage>）算成确定性 UUIDv5：同项目同阶段固定、不同则分开。 */
function uuidV5(name) {
  const namespace = '6ba7b810-9dad-11d1-80b4-00c04fd430c8' // RFC 4122 DNS namespace
  const hash = createHash('sha1').update(namespace + ':' + name).digest()
  const bytes = [...hash.subarray(0, 16)]
  bytes[6] = (bytes[6] & 0x0f) | 0x50
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('')
  return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20)
}

export const name = 'video-workbench'

// 等 commands 服务就绪再 apply（/vwb 命令注册需要；DSH 内置命令插件同款写法）
export const inject = ['commands']

/**
 * 把宿主模型接进 core 的 provider-agnostic 入口。
 *
 * 流式 chunk 的形状在不同 DSH 版本里可能略有差异，所以这里按「类型含 text 才收」
 * 的宽松策略累积；拿不到 `llm` 或模型选择时安静跳过（界面会显示"未配置模型"，
 * CLI 侧仍可用环境变量里的 key 走 HTTP）。
 *
 * @param {object} ctx
 * @param {Console} logger
 * @returns {() => void}
 */
export function installModelAdapter(ctx, logger) {
  const llm = ctx.get?.('llm')
  if (!llm) {
    logger.info?.('video-workbench: 宿主没有 llm 服务，模型阶段只在有环境变量 key 时可用。')
    return () => {}
  }
  const readDefault = () => {
    try {
      return ctx.get?.('agentDefaultModel')?.currentSelection?.() ?? null
    } catch {
      return null
    }
  }
  const startSelection = readDefault()
  if (!startSelection?.provider || !startSelection?.model) {
    logger.info?.('video-workbench: 读不到默认模型选择，模型阶段回退到环境变量 key。')
    return () => {}
  }

  const effortsOf = (info) => {
    const list = info?.reasoning?.efforts ?? info?.efforts ?? []
    return (Array.isArray(list) ? list : [])
      .map((e) => (typeof e === 'string' ? { id: e, name: e } : { id: String(e?.id ?? e?.value ?? ''), name: String(e?.label ?? e?.name ?? e?.id ?? '') }))
      .filter((e) => e.id !== '')
  }
  const withTimeout = (promise, ms) =>
    Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))])
  // 推理等级兜底（Hark 2026-12-09 开哥「推理等级无法选择」）：listModels/resolveModelInfo 不带 reasoning 时，
  // 用 prepareCall 的 controls 回调读真正的 model.reasoning.efforts（与 complete 里同一来源），只读不发请求，按模型缓存。
  const effortCache = new Map()
  const probeEfforts = async (provider, model) => {
    const key = `${provider}/${model}`
    if (effortCache.has(key)) return effortCache.get(key)
    let got = []
    if (typeof llm.prepareCall === 'function') {
      try {
        await withTimeout(
          Promise.resolve(
            llm.prepareCall({ provider, model, maxTokens: 16 }, undefined, (controls, info) => {
              got = effortsOf(info)
              return controls
            }),
          ),
          6000,
        )
      } catch {
        /* ignore */
      }
    }
    if (got.length > 0) effortCache.set(key, got)
    return got
  }

  const adapter = {
    name: 'dsh',
    model: startSelection.model,
    /** 各环节选 AI：列出 DSH 里所有提供方的模型与推理等级（与 DSH 自己的模型选择器同源）。 */
    async catalog() {
      const def = readDefault() ?? startSelection
      /** @type {any[]} */
      let providers = []
      try {
        providers = (await llm.listProviders?.()) ?? []
      } catch {
        providers = []
      }
      const out = []
      /** @type {Promise<void>[]} */
      const probes = []
      for (const p of Array.isArray(providers) ? providers : []) {
        const id = String(typeof p === 'string' ? p : p?.id ?? p?.name ?? '')
        if (!id) continue
        /** @type {any[]} */
        let models = []
        try {
          models = (await withTimeout(llm.listModels?.(id), 5000)) ?? []
        } catch {
          models = []
        }
        const list = []
        for (const m of Array.isArray(models) ? models : []) {
          const mid = String(typeof m === 'string' ? m : m?.id ?? m?.model ?? m?.name ?? '')
          if (!mid) continue
          let efforts = effortsOf(m)
          if (efforts.length === 0 && typeof llm.resolveModelInfo === 'function') {
            try {
              efforts = effortsOf(await withTimeout(llm.resolveModelInfo(id, mid), 3000))
            } catch {
              /* ignore */
            }
          }
          const entry = { id: mid, name: String((typeof m === 'object' && (m?.displayName ?? m?.label ?? m?.name)) || mid), efforts }
          if (efforts.length === 0 && probes.length < 60) {
            // 并发探测，整体最多等 3 秒，不拖慢模型列表
            probes.push(probeEfforts(id, mid).then((got) => {
              entry.efforts = got
            }))
          }
          list.push(entry)
        }
        if (list.length > 0) out.push({ id, name: String((typeof p === 'object' && (p?.displayName ?? p?.label ?? p?.name)) || id), models: list })
      }
      await Promise.all(probes)
      try {
        appendFileSync(join(tmpdir(), 'vwb-model-diag.log'), JSON.stringify({ at: new Date().toISOString(), kind: 'catalog', providers: out.map((p) => `${p.id}:${p.models.length}`), effortsCount: out.flatMap((p) => p.models.map((m) => `${p.id}/${m.id}:${m.efforts.length}`)).slice(0, 40), rawProviderSample: JSON.stringify(providers?.[0] ?? null).slice(0, 300) }) + '\n', 'utf8')
      } catch {
        /* ignore */
      }
      return {
        default: { provider: def?.provider ?? null, model: def?.model ?? null, effort: def?.reasoningEffort ?? null },
        providers: out,
      }
    },
    async complete({ messages, system, maxTokens, signal, sessionId: requestedSessionId, route }) {
      // 各环节可单独指定 AI（route），没指定就用 DSH 当前默认模型（每次现读，开哥在 DSH 里切了默认也跟着走）
      const def = readDefault() ?? startSelection
      const selection =
        route && route.provider && route.model
          ? { provider: String(route.provider), model: String(route.model), reasoningEffort: route.effort ?? null }
          : { provider: def.provider, model: def.model, reasoningEffort: null } // 默认仍取最快一档（与原行为一致，避免 150 秒超时）
      // 完全照抄 DSH 会话标题（dsh-session-title-llm/lib/index.js:180-220）：
      //   prepareCall + reasoningEffort（取 model.reasoning.efforts[0]）+ purpose:'session-title' + 小预算
      const toBlocks = (content) =>
        typeof content === 'string' ? [{ type: 'text', text: content }] : content
      const requestMessages = (Array.isArray(messages) ? messages : [])
        .filter((message) => message && message.role !== 'system')
        .map((message) => ({ role: message.role, content: toBlocks(message.content) }))
      const systemText =
        typeof system === 'string'
          ? system
          : (Array.isArray(messages) ? messages.find((m) => m?.role === 'system') : null)?.content
      // opencode-go 需要 x-opencode-session（DSH 会话 id 是 UUID）；项目/阶段派生的字符串不是合法会话 id，prepareCall 会校验失败
      const sessionId = typeof requestedSessionId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedSessionId)
        ? requestedSessionId
        : uuidV5(typeof requestedSessionId === 'string' && requestedSessionId !== '' ? requestedSessionId : randomUUID())
      const runOnce = async (budget) => {
        const started = Date.now()
        /** @type {Record<string, number>} */
        const counts = {}
        /** @type {string[]} */
        const parts = []
        /** @type {string[]} */
        const blockTexts = []
        let finishRaw = ''
        let usageRaw = ''
        let failure = ''
        /** @type {any} */
        let call = null
        let usedEffort = null
        try {
          call = await llm.prepareCall(
            { provider: selection.provider, model: selection.model, maxTokens: budget },
            signal,
            (controls, model) => {
              const supported = model?.reasoning?.efforts ?? []
              const wanted = selection.reasoningEffort
              const ok = wanted && supported.some((e) => (e?.id ?? e) === wanted)
              const effort = ok ? wanted : supported?.[0]?.id
              usedEffort = effort ?? null
              return effort === undefined ? controls : { ...controls, reasoningEffort: effort }
            },
          )
          const options = {
            ...call.config,
            messages: requestMessages,
            ...(typeof systemText === 'string' && systemText ? { system: systemText } : {}),
            purpose: 'session-title',
            sessionId,
            signal,
          }
          try {
            appendFileSync(
              join(tmpdir(), 'vwb-model-diag.log'),
              JSON.stringify({ at: new Date().toISOString(), kind: 'request', provider: selection.provider, model: selection.model, maxTokens: budget, purpose: options.purpose, reasoningEffort: usedEffort, systemLen: String(systemText ?? '').length, messageRoles: requestMessages.map((m) => m.role), sessionId, contentBlocks: requestMessages.map((m) => m.content.length) }) + '\n',
              'utf8',
            )
          } catch {
            /* ignore */
          }
          for await (const chunk of call.stream(options)) {
            const type = String(chunk?.type ?? 'unknown')
            counts[type] = (counts[type] || 0) + 1
            if (type === 'text-delta' && typeof chunk.text === 'string') parts.push(chunk.text)
            else if (type === 'block-end') {
              const block = chunk?.block
              if (block?.type === 'text' && typeof block.text === 'string') blockTexts.push(block.text)
            } else if (type === 'finish') {
              try {
                finishRaw = JSON.stringify(chunk.reason)
              } catch {
                finishRaw = String(chunk.reason ?? '')
              }
            } else if (type === 'usage') {
              try {
                usageRaw = JSON.stringify(chunk.usage)
              } catch {
                usageRaw = String(chunk.usage ?? '')
              }
            }
          }
        } catch (error) {
          failure = error instanceof Error ? error.message : String(error)
          try {
            appendFileSync(join(tmpdir(), 'vwb-model-diag.log'), JSON.stringify({ at: new Date().toISOString(), kind: 'prepare-or-stream-error', sessionId, message: failure, stack: error instanceof Error ? String(error.stack).slice(0, 900) : String(error) }) + '\n', 'utf8')
          } catch {
            /* ignore */
          }
        }
        const text = parts.join('') !== '' ? parts.join('') : blockTexts.join('\n')
        return { text, finishRaw, usageRaw, failure, counts, ms: Date.now() - started, budget, effort: usedEffort }
      }
      const diag = (entry) => {
        try {
          appendFileSync(
            join(tmpdir(), 'vwb-model-diag.log'),
            JSON.stringify({ at: new Date().toISOString(), kind: 'result', provider: selection.provider, model: selection.model, ...entry }) + '\n',
            'utf8',
          )
        } catch {
          /* ignore */
        }
      }
      // 正式路径预算（Hark 2026-12-09）：至少 4096，1024 只用于诊断
      let result = await runOnce(Math.max(Number(maxTokens) || 0, 4096))
      // 超时/被中止就不再重试：对话坞 150 秒已报错，再跑一次 8192 只会白白占模型（Hark 2026-12-09）
      if (!result.text.trim() && (signal?.aborted || /timeout|abort/i.test(result.failure))) {
        diag({ ...result, attempt: 1, aborted: Boolean(signal?.aborted), sample: '' })
        throw new Error('模型调用失败：' + (result.failure || '已中止'))
      }
      if (!result.text.trim()) {
        diag({ ...result, attempt: 1, sample: result.text.slice(0, 120) })
        const retry = await runOnce(8192)
        if (!retry.text.trim()) diag({ ...retry, attempt: 2, sample: retry.text.slice(0, 120) })
        result = retry.text.trim() !== '' ? retry : result
      }
      if (result.failure) throw new Error('模型调用失败：' + result.failure)
      if (result.text.trim() === '') {
        throw new Error('模型返回为空（' + selection.provider + '/' + selection.model + '），finish=' + (result.finishRaw || '{}') + '，usage=' + (result.usageRaw || '{}') + '，chunks=' + JSON.stringify(result.counts))
      }
      return { text: result.text, model: selection.model, provider: selection.provider, effort: result.effort ?? null }
    },
  }
  // 启动后后台预热一次目录（逐模型探推理等级并缓存），免得第一次打开弹层时推理等级为空（DS r19/r20）
  setTimeout(() => {
    Promise.resolve(adapter.catalog()).catch(() => {})
  }, 4000)
  return core.registerModelAdapter(adapter)
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{projectsRoot?: string, cacheRoot?: string}} [config]
 */
export function apply(ctx, config = {}) {
  const logger = ctx.logger ?? console
  const service = createService({ config, logger })

  ctx.effect(() => installModelAdapter(ctx, logger), 'video-workbench: model adapter')

  // 队列执行器：界面只入队，必须有东西消费队列。
  // 每 2 秒试跑一个任务；Queue 内部用 runner.lock 做全局串行，抢不到锁就跳过。
  ctx.effect(() => {
    let stopped = false
    const timer = setInterval(async () => {
      if (stopped) return
      try {
        const outcome = await service.runQueueOnce()
        if (outcome.ran) logger.info?.(`video-workbench: 队列跑完 ${outcome.job?.label ?? outcome.job?.id}（${outcome.job?.status}）`)
      } catch (error) {
        logger.warn?.('video-workbench: 队列执行出错', error)
      }
    }, 2000)
    timer.unref?.()
    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, 'video-workbench: queue runner')

  // UI v2：把阶段技能 / 项目上下文 / refs 工具 / 命令接进 DSH 对话。
  // 注意：必须在正常 apply 上下文里直接调用（ctx.inject 在 ctx.effect 回调里不生效），
  // 再把返回的 disposer 交给 effect 管理生命周期。
  const disposeChatBridge = installDshChat(ctx, { service, logger })
  ctx.effect(() => disposeChatBridge, 'video-workbench: dsh chat bridge')

  // 终稿：派给负责 AI（DSH 新会话）。服务调用时再取，缺 sessionController 时界面只给「导出交接包」。
  service.setFinalAgent(createFinalAgent(ctx, { logger, route: () => service.finalAgentRoute?.() ?? null }))

  registerRoutes(ctx, { service, logger })

  logger.info(
    `video-workbench: 已挂载 /video-workbench/*（项目根 ${service.roots.projectsRoot}，core ${service.coreVersion}）`,
  )
}
