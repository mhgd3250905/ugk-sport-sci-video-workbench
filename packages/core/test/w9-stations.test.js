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

test('过期传播：改 S02 新版本 → S03/S06/S07/S08/S09/S10/S11/S12/S13/S14 全部过期', async () => {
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

  // 下游先做一站：S03 交件通过
  await claimStation(project, 'S03-storyboard', { buildTask: (ctx) => buildTaskPackage(ctx) })
  writeOutput(project, 'storyboard.json', { rows: [] })
  await submitStation(project, 'S03-storyboard', { check: async () => ({ ok: true, results: [] }) })
  assert.equal(stationView(project, 'S03-storyboard').record.status, 'passed')

  // 上游要改 S02：先退回，再重新领工位、交新版本 → 所有下游过期
  rejectStation(project, 'S02-script', '开哥要求改一句')
  await claimStation(project, 'S02-script', { buildTask: (ctx) => buildTaskPackage(ctx) })
  writeOutput(project, 'script.json', { keys: ['hook', 'load'] })
  await submitStation(project, 'S02-script', { check: async () => ({ ok: true, results: [] }) })

  const tree = stationTree()
  const downstream = tree.closure.get('S02-script')
  for (const id of downstream) {
    const status = stationView(project, id).record.status
    assert.equal(status, 'expired', `${id} 应该过期，实际 ${status}`)
  }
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
