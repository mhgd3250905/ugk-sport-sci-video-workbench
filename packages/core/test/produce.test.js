/**
 * P4-B 单测：合成脚本顺序、跳过不跑、失败即停、单一重任务。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { produceFilm, planProduce, PRODUCE_STEP_KEYS } from '../src/produce.js'

const plan = [
  { key: 'mix', label: '混音', action: 'skip', reason: '复用' },
  { key: 'render', label: '渲染', action: 'run', reason: '' },
  { key: 'qc', label: 'QC', action: 'run', reason: '' },
]

test('计划含 skip：只跑未跳过的步骤', async () => {
  const calls = []
  const actions = {
    mix: async () => { calls.push('mix'); return { ok: true } },
    render: async () => { calls.push('render'); return { ok: true } },
    qc: async () => { calls.push('qc'); return { ok: true } },
  }
  const result = await produceFilm({ dir: 'x' }, { plan, actions })
  assert.deepEqual(calls, ['render', 'qc'])
  assert.equal(result.steps.find((step) => step.key === 'mix').skipped, true)
  assert.deepEqual(PRODUCE_STEP_KEYS, ['mix', 'render', 'qc'])
})

test('mix 失败 → render/qc 不跑，错误带步名与原始英文', async () => {
  const calls = []
  const actions = {
    mix: async () => { calls.push('mix'); throw new Error('ffmpeg loudnorm failed: -9.2 LUFS') },
    render: async () => { calls.push('render'); return { ok: true } },
    qc: async () => { calls.push('qc'); return { ok: true } },
  }
  await assert.rejects(
    () => produceFilm({ dir: 'x' }, { plan: [{ key: 'mix', label: '混音', action: 'run' }, { key: 'render', label: '渲染', action: 'run' }, { key: 'qc', label: 'QC', action: 'run' }], actions }),
    /合成失败（混音）：ffmpeg loudnorm failed/,
  )
  assert.deepEqual(calls, ['mix'])
})

test('QC 返回 ok=false → 合成失败', async () => {
  const actions = {
    mix: async () => ({ ok: true }),
    render: async () => ({ ok: true }),
    qc: async () => ({ ok: false, message: 'loudness out of range' }),
  }
  await assert.rejects(
    () => produceFilm({ dir: 'x' }, { plan: [{ key: 'mix', label: '混音', action: 'run' }, { key: 'render', label: '渲染', action: 'run' }, { key: 'qc', label: 'QC', action: 'run' }], actions }),
    /QC 未通过|loudness out of range/,
  )
})
