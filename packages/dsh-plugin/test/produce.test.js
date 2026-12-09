/**
 * P4-A 出片页纯函数单测：门控、任务串行、子页签状态。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canEnterProduce, canStartTask, hasActiveJob, tabStatus, PRODUCE_TABS, produceRefs } from '../client-src/lib/produce.js'

test('进入 ⑤ 必须预览通过', () => {
  assert.equal(canEnterProduce({ gates: { preview: false } }), false)
  assert.equal(canEnterProduce({ gates: { preview: true } }), true)
  assert.equal(canEnterProduce(null), false)
})

test('重任务串行：本子页有 pending/running 时不能再起', () => {
  const jobs = [{ stage: 'voice', status: 'running' }]
  assert.equal(hasActiveJob(jobs, 'voice'), true)
  assert.equal(canStartTask(jobs, 'voice'), false)
  assert.equal(canStartTask(jobs, 'render'), true)
  assert.equal(canStartTask([{ stage: 'voice', status: 'done' }], 'voice'), true)
})

test('子页签四个 + 状态标签', () => {
  assert.deepEqual(PRODUCE_TABS.map((tab) => tab.label), ['配音', '时间线', '画面', '合成'])
  const project = { stages: [{ id: 'voice', state: 'done' }, { id: 'render', state: 'running' }] }
  assert.equal(tabStatus(project, 'voice').label, '已完成')
  assert.equal(tabStatus(project, 'render').label, '进行中')
  assert.equal(tabStatus(project, 'mix').label, '待跑')
})

test('出片页 refs 结构：voice=原句 key、render=镜 id', () => {
  const refs = produceRefs({
    voiceLines: [{ key: 'hook', text: '开场', durationSeconds: 2.5 }],
    shots: [{ id: 'shot-01', text: '画面', frameRel: 'render/template/frames/shot-01.jpg' }],
  })
  assert.deepEqual(refs.map((item) => [item.kind, item.id]), [['voice', 'hook'], ['render', 'shot-01']])
})