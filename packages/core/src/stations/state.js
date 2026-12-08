/**
 * W9 工位状态机（每个项目一份 `stations-state.json`）。
 *
 * 状态：待接 open → 进行中 active → 待检 checking → 通过 passed / 退回 rejected；
 *  - 确认点工位在待检之后多一个「待开哥确认」 awaiting_confirm；
 *  - 上游出新版本 → 下游（含间接）全部 expired（过期），重做前不能继续；
 *  - 每次交件自动 vNNN 版本，不覆盖；退回重做 = 新版本。
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { nowIso, readJson, writeJson } from '../atomic.js'
import { listStations, readStation, stationTree } from './loader.js'

export const STATION_STATUS = Object.freeze({
  open: '待接',
  active: '进行中',
  checking: '待检',
  awaiting_confirm: '待开哥确认',
  passed: '通过',
  rejected: '退回',
  expired: '过期',
})

/** 生成本工位「当前有效」的产物的基础目录（下游从这里读，等价于项目根）。 */
export function stationVersionDir(project, stationId, version) {
  return join(project.dir, 'stations', stationId, version)
}

/** 任务包路径。 */
export function stationTaskFile(project, stationId) {
  return join(project.dir, 'stations-run', stationId, 'task.md')
}

const STATE_FILE = 'stations-state.json'

function blankRecord() {
  return {
    status: 'open',
    version: null,
    claimedBy: null,
    checks: [],
    reason: '',
    handoff: { notes: '', questions: [] },
    expiredBy: [],
    updatedAt: null,
  }
}

/** 读项目工位状态（不存在就按工位卡初始化）。 */
export function readStationsState(project) {
  const loaded = readJson(join(project.dir, STATE_FILE), null)
  if (loaded && typeof loaded === 'object' && loaded.stations) {
    // 新加的工位卡补进状态（老项目兼容）
    for (const station of listStations()) {
      if (!loaded.stations[station.id]) loaded.stations[station.id] = blankRecord()
    }
    return loaded
  }
  const stations = {}
  for (const station of listStations()) stations[station.id] = blankRecord()
  return { schema: 'vwb.stations-state@1', updatedAt: null, stations }
}

export function writeStationsState(project, state) {
  state.updatedAt = nowIso()
  writeJson(join(project.dir, STATE_FILE), state)
  return state
}

/** 列出某工位已有版本。 */
export function listStationVersions(project, stationId) {
  const dir = join(project.dir, 'stations', stationId)
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^v\d{3,}$/.test(entry.name))
    .map((entry) => `v${Number(entry.name.slice(1))}`)
    .sort()
}

export function nextStationVersion(project, stationId) {
  const versions = listStationVersions(project, stationId)
  if (versions.length === 0) return 'v001'
  const last = Number(versions[versions.length - 1].slice(1))
  return `v${String(last + 1).padStart(3, '0')}`
}

/** 工位视图（给 CLI / 界面）。 */
export function stationView(project, ref, options = {}) {
  const station = readStation(ref, options)
  const state = readStationsState(project)
  const record = state.stations[station.id]
  const deps = station.deps.map((dep) => ({
    id: dep,
    status: state.stations[dep]?.status ?? 'open',
    version: state.stations[dep]?.version ?? null,
  }))
  const blockedBy = deps.filter((dep) => dep.status !== 'passed')
  return {
    station,
    record,
    deps,
    ready: blockedBy.length === 0,
    blockedBy,
    taskFile: stationTaskFile(project, station.id),
    versionDir: record.version ? stationVersionDir(project, station.id, record.version) : null,
  }
}

/** 全部工位视图。 */
export function listStationViews(project, options = {}) {
  return listStations(options).map((station) => stationView(project, station.id, options))
}

function save(project, state) {
  writeStationsState(project, state)
  project.save()
  return state
}

/**
 * 领工位：前置全通过；生成任务包；状态置进行中。
 *
 * @param {import('../project.js').Project} project
 * @param {string} ref
 * @param {{by?: string, stationsDir?: string, buildTask?: (ctx: any) => string}} [options]
 */
