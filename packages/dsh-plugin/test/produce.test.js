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
// ── ⑤ 一键出片：串行计划 ─────────────────────────────────────────────
import { planOneClick, oneClickSummary, stepGate, materialStats, jobFailure, jobFinished } from '../client-src/lib/produce.js'

const fullFlow = (patch = {}) => ({
  voice: { total: 7, todo: 0, version: 'v002', complete: true, stale: false, ...(patch.voice ?? {}) },
  timeline: { version: 'v003', stale: false, staleReason: '', ...(patch.timeline ?? {}) },
  picture: { source: 'template', done: true, reason: '复用：混音与画面版本未变', ...(patch.picture ?? {}) },
  mix: {
    plan: [
      { key: 'mix', action: 'skip' },
      { key: 'render', action: 'skip' },
      { key: 'qc', action: 'run' },
    ],
    finalExists: true,
    qcOk: true,
    ...(patch.mix ?? {}),
  },
})

test('一键出片：全新项目（没配音）→ 四步全跑，原因写明', () => {
  const plan = planOneClick(
    fullFlow({
      voice: { todo: 7, complete: false, version: null },
      timeline: { version: null },
      picture: { done: false, reason: '还没有画面成片' },
      mix: { finalExists: false, qcOk: null },
    }),
  )
  assert.deepEqual(plan.map((step) => step.action), ['run', 'run', 'run', 'run'])
  assert.equal(plan[0].reason, '7 句待配')
  assert.equal(oneClickSummary(plan).runs, 4)
})

test('一键出片：全部完成且未过期 → 全复用，按钮说「没有要重跑的」', () => {
  const plan = planOneClick(fullFlow())
  assert.deepEqual(plan.map((step) => step.action), ['skip', 'skip', 'skip', 'skip'])
  assert.match(oneClickSummary(plan).reason, /没有要重跑/)
})

test('一键出片：配音好了、时间线过期 → 配音复用，时间线起往下全跑', () => {
  const plan = planOneClick(fullFlow({ timeline: { stale: true, staleReason: '配音比时间线新' } }))
  assert.deepEqual(plan.map((step) => step.action), ['skip', 'run', 'run', 'run'])
  assert.equal(plan[1].reason, '配音比时间线新')
})

test('一键出片：只差 QC 没过 → 只跑合成', () => {
  const plan = planOneClick(fullFlow({ mix: { qcOk: false } }))
  assert.deepEqual(plan.map((step) => step.action), ['skip', 'skip', 'skip', 'run'])
  assert.match(plan[3].reason, /QC 没过/)
})

test('一键出片：文案没句子 → 配音 blocked，下游全部 blocked 且带原因，按钮不能点', () => {
  const plan = planOneClick(fullFlow({ voice: { total: 0, todo: 0, complete: false } }))
  assert.deepEqual(plan.map((step) => step.action), ['blocked', 'blocked', 'blocked', 'blocked'])
  assert.match(plan[2].reason, /配音跑不了/)
  assert.equal(oneClickSummary(plan).ok, false)
  assert.equal(planOneClick(null)[0].action, 'blocked')
})

test('stepGate：各页签开始按钮的前置与置灰原因', () => {
  const fresh = fullFlow({ voice: { todo: 3, complete: false }, timeline: { version: null }, picture: { done: false }, mix: { finalExists: false } })
  assert.equal(stepGate(fresh, 'voice').ok, true)
  assert.match(stepGate(fresh, 'timeline').reason, /还差 3 句/)
  assert.match(stepGate(fresh, 'render').reason, /配音/)
  const voiced = fullFlow({ timeline: { version: null }, picture: { done: false }, mix: { finalExists: false } })
  assert.equal(stepGate(voiced, 'timeline').ok, true)
  assert.match(stepGate(voiced, 'render').reason, /先生成时间线/)
  assert.match(stepGate(fullFlow({ picture: { done: false }, mix: { finalExists: false } }), 'mix').reason, /先渲染画面/)
  assert.equal(stepGate(fullFlow(), 'mix').ok, true)
  assert.equal(stepGate(null, 'voice').ok, false)
})

test('materialStats：按 status 计数（missing/inbox/ready/stale）', () => {
  const stats = materialStats({ shots: [{ status: 'missing' }, { status: 'missing' }, { status: 'ready' }, { status: 'inbox' }, { status: 'stale' }] })
  assert.deepEqual(stats, { total: 5, missing: 2, inbox: 1, ready: 1, stale: 1 })
  assert.equal(materialStats(null).total, 0)
})

test('jobFailure：取队列 error / CLI 最后一条 JSON 的 error 与 QC 报告', () => {
  const job = {
    status: 'failed',
    exitSummary: { stdoutTail: '{"step":"plan"}\n{"step":"qc","status":"failed","error":"合成失败（QC）：响度超标","report":{"checks":[]}}', stderrTail: '' },
  }
  assert.equal(jobFailure(job).message, '合成失败（QC）：响度超标')
  assert.deepEqual(jobFailure(job).report, { checks: [] })
  assert.equal(jobFailure({ status: 'failed', error: '超时' }).message, '超时')
  assert.equal(jobFinished({ status: 'running' }), false)
  assert.equal(jobFinished({ status: 'completed' }), true)
})
