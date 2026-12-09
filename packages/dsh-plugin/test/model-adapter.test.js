/**
 * 模型适配器单测（Hark 2026-12-09）：mock llm.prepareCall 吐 text-delta，
 * 本地就能抓 ReferenceError / 空文本等问题，不靠真机重启。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { installModelAdapter } from '../index.js'

function fakeCtx(chunksFactory) {
  const calls = []
  const ctx = {
    logger: { info() {}, warn() {}, error() {} },
    get(name) {
      if (name === 'llm') {
        return {
          async prepareCall(config, signal, adjust) {
            calls.push({ phase: 'prepareCall', config })
            const controls = adjust ? adjust(config, { reasoning: { efforts: [{ id: 'low' }] } }) : config
            return {
              config: controls,
              async *stream(options) {
                calls.push({ phase: 'stream', options })
                for (const chunk of chunksFactory(options)) yield chunk
              },
            }
          },
        }
      }
      if (name === 'agentDefaultModel') {
        return { currentSelection: () => ({ provider: 'opencode-go', model: 'deepseek-v4.1-flash' }) }
      }
      return undefined
    },
  }
  return { ctx, calls }
}

test('适配器：prepareCall → stream 收 text-delta，返回文本与 model', async () => {
  const { ctx, calls } = fakeCtx(function* () {
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text: '你好' }
    yield { type: 'text-delta', index: 0, text: '，世界' }
    yield { type: 'finish', reason: { kind: 'stop' } }
  })
  const dispose = installModelAdapter(ctx)
  try {
    const complete = ctx.get('llm') ? undefined : undefined
    // 适配器通过 core.registerModelAdapter 注册；这里直接抓 adapter 的 complete：用宿主 llm 调用会绕圈，
    // 因此通过 installModelAdapter 返回的 disposer 之后从 core 侧调用。
    void complete
    const { core } = await import('../host/core.js')
    const result = await core.complete({ messages: [{ role: 'user', content: '你好' }], maxTokens: 1024, sessionId: 'vwb-demo-script' })
    assert.equal(String(result.text).trim(), '你好，世界')
    assert.equal(result.model, 'deepseek-v4.1-flash')
    const streamCall = calls.find((item) => item.phase === 'stream')
    assert.ok(streamCall, '必须真的走到 stream')
    assert.match(String(streamCall.options.sessionId), /^[0-9a-f-]{36}$/i, 'sessionId 必须是 UUID')
    assert.equal(streamCall.options.purpose, 'session-title')
  } finally {
    dispose?.()
  }
})

test('适配器：空文本报中文错（带 finish/usage/chunks）', async () => {
  const { ctx } = fakeCtx(function* () {
    yield { type: 'usage', usage: { inputTokens: 1, outputTokens: 0, totalTokens: 1 } }
    yield { type: 'finish', reason: { kind: 'error', failure: { code: 'INVALID_REQUEST' } } }
  })
  const dispose = installModelAdapter(ctx)
  try {
    const { core } = await import('../host/core.js')
    await assert.rejects(
      () => core.complete({ messages: [{ role: 'user', content: 'x' }], maxTokens: 1024 }),
      /模型返回为空（opencode-go\/deepseek-v4\.1-flash）/,
    )
  } finally {
    dispose?.()
  }
})
