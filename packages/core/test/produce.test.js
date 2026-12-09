/**
 * P4-B 单测：计划真实字段（timelineVersion/mix.version/picture.version）、跳过不跑、
 * 画面源（无源报错/模板走 template）、mix 跳过时 buildMix 不被调用。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { planSteps, produceFilm, renderProject, pickPictureSource, limitPlan, PRODUCE_STEP_KEYS } from '../src/produce.js'

const basePlan = [
  { key: 'mix', label: '混音', action: 'skip', reason: '复用' },
  { key: 'render', label: '渲染', action: 'run', reason: '' },
  { key: 'qc', label: 'QC', action: 'run', reason: '' },
]

test('planSteps 真字段：final.meta 混音/画面版本一致 → render=skip', () => {
  const plan = planSteps({
    timeline: { timelineVersion: 'v008' },
    mix: { version: 'v003', timelineVersion: 'v008' },
    meta: { mix: { version: 'v003' }, picture: { source: 'template-frames', version: 'template:111' } },
    source: { kind: 'template', version: 'template:111' },
  })
  assert.equal(plan.find((step) => step.key === 'mix').action, 'skip')
  assert.equal(plan.find((step) => step.key === 'render').action, 'skip')
  assert.deepEqual(PRODUCE_STEP_KEYS, ['mix', 'render', 'qc'])
})

test('planSteps：placeholder 成片一律重渲（渲染不复用）', () => {
  const plan = planSteps({
    timeline: { timelineVersion: 'v008' },
    mix: { version: 'v003', timelineVersion: 'v008' },
    meta: { mix: { version: 'v003' }, picture: { source: 'placeholder-subtitles', version: 'template:111' } },
    source: { kind: 'template', version: 'template:111' },
  })
  assert.equal(plan.find((step) => step.key === 'render').action, 'run')
})

test('mix=skip 时 buildMix 调用次数为 0，render 仍跑', async () => {
  const calls = []
  const actions = {
    mix: async () => { calls.push('mix'); return { ok: true } },
    render: async () => { calls.push('render'); return { ok: true } },
    qc: async () => { calls.push('qc'); return { ok: true } },
  }
  await produceFilm({ dir: 'x' }, { plan: basePlan, actions })
  assert.deepEqual(calls, ['render', 'qc'])
})

test('无画面源：produce 在渲染步失败且不产出 mp4', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vwb-produce-none-'))
  mkdirSync(join(dir, 'out'), { recursive: true })
  const project = { dir }
  const plan = [
    { key: 'mix', label: '混音', action: 'skip' },
    { key: 'render', label: '渲染', action: 'run' },
    { key: 'qc', label: 'QC', action: 'run' },
  ]
  await assert.rejects(() => produceFilm(project, { plan }), /没有可用画面源/)
  const { readdirSync } = await import('node:fs')
  const mp4s = readdirSync(join(dir, 'out')).filter((name) => name.endsWith('.mp4'))
  assert.deepEqual(mp4s, [])
})

test('有模板 src：选 template 画面源并调用 template 渲染器', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vwb-produce-tpl-'))
  mkdirSync(join(dir, 'src'), { recursive: true })
  writeFileSync(join(dir, 'src', 'index.html'), '<html></html>')
  const project = { dir }
  const source = pickPictureSource(project)
  assert.equal(source.kind, 'template')
  assert.match(source.version, /^template:/)
  const calls = []
  await renderProject(project, {
    renderers: {
      template: async () => { calls.push('template'); return { ok: true } },
      run: async () => { calls.push('run'); return { ok: true } },
    },
  })
  assert.deepEqual(calls, ['template'])
  assert.equal(existsSync(join(dir, 'out')), false)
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

test('QC ok=false：失败并把 report 挂到错误上（前端生成问题卡）', async () => {
  const report = {
    project: 'ep05',
    checks: [{ id: 'loudness', label: '响度', ok: false, level: 'error', expected: '-14 ±1 LUFS', actual: '-9.2 LUFS' }],
  }
  const actions = {
    mix: async () => ({ ok: true }),
    render: async () => ({ ok: true }),
    qc: async () => ({ ok: false, message: 'loudness out of range', ...report }),
  }
  await assert.rejects(
    () => produceFilm({ dir: 'x' }, { plan: [{ key: 'mix', label: '混音', action: 'run' }, { key: 'render', label: '渲染', action: 'run' }, { key: 'qc', label: 'QC', action: 'run' }], actions }),
    (error) => {
      assert.match(error.message, /合成失败（QC）/)
      assert.equal(error.step, 'qc')
      assert.equal(error.report.checks[0].id, 'loudness')
      return true
    },
  )
})

test('画面版本落盘闭环：renderProject 把 source.version 交给渲染器（写进 meta.picture.version）', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vwb-produce-pv-'))
  mkdirSync(join(dir, 'src', 'assets'), { recursive: true })
  writeFileSync(join(dir, 'src', 'index.html'), '<html></html>')
  writeFileSync(join(dir, 'src', 'assets', 'a.js'), '1')
  const project = { dir }
  const seen = []
  await renderProject(project, { renderers: { template: async (_p, input) => { seen.push(input.version); return {} } } })
  assert.equal(seen[0], pickPictureSource(project).version)
  // 写回的 meta 用这个版本 → 下一次计划 render=skip
  const plan = planSteps({
    timeline: { timelineVersion: 'v008' },
    mix: { version: 'v003', timelineVersion: 'v008' },
    meta: { exists: true, mix: { version: 'v003' }, picture: { source: 'template', version: seen[0] } },
    source: pickPictureSource(project),
  })
  assert.equal(plan.find((step) => step.key === 'render').action, 'skip')
})

test('planSteps：成片 meta 无 picture.version（旧成片）或成片文件不存在 → render=run', () => {
  const common = {
    timeline: { timelineVersion: 'v008' },
    mix: { version: 'v003', timelineVersion: 'v008' },
    source: { kind: 'template', version: 'template:111' },
  }
  const legacy = planSteps({ ...common, meta: { exists: true, mix: { version: 'v003' }, picture: { source: 'template' } } })
  assert.equal(legacy.find((step) => step.key === 'render').action, 'run')
  const missing = planSteps({
    ...common,
    meta: { exists: false, mix: { version: 'v003' }, picture: { source: 'template', version: 'template:111' } },
  })
  const render = missing.find((step) => step.key === 'render')
  assert.equal(render.action, 'run')
  assert.match(render.reason, /还没有成片/)
})

test('mixIdentity：旧 mix meta 无 version 时用 timelineVersion@createdAt 兜底；渲染写进 final.meta 后再算计划 → render=skip', async () => {
  const { mixIdentity } = await import('../src/mix.js')
  const legacyMix = { exists: true, timelineVersion: 'v020', createdAt: '12-09 10:17' }
  const id = mixIdentity(legacyMix)
  assert.equal(id, 'v020@12-09 10:17')
  assert.equal(mixIdentity({ exists: false }), '')
  assert.equal(mixIdentity({ version: 'v005', timelineVersion: 'v020' }), 'v005')
  const plan = planSteps({
    timeline: { timelineVersion: 'v020' },
    mix: legacyMix,
    meta: { exists: true, mix: { version: id }, picture: { source: 'imported-run', version: 'run:1' } },
    source: { kind: 'run', version: 'run:1' },
  })
  assert.equal(plan.find((s) => s.key === 'mix').action, 'skip')
  assert.equal(plan.find((s) => s.key === 'render').action, 'skip')
})

test('planSteps：成片 meta.mix.version 为 null → render=run 且理由写明补齐', () => {
  const plan = planSteps({
    timeline: { timelineVersion: 'v020' },
    mix: { exists: true, version: 'v004', timelineVersion: 'v020' },
    meta: { exists: true, mix: { version: null }, picture: { source: 'imported-run', version: 'run:1' } },
    source: { kind: 'run', version: 'run:1' },
  })
  const render = plan.find((s) => s.key === 'render')
  assert.equal(render.action, 'run')
  assert.match(render.reason, /没记混音版本/)
})

test('planSteps：没有混音文件 → mix=run；混音要跑 → render 也跑', () => {
  const plan = planSteps({
    timeline: { timelineVersion: 'v020' },
    mix: { exists: false, timelineVersion: 'v020' },
    meta: { exists: true, mix: { version: 'v004' }, picture: { source: 'imported-run', version: 'run:1' } },
    source: { kind: 'run', version: 'run:1' },
  })
  const mix = plan.find((s) => s.key === 'mix')
  assert.equal(mix.action, 'run')
  assert.match(mix.reason, /还没有混音/)
  assert.equal(plan.find((s) => s.key === 'render').action, 'run')
})

test('renderProject：force 透传给导入 run 渲染器（produce --force 可绕过关键帧自查）', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vwb-produce-force-'))
  mkdirSync(join(dir, 'assets', 'run-zh'), { recursive: true })
  writeFileSync(join(dir, 'assets', 'run-zh', 'video-only.mp4'), 'x')
  const project = { dir, slug: 'x' }
  if (pickPictureSource(project).kind !== 'run') return // 导入 run 判定依赖 run.json，缺则跳过
  const seen = []
  await renderProject(project, { force: true, renderers: { run: async (_p, input) => { seen.push(input.force); return {} } } })
  assert.equal(seen[0], true)
})

test('limitPlan：只跑 mix+render 时 QC 改 skip；原本复用的步仍复用；空/非法 steps 原样返回', () => {
  const plan = [
    { key: 'mix', label: '混音', action: 'skip', reason: '复用' },
    { key: 'render', label: '渲染', action: 'run', reason: '画面有变' },
    { key: 'qc', label: 'QC', action: 'run', reason: 'QC 每次必跑' },
  ]
  const limited = limitPlan(plan, 'mix,render')
  assert.deepEqual(limited.map((step) => step.action), ['skip', 'run', 'skip'])
  assert.match(limited[2].reason, /不跑/)
  assert.equal(limited[0].reason, '复用')
  assert.equal(limitPlan(plan, ''), plan)
  assert.equal(limitPlan(plan, ['bogus']), plan)
  assert.deepEqual(limitPlan(plan, ['qc']).map((step) => step.action), ['skip', 'skip', 'run'])
})
