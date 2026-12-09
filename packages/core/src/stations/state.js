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
import { expandRef, parseRef } from './refs.js'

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
    attempts: 0,
    flagged: false,
    updatedAt: null,
  }
}

/** 读项目工位状态（不存在就按工位卡初始化）。 */
export function readStationsState(project, options = {}) {
  const loaded = readJson(join(project.dir, STATE_FILE), null)
  const cards = listStations(options)
  if (loaded && typeof loaded === 'object' && loaded.stations) {
    // 新加的工位卡补进状态（老项目兼容）
    for (const station of cards) {
      if (!loaded.stations[station.id]) loaded.stations[station.id] = blankRecord()
    }
    return loaded
  }
  const stations = {}
  for (const station of cards) stations[station.id] = blankRecord()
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
    .map((entry) => `v${String(Number(entry.name.slice(1))).padStart(3, '0')}`)
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
}

/** 最多重做次数：首交 + 重做 2 次仍不过 → 标红交开哥（README §3）。 */
export const MAX_ATTEMPTS = 3

/**
 * 这一版是否要停在「待开哥确认」：
 *  - confirm === true：总是；
 *  - confirm 是字符串（only-if-new / if-big-change）：检查器结果里 needsConfirm === true 才停。
 */
export function needsConfirm(station, checkResult) {
  if (station.confirm === true) return true
  if (typeof station.confirm === 'string' && station.confirm) return checkResult?.needsConfirm === true
  return false
}

/** 检查结果落到记录上（submit 与 check 共用）。 */
function applyCheckResult(station, record, checkResult) {
  const failed = checkResult && checkResult.ok === false
  if (failed) {
    record.attempts = (record.attempts ?? 0) + 1
    record.status = 'rejected'
    const reason = String(checkResult.message ?? '自动检查未通过')
    record.flagged = record.attempts >= MAX_ATTEMPTS
    record.reason = record.flagged ? `已交 ${record.attempts} 次仍未过，交开哥处理：${reason}` : reason
  } else {
    record.attempts = 0
    record.flagged = false
    record.reason = ''
    record.status = needsConfirm(station, checkResult) ? 'awaiting_confirm' : 'passed'
  }
  return failed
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
/** station.outputs 的描述 → 项目里实际存在的输出（相对路径）。 */
function presentOutputs(project, station) {
  const found = []
  for (const output of station.outputs) {
    for (const rel of parseRef(output).paths) found.push(...expandRef(project.dir, rel))
  }
  return [...new Set(found)]
}

/** 输出全是非文件描述（如 S14「分支提交」）→ 交件不要求有文件。 */
function outputsAreFiles(station) {
  return station.outputs.some((output) => parseRef(output).paths.length > 0)
}

function snapshotOutputs(project, station, versionDir) {
  const saved = []
  for (const rel of presentOutputs(project, station)) {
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
  return exclusive(project, view.station.id, () => submitStationLocked(project, ref, options))
}

async function submitStationLocked(project, ref, options = {}) {
  const view = stationView(project, ref, options)
  if (!view.ready) {
    const missing = view.blockedBy.map((dep) => `${dep.id}（${STATION_STATUS[dep.status] ?? dep.status}）`).join('、')
    throw new Error(`前置工位没通过（或已过期），不能交件：${missing}。先把上游重做通过。`)
  }
  const state = readStationsState(project)
  const record = state.stations[view.station.id]
  const present = presentOutputs(project, view.station)
  if (present.length === 0 && outputsAreFiles(view.station)) {
    throw new Error(
      `没找到任何输出文件（工位 ${view.station.id} 需要：${view.station.outputs.join('、')}；写到项目目录对应路径后再交件）。`,
    )
  }
  const version = nextStationVersion(project, view.station.id)
  const versionDir = stationVersionDir(project, view.station.id, version)
  if (existsSync(versionDir)) throw new Error(`版本目录已存在，拒绝覆盖：${versionDir}`)
  mkdirSync(versionDir, { recursive: true })
  const files = snapshotOutputs(project, view.station, versionDir)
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
  const failed = applyCheckResult(view.station, record, checkResult)
  commitRecord(project, view.station.id, record, Boolean(failed), options)
  project.recordHistory({
    action: failed ? 'station-reject' : 'station-submit',
    stage: view.station.id,
    version,
    note: `交件 ${view.station.id} ${version}${failed ? '（检查未过）' : ''}`,
  })
  project.save()
  return { station: view.station, version, versionDir, files, status: record.status, checks: record.checks, reason: record.reason }
}

/**
 * Hark 审：交件/检查要 await 检查器（S10–S12 跑 ffprobe/ebur128 几十秒），期间别的站可能被领/通过/退回。
 * 原来 await 前读的 state 整份写回，会把这段时间别处的改动静默覆盖；同一站重复点交件/检查也会并发跑两份。
 * 这里：同一项目同一站同时只允许一个交件/检查；await 之后重新读 state，只写回本站记录（再算下游过期）。
 */
const inflight = new Set()
async function exclusive(project, stationId, fn) {
  const key = `${project.dir}::${stationId}`
  if (inflight.has(key)) throw new Error(`工位 ${stationId} 正在交件/检查，等这一轮跑完再操作。`)
  inflight.add(key)
  try {
    return await fn()
  } finally {
    inflight.delete(key)
  }
}

function commitRecord(project, stationId, record, failed, options) {
  const fresh = readStationsState(project)
  fresh.stations[stationId] = record
  if (failed === false) expireDownstream(fresh, stationId, options)
  writeStationsState(project, fresh)
  return fresh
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
    if (record.status === 'open' && !record.version) continue // 还没做过的站不算过期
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
  return exclusive(project, view.station.id, () => checkStationLocked(project, ref, options))
}

async function checkStationLocked(project, ref, options = {}) {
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
  const failed = applyCheckResult(view.station, record, result)
  commitRecord(project, view.station.id, record, null, options)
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
  // 只有停在「待开哥确认」的站能点通过；不许绕过检查器把退回/进行中的站直接置通过
  if (view.record.status !== 'awaiting_confirm') {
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

