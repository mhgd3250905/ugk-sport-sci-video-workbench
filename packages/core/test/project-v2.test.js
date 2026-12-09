/**
 * P4-E 单测：项目列表 UI-V2 口径（6 阶段 done 数、下一步/等你点、确认条关卡名）。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { projectV2View } from '../src/project-v2.js'

const mkProject = (states) => ({
  stage: (id) => ({ state: states[id] ?? 'todo' }),
})

test('6 阶段 done：brief done + copy needs_review → 1/6，下一步等口播定稿', () => {
  const view = projectV2View(mkProject({ brief: 'done', copy: 'needs_review' }), { previewAllPassed: false, previewConfirmed: false })
  assert.equal(view.total, 6)
  assert.equal(view.done, 1)
  assert.equal(view.nextText, '等你点：口播定稿')
  assert.equal(view.waitingGate, '口播定稿')
})

test('预览逐镜全过但未点：等你点：预览通过', () => {
  const view = projectV2View(mkProject({ brief: 'done', copy: 'done', storyboard: 'done' }), { previewAllPassed: true, previewConfirmed: false })
  assert.equal(view.nextText, '等你点：预览通过')
  assert.equal(view.stages.find((stage) => stage.key === 'preview').state, 'needs_review')
})

test('成片 QC 待确认：等你点：成片通过；全定则 6/6 可归档', () => {
  const waiting = projectV2View(mkProject({ brief: 'done', copy: 'done', storyboard: 'done', render: 'done', mux: 'done', qc: 'needs_review' }), { previewAllPassed: true, previewConfirmed: true })
  assert.equal(waiting.nextText, '等你点：成片通过')
  assert.equal(waiting.done, 5)
  const done = projectV2View(mkProject({ brief: 'done', copy: 'done', storyboard: 'done', render: 'done', mux: 'done', qc: 'done' }), { previewAllPassed: true, previewConfirmed: true })
  assert.equal(done.done, 6)
  assert.equal(done.delivered, true)
  assert.match(done.nextText, /6 个阶段已定/)
})

test('出片阶段：render/mux 决定 出片 状态，不出现 14 站文案', () => {
  const view = projectV2View(mkProject({ brief: 'done', copy: 'done', storyboard: 'done', render: 'running', mux: 'todo' }), { previewAllPassed: true, previewConfirmed: true })
  assert.equal(view.stages.find((stage) => stage.key === 'produce').state, 'running')
  assert.doesNotMatch(JSON.stringify(view), /14|S0[0-9]-|选题三件套|分镜素材表/)
})

test('预览没逐镜全过 / QC 没跑完：写「下一步」，不写「等你点」', () => {
  const preview = projectV2View(mkProject({ brief: 'done', copy: 'done', storyboard: 'done' }), { previewAllPassed: false, previewConfirmed: false })
  assert.equal(preview.nextText, '下一步：分镜预览')
  assert.equal(preview.waitingGate, '')
  const final = projectV2View(mkProject({ brief: 'done', copy: 'done', storyboard: 'done', render: 'done', mux: 'done', qc: 'todo' }), { previewAllPassed: true, previewConfirmed: true })
  assert.equal(final.nextText, '下一步：成片确认')
})
