/**
 * 模型调用的唯一入口（provider-agnostic）。
 *
 * 两条路：
 *  1. **DSH 内部**：插件启动时把 `ctx.llm.stream` 包一层，用 `registerModelAdapter()`
 *     注册进来。这样工作台里用的是开哥当前选的模型与凭据，不需要另配 key。
 *  2. **CLI / 无 DSH**：走 OpenAI 兼容 HTTP（`/chat/completions`），baseURL、model、
 *     key 全部从环境变量读（**绝不写进仓库**）。
 *
 * 注意：不引入任何 SDK 依赖，用全局 `fetch`。
 */

/** 环境变量优先级（先命中先用）。 */
const ENV = Object.freeze({
  apiKey: ['VWB_LLM_API_KEY', 'DEEPSEEK_API_KEY', 'OPENAI_API_KEY'],
  baseUrl: ['VWB_LLM_BASE_URL', 'DEEPSEEK_BASE_URL', 'OPENAI_BASE_URL'],
  model: ['VWB_LLM_MODEL', 'DEEPSEEK_MODEL', 'OPENAI_MODEL'],
})

const DEFAULT_BASE_URL = 'https://api.deepseek.com/v1'
const DEFAULT_MODEL = 'deepseek-chat'

/** @type {{name: string, model: string, complete: Function} | null} */
let adapter = null

/**
 * 注册一个外部适配器（DSH 插件用）。传 null 取消。
 * @param {{name: string, model: string, complete: (request: ModelRequest) => Promise<ModelResult>} | null} next
 */
export function registerModelAdapter(next) {
  adapter = next
  return () => {
    if (adapter === next) adapter = null
  }
}

/**
 * @typedef {object} ModelMessage
 * @property {'system'|'user'|'assistant'} role
 * @property {string} content
 */

/**
 * @typedef {object} ModelRequest
 * @property {ModelMessage[]} messages
 * @property {string} [system]
 * @property {number} [maxTokens]
 * @property {number} [temperature]
 * @property {AbortSignal} [signal]
 */

/**
 * @typedef {object} ModelResult
 * @property {string} text
 * @property {{promptTokens?: number, completionTokens?: number}} [usage]
 * @property {string} [model]
 */

/**
 * 解析 HTTP 模式下的配置。
 * @param {Record<string, string|undefined>} [env]
 */
export function resolveModelConfig(env = process.env) {
  const pick = (keys) => keys.map((key) => env[key]).find((value) => typeof value === 'string' && value.trim() !== '')
  const apiKey = pick(ENV.apiKey)
  if (!apiKey) return null
  return {
    provider: 'openai-compatible',
    apiKey: String(apiKey).trim(),
    baseUrl: String(pick(ENV.baseUrl) ?? DEFAULT_BASE_URL).replace(/\/+$/, ''),
    model: String(pick(ENV.model) ?? DEFAULT_MODEL).trim(),
  }
}

/**
 * 可选模型目录（各环节选 AI 用）。只有宿主适配器能列；CLI/HTTP 模式只有环境变量那一个。
 * @returns {Promise<{default: {provider: string|null, model: string|null, effort: string|null}, providers: Array<{id: string, name: string, models: Array<{id: string, name: string, efforts: Array<{id: string, name: string}>}>}>}>}
 */
export async function listModelCatalog(env = process.env) {
  if (adapter && typeof adapter.catalog === 'function') return adapter.catalog()
  const status = getModelStatus(env)
  if (!status.available) return { default: { provider: null, model: null, effort: null }, providers: [] }
  return {
    default: { provider: status.provider, model: status.model, effort: null },
    providers: [{ id: String(status.provider), name: String(status.provider), models: [{ id: String(status.model), name: String(status.model), efforts: [] }] }],
  }
}

/**
 * 模型是否可用（给界面显示）。
 * @param {Record<string, string|undefined>} [env]
 */
export function getModelStatus(env = process.env) {
  if (adapter) {
    return {
      available: true,
      provider: adapter.name,
      model: adapter.model,
      reason: '',
    }
  }
  const config = resolveModelConfig(env)
  if (config) {
    return { available: true, provider: config.provider, model: config.model, reason: '' }
  }
  return {
    available: false,
    provider: null,
    model: null,
    reason:
      '还没有配置模型：DSH 里请确认当前会话已选模型；命令行下请设置 VWB_LLM_API_KEY（以及可选的 VWB_LLM_BASE_URL / VWB_LLM_MODEL）。',
  }
}

/**
 * 跑一次补全。
 * @param {ModelRequest & {env?: Record<string, string|undefined>, fetchImpl?: typeof fetch}} request
 * @returns {Promise<ModelResult>}
 */
export async function complete(request) {
  const { messages, system, maxTokens = 2048, temperature = 0.7, signal, env, fetchImpl } = request
  const fullMessages = system ? [{ role: 'system', content: system }, ...messages] : messages

  if (adapter) {
    return adapter.complete({ messages: fullMessages, maxTokens, temperature, signal, sessionId: request.sessionId, purpose: request.purpose, route: request.route ?? null })
  }

  const config = resolveModelConfig(env ?? process.env)
  if (!config) {
    const error = new Error('没有可用的模型凭据')
    // @ts-expect-error 业务码
    error.code = 'model-unavailable'
    throw error
  }

  const doFetch = fetchImpl ?? globalThis.fetch
  if (typeof doFetch !== 'function') throw new Error('当前运行环境没有 fetch，无法调用模型')

  const response = await doFetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: fullMessages,
      max_tokens: maxTokens,
      temperature,
      stream: false,
    }),
    signal,
  })

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`模型请求失败（HTTP ${response.status}）：${body.slice(0, 200)}`)
  }
  const payload = await response.json()
  const text = String(payload?.choices?.[0]?.message?.content ?? '')
  return {
    text,
    usage: {
      promptTokens: payload?.usage?.prompt_tokens,
      completionTokens: payload?.usage?.completion_tokens,
    },
    model: config.model,
  }
}