export async function claimStation(project, ref, options = {}) {
  const view = stationView(project, ref, options)
  if (!view.ready) {
    const missing = view.blockedBy.map((dep) => `${dep.id}（${STATION_STATUS[dep.status] ?? dep.status}）`).join('、')
    throw new Error(`前置工位还没通过，不能领：${missing}`)
  }
  if (view.record.status === 'passed') throw new Error(`工位 ${view.station.id} 已经通过；要重做请先 \`vwb station reject\`。`)
  const state = readStationsState(project)
  const record = state.stations[view.station.id]
  record.status = 'active'
  record.claimedBy = String(options.by ?? 'model').trim() || 'model'
  record.reason = ''
  record.updatedAt = nowIso()
  const taskFile = stationTaskFile(project, view.station.id)
  const text = options.buildTask
    ? options.buildTask({ project, station: view.station, state, view })
    : `# 任务包占位（${view.station.id}）\n\n（任务包生成器还没接上。）\n`
  mkdirSync(dirname(taskFile), { recursive: true })
  writeFileSync(taskFile, text, 'utf8')
  save(project, state)
  project.recordHistory({
    action: 'station-claim',
    stage: view.station.id,
    note: `领工位：${view.station.id}（${view.station.name}）`,
  })
  return { station: view.station, record, taskFile }
}

/** 交件时把项目里的输出文件快照进版本目录。 */
function snapshotOutputs(project, station, versionDir) {
  const saved = []
  for (const output of station.outputs) {
    const rel = String(output).trim()
    if (!rel) continue
    const from = join(project.dir, rel)
    if (!existsSync(from)) continue
    const to = join(versionDir, rel)
    mkdirSync(dirname(to), { recursive: true })
    const stat = statSync(from)
    if (stat.isDirectory()) {
      copyDir(from, to)
    } else {
      copyFileSync(from, to)
    }
    saved.push(rel)
  }
  return saved
}

function copyDir(from, to) {
  mkdirSync(to, { recursive: true })
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = join(from, entry.name)
    const target = join(to, entry.name)
    if (entry.isDirectory()) copyDir(source, target)
    else copyFileSync(source, target)
  }
}

/**
 * 交件：快照输出 → 新版本 → 待检；确认点进「待开哥确认」。
 * 有检查器就顺带跑（由 options.check 提供结果），失败直接退回。
 *
 * @param {import('../project.js').Project} project
 * @param {string} ref
 * @param {{note?: string, handoff?: any, check?: (ctx: any) => Promise<{ok: boolean, results: any[], message?: string}>}} [options]
 */
export async function submitStation(project, ref, options = {}) {
  const view = stationView(project, ref, options)
  const state = readStationsState(project)
  const record = state.stations[view.station.id]
  const version = nextStationVersion(project, view.station.id)
  const versionDir = stationVersionDir(project, view.station.id, version)
  mkdirSync(versionDir, { recursive: true })
  const files = snapshotOutputs(project, view.station, versionDir)
  if (files.length === 0) {
    throw new Error(
      `没找到任何输出文件（工位 ${view.station.id} 需要：${view.station.outputs.join('、')}；写到项目目录对应路径后再交件）。`,
    )
  }
  record.version = version
  record.updatedAt = nowIso()
  record.handoff = {
    notes: String(options.handoff?.notes ?? options.note ?? ''),
    questions: Array.isArray(options.handoff?.questions) ? options.handoff.questions.slice(0, 3) : [],
  }
  let checkResult = null
  if (typeof options.check === 'function') {
    checkResult = await options.check({ project, station: view.station, version, versionDir, state })
    record.checks = Array.isArray(checkResult?.results) ? checkResult.results : []
  }
  const failed = checkResult && checkResult.ok === false
  if (failed) {
    record.status = 'rejected'
    record.reason = String(checkResult.message ?? '自动检查未通过')
  } else if (view.station.confirm === true) {
    record.status = 'awaiting_confirm'
    record.reason = ''
  } else {
    record.status = 'passed'
    record.reason = ''
  }
  if (checkResult?.ok !== false) expireDownstream(state, view.station.id)
  writeStationsState(project, state)
  project.recordHistory({
    action: failed ? 'station-reject' : 'station-submit',
    stage: view.station.id,
    version,
    note: `交件 ${view.station.id} ${version}${failed ? '（检查未过）' : ''}`,
  })
  project.save()
  return { station: view.station, version, versionDir, files, status: record.status, checks: record.checks, reason: record.reason }
}

