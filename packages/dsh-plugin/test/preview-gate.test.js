/**
 * P3 分镜预览门控单测。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { derivePreviewProgress, canClickPreviewGate, shotStateLabel } from '../client-src/lib/preview-gate.js'

test('逐镜进度：10/12 时不可点预览通过', () => {
  const progress = { total: 12, passed: 10, allPassed: false, shots: {} }
  const derived = derivePreviewProgress(progress)
  assert.equal(derived.passed, 10)
  assert.equal(derived.pending, 2)
  assert.equal(derived.gateEnabled, false)
  assert.equal(canClickPreviewGate(progress), false)
  assert.equal(derived.label, '10/12 逐镜通过')
})

test('逐镜进度：12/12 才可点', () => {
  const shots = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`s${i}`, { ok: true }]))
  const progress = { total: 12, allPassed: true, shots }
  assert.equal(derivePreviewProgress(progress).gateEnabled, true)
  assert.equal(canClickPreviewGate(progress), true)
})

test('没有分镜：不可点，文案明确', () => {
  assert.equal(canClickPreviewGate({ total: 0, shots: {} }), false)
  assert.equal(derivePreviewProgress({ total: 0 }).label, '还没有分镜')
})

test('单镜状态文案', () => {
  assert.equal(shotStateLabel({ ok: true }), '已通过')
  assert.equal(shotStateLabel({ ok: false }), '要改')
  assert.equal(shotStateLabel(null), '待看')
})
