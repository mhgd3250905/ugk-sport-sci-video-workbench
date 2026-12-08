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
import { core } from './host/core.js'
import { createService } from './host/service.js'
import { registerRoutes } from './host/routes.js'
import { installDshChat } from './host/chat-bridge.js'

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
function installModelAdapter(ctx, logger) {
  const llm = ctx.get?.('llm')
  if (!llm) {
    logger.info?.('video-workbench: 宿主没有 llm 服务，模型阶段只在有环境变量 key 时可用。')
    return () => {}
  }
  let selection = null
  try {
    selection = ctx.get?.('agentDefaultModel')?.currentSelection?.() ?? null
  } catch {
    selection = null
  }
  if (!selection?.provider || !selection?.model) {
    logger.info?.('video-workbench: 读不到默认模型选择，模型阶段回退到环境变量 key。')
    return () => {}
  }

  return core.registerModelAdapter({
    name: 'dsh',
    model: selection.model,
    async complete({ messages, system, maxTokens, signal }) {
      // 照抄 DSH 会话标题生成（@deepseek-ai/dsh-session-title-llm/lib/index.js:181-220）：
      //   prepareCall -> call.stream({...call.config, messages, system, purpose}) -> 收 text-delta
      //   推理模型可能吃预算：maxTokens 至少 8192；chunk 类型计数/finish/异常写一行诊断日志。
      const toBlocks = (content) =>
        typeof content === 'string' ? [{ type: 'text', text: content }] : content
      const requestMessages = (Array.isArray(messages) ? messages : [])
        .filter((message) => message && message.role !== 'system')
        .map((message) => ({ role: message.role, content: toBlocks(message.content) }))
      const systemText =
        typeof system === 'string'
          ? system
          : (Array.isArray(messages) ? messages.find((m) => m?.role === 'system') : null)?.content
      const budget = Math.max(Number(maxTokens) || 0, 8192)
      const started = Date.now()
      /** @type {Record<string, number>} */
      const counts = {}
      let finished = ''
      let failure = ''
      /** @type {string[]} */
      const parts = []
      /** @type {string[]} */
      const blockTexts = []
      try {
        const call = await llm.prepareCall(
          { provider: selection.provider, model: selection.model, maxTokens: budget },
          signal,
          (controls) => controls,
        )
        const options = {
          ...call.config,
          messages: requestMessages,
          ...(typeof systemText === 'string' && systemText ? { system: systemText } : {}),
          purpose: 'video-workbench',
          signal,
        }
        for await (const chunk of call.stream(options)) {
          const type = String(chunk?.type ?? 'unknown')
          counts[type] = (counts[type] || 0) + 1
          if (type === 'text-delta' && typeof chunk.text === 'string') parts.push(chunk.text)
          else if (type === 'block-end') {
            // 有的适配器不吐 text-delta，只在 block-end 里给整块 text（会话标题用 BlockAssembler 能拿到，我们手动收集就要兜底）
            const block = chunk?.block
            if (block?.type === 'text' && typeof block.text === 'string') blockTexts.push(block.text)
          } else if (type === 'finish') finished = String(chunk.reason ?? '')
        }
      } catch (error) {
        failure = error instanceof Error ? error.message : String(error)
      }
      const text = parts.join('') !== '' ? parts.join('') : blockTexts.join('\n')
      try {
        appendFileSync(
          join(tmpdir(), 'vwb-model-diag.log'),
          JSON.stringify({ at: new Date().toISOString(), provider: selection.provider, model: selection.model, textLen: text.length, finish: finished, counts, failure: failure || null, sample: text.slice(0, 120) }) + '\n',
          'utf8',
        )
      } catch {
        /* 诊断写失败不影响主流程 */
      }
      logger?.info?.(
        'video-workbench: model ' + selection.provider + '/' + selection.model +
          ' text=' + text.length + ' finish=' + (finished || '-') + ' ms=' + (Date.now() - started) +
          ' chunks=' + JSON.stringify(counts) + (failure ? ' error=' + failure : ''),
      )
      if (failure) throw new Error(failure)
      return { text, model: selection.model }
    },
  })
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

  registerRoutes(ctx, { service, logger })

  logger.info(
    `video-workbench: 已挂载 /video-workbench/*（项目根 ${service.roots.projectsRoot}，core ${service.coreVersion}）`,
  )
}