/** 上游出新版本 → 所有下游（含间接）置过期。 */
export function expireDownstream(state, stationId, options = {}) {
  const tree = stationTree(options)
  const downstream = tree.closure.get(stationId) ?? []
  const expired = []
  for (const id of downstream) {
    const record = state.stations[id]
    if (!record) continue
    if (record.status === 'expired') continue
    record.status = 'expired'
    record.expiredBy = [...new Set([...(record.expiredBy ?? []), stationId])]
    record.updatedAt = nowIso()
    expired.push(id)
  }
  return expired
}

/** 跑检查（返回逐条结果）。 */
export async function checkStation(project, ref, options = {}) {
  const view = stationView(project, ref, options)
  const state = readStationsState(project)
  const record = state.stations[view.station.id]
  const version = record.version ?? nextStationVersion(project, view.station.id)
  const versionDir = stationVersionDir(project, view.station.id, record.version ?? version)
  if (!record.version) throw new Error(`工位 ${view.station.id} 还没交件，没有可检查的版本。`)
  if (typeof options.check !== 'function') {
    return { results: [], ok: true }
  }
  const result = await options.check({ project, station: view.station, version: record.version, versionDir, state })
  record.checks = result?.results ?? []
  record.updatedAt = nowIso()
  const failed = result?.ok === false
  if (failed) {
    record.status = 'rejected'
    record.reason = result.message ?? '自动检查未通过'
  } else if (view.station.confirm === true) {
    record.status = 'awaiting_confirm'
  } else {
    record.status = 'passed'
  }
  writeStationsState(project, state)
  project.recordHistory({
    action: failed ? 'station-reject' : 'station-check',
    stage: view.station.id,
    version: record.version,
    note: `检查 ${view.station.id} ${record.version}：${failed ? '未过' : '通过'}`,
  })
  project.save()
  return { version: record.version, ...result, status: record.status }
}

/** 开哥点「退回」。 */
export function rejectStation(project, ref, note, options = {}) {
  const view = stationView(project, ref, options)
  if (!String(note ?? '').trim()) throw new Error('退回必须写原因（--note）。')
  const state = readStationsState(project)
  const record = state.stations[view.station.id]
  record.status = 'rejected'
  record.reason = String(note)
  record.updatedAt = nowIso()
  writeStationsState(project, state)
  project.recordHistory({ action: 'station-reject', stage: view.station.id, version: record.version, note: `退回：${note}` })
  project.save()
  return { station: view.station, record }
}

/** 开哥点「通过」（确认点）。 */
export function approveStation(project, ref, note, options = {}) {
  const view = stationView(project, ref, options)
  if (view.station.confirm === true && view.record.status !== 'awaiting_confirm') {
    throw new Error(`工位 ${view.station.id} 不是「待开哥确认」状态（当前：${STATION_STATUS[view.record.status] ?? view.record.status}）。`)
  }
  const state = readStationsState(project)
  const record = state.stations[view.station.id]
  record.status = 'passed'
  record.reason = ''
  record.updatedAt = nowIso()
  writeStationsState(project, state)
  project.recordHistory({ action: 'station-approve', stage: view.station.id, version: record.version, note: note ?? '开哥通过' })
  project.save()
  return { station: view.station, record }
}

/** 状态汇总（界面/CLI 用）。 */
export function stationSummary(project, options = {}) {
  const state = readStationsState(project)
  const counts = Object.create(null)
  for (const record of Object.values(state.stations)) counts[record.status] = (counts[record.status] ?? 0) + 1
  return { counts, updatedAt: state.updatedAt }
}

