/** 模型入口：配置解析、状态、HTTP 调用（用假 fetch，不联网）。 */
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  complete,
  getModelStatus,
  registerModelAdapter,
  resolveModelConfig,
} from '../src/llm.js'

afterEach(() => {
  registerModelAdapter(null)
})

test('resolveModelConfig：按优先级读环境变量，没有任何 key 就返回 null', () => {
  assert.equal(resolveModelConfig({}), null)
  assert.equal(resolveModelConfig({ VWB_LLM_API_KEY: '   ' }), null)

  const config = resolveModelConfig({ DEEPSEEK_API_KEY: 'sk-1' })
  assert.equal(config.provider, 'openai-compatible')
  assert.equal(config.apiKey, 'sk-1')
  assert.equal(config.baseUrl, 'https://api.deepseek.com/v1', '默认 baseURL')
  assert.equal(config.model, 'deepseek-chat', '默认 model')

  const custom = resolveModelConfig({
    VWB_LLM_API_KEY: 'k',
    VWB_LLM_BASE_URL: 'http://127.0.0.1:3425/v1/',
    VWB_LLM_MODEL: 'auto/deepseek-v4.1-flash',
  })
  assert.equal(custom.baseUrl, 'http://127.0.0.1:3425/v1', '末尾斜杠要去掉')
  assert.equal(custom.model, 'auto/deepseek-v4.1-flash')
})

test('getModelStatus：没配置时说清原因，配置后可用', () => {
  const missing = getModelStatus({})
  assert.equal(missing.available, false)
  assert.match(missing.reason, /VWB_LLM_API_KEY/)

  const ok = getModelStatus({ VWB_LLM_API_KEY: 'k', VWB_LLM_MODEL: 'm' })
  assert.equal(ok.available, true)
  assert.equal(ok.provider, 'openai-compatible')
  assert.equal(ok.model, 'm')
})

test('注册适配器后优先走适配器（DSH 场景），取消注册后回退', async () => {
  const calls = []
  registerModelAdapter({
    name: 'dsh',
    model: 'opencode-go/deepseek-v4.1-flash',
    async complete(request) {
      calls.push(request)
      return { text: '模型说：你好', model: 'opencode-go/deepseek-v4.1-flash' }
    },
  })
  const status = getModelStatus({})
  assert.equal(status.available, true)
  assert.equal(status.provider, 'dsh')

  const result = await complete({ messages: [{ role: 'user', content: 'hi' }], system: '你是助手' })
  assert.equal(result.text, '模型说：你好')
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0].messages[0], { role: 'system', content: '你是助手' }, 'system 要拼到最前')

  registerModelAdapter(null)
  assert.equal(getModelStatus({}).available, false)
})

test('没有凭据时抛 model-unavailable 业务码', async () => {
  await assert.rejects(() => complete({ messages: [{ role: 'user', content: 'x' }] }), (error) => {
    assert.equal(/** @type {any} */ (error).code, 'model-unavailable')
    return true
  })
})

test('HTTP 模式：请求形状正确，能取回文本与用量', async () => {
  const requests = []
  const fakeFetch = async (url, init) => {
    requests.push({ url, init })
    return {
      ok: true,
      async json() {
        return {
          choices: [{ message: { content: '好的' } }],
          usage: { prompt_tokens: 12, completion_tokens: 3 },
        }
      },
    }
  }

  const result = await complete({
    messages: [{ role: 'user', content: '写一句' }],
    system: '你是编辑',
    maxTokens: 128,
    env: { VWB_LLM_API_KEY: 'k', VWB_LLM_BASE_URL: 'http://x/v1', VWB_LLM_MODEL: 'm' },
    fetchImpl: fakeFetch,
  })

  assert.equal(result.text, '好的')
  assert.deepEqual(result.usage, { promptTokens: 12, completionTokens: 3 })
  assert.equal(requests.length, 1)
  assert.equal(requests[0].url, 'http://x/v1/chat/completions')
  const body = JSON.parse(requests[0].init.body)
  assert.equal(body.model, 'm')
  assert.equal(body.max_tokens, 128)
  assert.deepEqual(body.messages[0], { role: 'system', content: '你是编辑' })
  assert.equal(requests[0].init.headers.authorization, 'Bearer k')
})

test('HTTP 模式：非 2xx 抛中文错误并截断正文', async () => {
  const fakeFetch = async () => ({
    ok: false,
    status: 401,
    async text() {
      return 'invalid api key'
    },
  })
  await assert.rejects(
    () =>
      complete({
        messages: [{ role: 'user', content: 'x' }],
        env: { VWB_LLM_API_KEY: 'k' },
        fetchImpl: fakeFetch,
      }),
    /模型请求失败（HTTP 401）/,
  )
})
