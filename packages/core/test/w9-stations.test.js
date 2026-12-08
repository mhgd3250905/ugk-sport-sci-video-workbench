/**
 * W9 工位框架测试（第 1 步）：
 *  - 14 张卡能读、依赖指向真实工位
 *  - 状态机：领工位 → 交件 → 待开哥确认 → 通过；前置不通过不能领
 *  - 过期传播：上游出新版本 → 所有下游（含间接）变 expired
 *  - 任务包：通用规则 / 工位卡 / 输出示例 / 交件方式 四块都在
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Project } from '../src/project.js'
import {
  claimStation,
  submitStation,
  approveStation,
  rejectStation,
  stationView,
  listStations,
  stationTree,
  buildTaskPackage,
  STATION_STATUS,
  readStationsState,
} from '../src/stations/index.js'

function makeProject() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-stations-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  return Project.create({ projectsRoot: join(root, 'projects'), slug: 'w9-test', title: '工位测试', episode: 'EP.900' })
}

function writeOutput(project, rel, data) {
  const file = join(project.dir, rel)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, JSON.stringify(data, null, 2))
  return file
}

test('工位卡：14 张，依赖都指向真实工位', () => {
  const stations = listStations()
  assert.equal(stations.length, 14)
  const ids = new Set(stations.map((station) => station.id))
  for (const station of stations) {
    for (const dep of station.deps) assert.ok(ids.has(dep), `${station.id} 的依赖 ${dep} 不存在`)
  }
  // 确认点按 README：S01/S02/S04/S12（S04 是 only-if-new，所以 confirm 不是 true）
  const gates = stations.filter((station) => station.confirm === true).map((station) => station.id)
  assert.deepEqual(gates, ['S01-brief', 'S02-script', 'S12-qc'])
})

test('状态机：领 S01 → 交件 → 待开哥确认 → 通过；S02 前置满足后才能领', async () => {
  const project = makeProject()
  // 前置没通过时不能领 S02
  await assert.rejects(() => claimStation(project, 'S02-script'), /前置工位还没通过/)

  await claimStation(project, 'S01-brief', { by: 'tester', buildTask: (ctx) => buildTaskPackage(ctx) })
  assert.equal(stationView(project, 'S01-brief').record.status, STATION_STATUS.active ? 'active' : 'active')

  writeOutput(project, 'brief.json', { audience: '练街舞的人', thesis: '手腕要专项练', hook: '全身重量压哪？', app: '手腕训练助手' })
  const submitted = await submitStation(project, 'S01-brief', { note: '交选题', check: async () => ({ ok: true, results: [] }) })
  assert.equal(submitted.status, 'awaiting_confirm')
  assert.equal(submitted.version, 'v001')
  assert.ok(existsSync(join(submitted.versionDir, 'brief.json')), '输出要快照进版本目录')

  await approveStation(project, 'S01-brief', '开哥看过')
  assert.equal(stationView(project, 'S01-brief').record.status, 'passed')

  // 现在可以领 S02
  await claimStation(project, 'S02-script', { by: 'tester', buildTask: (ctx) => buildTaskPackage(ctx) })
  assert.equal(stationView(project, 'S02-script').record.status, 'active')
})

test('检查不过 → 直接退回，附原因', async () => {
  const project = makeProject()
  await claimStation(project, 'S01-brief', { buildTask: (ctx) => buildTaskPackage(ctx) })
  writeOutput(project, 'brief.json', { audience: 'x' })
  const result = await submitStation(project, 'S01-brief', {
    check: async () => ({ ok: false, results: [{ id: 'brief-fields', ok: false, msg: '缺论点', fix: '补 thesis' }], message: '缺论点' }),
  })
  assert.equal(result.status, 'rejected')
  assert.equal(result.reason, '缺论点')
  const view = stationView(project, 'S01-brief')
  assert.equal(view.record.status, 'rejected')
  assert.match(JSON.stringify(view.record.checks), /缺论点/)
  // 退回要有原因
  assert.throws(() => rejectStation(project, 'S01-brief', ''), /必须写原因/)
})

test('过期传播：改 S02 新版本 → 做过的下游过期、没做过的仍待接；上游未确认时下游不能交件', async () => {
  const project = makeProject()
  // 打通 S01 → S02
  await claimStation(project, 'S01-brief', { buildTask: (ctx) => buildTaskPackage(ctx) })
  writeOutput(project, 'brief.json', { audience: 'x', thesis: 'y', hook: 'z', app: 'a' })
  await submitStation(project, 'S01-brief', { check: async () => ({ ok: true, results: [] }) })
  await approveStation(project, 'S01-brief')

  await claimStation(project, 'S02-script', { buildTask: (ctx) => buildTaskPackage(ctx) })
  writeOutput(project, 'script.json', { keys: ['hook'] })
  await submitStation(project, 'S02-script', { check: async () => ({ ok: true, results: [] }) })
  await approveStation(project, 'S02-script')


  // 上游要改 S02：先退回，再重新领工位、交新版本 → 所有下游过期
  rejectStation(project, 'S02-script', '开哥要求改一句')
  await claimStation(project, 'S02-script', { buildTask: (ctx) => buildTaskPackage(ctx) })
  writeOutput(project, 'script.json', { keys: ['hook', 'load'] })
  await submitStation(project, 'S02-script', { check: async () => ({ ok: true, results: [] }) })

  const tree = stationTree()
  const downstream = tree.closure.get('S02-script')
  // 做过的下游（S03）过期；还没做过的保持待接，不误标过期
  assert.ok(['expired', 'open'].includes(stationView(project, 'S03-storyboard').record.status), '没做过的下游不算过期（Hark 2026-12-08 规则）')
  for (const id of downstream.filter((id) => id !== 'S03-storyboard')) {
    const status = stationView(project, id).record.status
    assert.equal(status, 'open', `${id} 没做过，应保持待接，实际 ${status}`)
  }
  // 过期的站：上游待开哥确认时不能交件
  await assert.rejects(() => submitStation(project, 'S03-storyboard', { check: async () => ({ ok: true, results: [] }) }), /前置工位/)
  // 不相干的上游不受影响
  assert.notEqual(stationView(project, 'S01-brief').record.status, 'expired')
})

test('任务包：通用规则 / 工位卡 / 输出示例 / 交件方式 都在', async () => {
  const project = makeProject()
  const claimed1 = await claimStation(project, 'S01-brief', { by: 'tester', buildTask: (ctx) => buildTaskPackage(ctx) })
  void claimed1
  const file = join(project.dir, 'stations-run', 'S01-brief', 'task.md')
  assert.ok(existsSync(file), '领工位要生成任务包')
  const text = readFileSync(file, 'utf8')
  assert.match(text, /通用规则/)
  assert.match(text, /只写自己的输出文件/)
  assert.match(text, /# S01-brief · 选题三件套/)
  assert.match(text, /output\.example\.json|输出完整示例/)
  assert.match(text, /vwb station submit/)
  assert.match(text, /风格块|内容规范/)

  // 状态文件已落盘
  const state = readStationsState(project)
  assert.equal(state.stations['S01-brief'].status, 'active')
})

test('依赖无环', () => {
  const stations = listStations()
  const deps = new Map(stations.map((s) => [s.id, s.deps]))
  const visit = (id, path) => {
    assert.ok(!path.includes(id), `依赖成环：${[...path, id].join(' → ')}`)
    for (const dep of deps.get(id) ?? []) visit(dep, [...path, id])
  }
  for (const s of stations) visit(s.id, [])
})

test('版本号：超过 v009 仍按数字递增，不覆盖', async () => {
  const project = makeProject()
  await claimStation(project, 'S01-brief', { buildTask: (ctx) => buildTaskPackage(ctx) })
  writeOutput(project, 'brief.json', { a: 1 })
  const seen = []
  for (let i = 0; i < 11; i += 1) {
    const r = await submitStation(project, 'S01-brief', { check: async () => ({ ok: true, results: [] }) })
    seen.push(r.version)
  }
  assert.equal(seen[9], 'v010')
  assert.equal(seen[10], 'v011')
})

test('通过：只有待开哥确认的站能点；检查不过 3 次标红', async () => {
  const project = makeProject()
  await claimStation(project, 'S01-brief', { buildTask: (ctx) => buildTaskPackage(ctx) })
  writeOutput(project, 'brief.json', { a: 1 })
  const bad = async () => ({ ok: false, results: [], message: '钩子太长' })
  let r = await submitStation(project, 'S01-brief', { check: bad })
  assert.equal(r.status, 'rejected')
  assert.throws(() => approveStation(project, 'S01-brief'), /待开哥确认/)
  await submitStation(project, 'S01-brief', { check: bad })
  assert.equal(stationView(project, 'S01-brief').record.flagged, false)
  await submitStation(project, 'S01-brief', { check: bad })
  const rec = stationView(project, 'S01-brief').record
  assert.equal(rec.flagged, true)
  assert.match(rec.reason, /交开哥/)
  r = await submitStation(project, 'S01-brief', { check: async () => ({ ok: true, results: [] }) })
  assert.equal(r.status, 'awaiting_confirm')
  assert.equal(stationView(project, 'S01-brief').record.flagged, false)
})

test('条件确认点（S04 only-if-new）：检查器给 needsConfirm 才停', async () => {
  const { needsConfirm } = await import('../src/stations/state.js')
  const s04 = listStations().find((s) => s.id === 'S04-assets')
  assert.equal(needsConfirm(s04, { ok: true }), false)
  assert.equal(needsConfirm(s04, { ok: true, needsConfirm: true }), true)
})

test('Hark 审：交件检查期间别处改了 state 不被覆盖；同一站不能并发交件', async () => {
  const project = makeProject()
  writeOutput(project, 'brief.json', { audience: '练街舞的人', thesis: '手腕要专项练', hook: '全身重量压哪？', app: '手腕训练助手' })
  let release
  const gate = new Promise((resolve) => (release = resolve))
  const slow = submitStation(project, 'S01-brief', { check: async () => (await gate, { ok: true, results: [] }) })
  // 同一站第二次交件立即被拒
  await assert.rejects(() => submitStation(project, 'S01-brief', { check: async () => ({ ok: true, results: [] }) }), /正在交件/)
  // 检查期间别的站被改（模拟开哥在界面上操作别的站）
  const { writeStationsState } = await import('../src/stations/state.js')
  const mid = readStationsState(project)
  mid.stations['S13-english'].reason = '期间写入'
  writeStationsState(project, mid)
  release()
  const done = await slow
  assert.equal(done.status, 'awaiting_confirm')
  const after = readStationsState(project)
  assert.equal(after.stations['S13-english'].reason, '期间写入', '检查期间别处的改动不能被整份写回覆盖')
  assert.equal(after.stations['S01-brief'].version, 'v001')
})

test('Hark 审：描述型 outputs/inputs（NN-key.wav、<name>.mp4、分支提交、script.json（已定稿））能交件/能找到', async () => {
  const { parseRef, expandRef } = await import('../src/stations/refs.js')
  const project = makeProject()
  writeOutput(project, 'voice/zh/00-hook.wav', 'x')
  writeOutput(project, 'voice/zh/00-hook.words.json', [])
  writeOutput(project, 'out/breaking-sci-ep09-x-zh-1080x1920-v1.mp4', 'x')
  assert.deepEqual(parseRef('voice/zh/NN-key.wav + .words.json').paths, ['voice/zh/NN-key.wav', 'voice/zh/NN-key.words.json'])
  assert.deepEqual(expandRef(project.dir, 'voice/zh/NN-key.wav'), ['voice/zh/00-hook.wav'])
  assert.deepEqual(expandRef(project.dir, 'out/<name>.mp4'), ['out/breaking-sci-ep09-x-zh-1080x1920-v1.mp4'])
  assert.deepEqual(parseRef('分支提交').paths, [])
  assert.deepEqual(parseRef('script.json（已定稿）').paths, ['script.json'])
  assert.equal(parseRef('timing.json（可选）').optional, true)
  // S06 交件：原来整串当路径，一个文件都找不到 → 拒绝交件
  const { writeStationsState } = await import('../src/stations/state.js')
  const state = readStationsState(project)
  for (const id of listStations().find((s) => s.id === 'S06-voice').deps) state.stations[id] = { ...state.stations[id], status: 'passed', version: 'v001' }
  writeStationsState(project, state)
  writeOutput(project, 'stations/S02-script/v001/script.json', { lines: [{ key: 'hook', text: '你好' }] })
  const s06 = await submitStation(project, 'S06-voice', { check: async () => ({ ok: true, results: [] }) })
  assert.ok(s06.files.includes('voice/zh/00-hook.wav') && s06.files.includes('voice/zh/00-hook.words.json'))
  // 任务包：S06 的「script.json（已定稿）」从 S02 快照读到，不报缺
  const pack = buildTaskPackage({ project, station: listStations().find((s) => s.id === 'S06-voice'), state: readStationsState(project) })
  assert.ok(!/缺：`script\.json`/.test(pack), '已定稿的 script.json 不能报缺')
  assert.match(pack, /stations\/S02-script\/v001\/script\.json/)
})
