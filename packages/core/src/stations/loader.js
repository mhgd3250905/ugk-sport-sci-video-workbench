/**
 * W9 工位定义加载（唯一来源：workbench/stations 下每张卡的 station.json）。
 *
 * 设计由 Hark 定，本模块只读卡、不写卡：
 *  - `listStations()` 按目录顺序列出全部工位
 *  - `readStation(idOrNumber)` 按 id / 编号（S02、02、2）取一张卡
 *  - `stationTree()` 返回依赖关系（deps 反推 downstream + 传递闭包）
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** 工位卡目录（可用 VWB_STATIONS_DIR 覆盖，测试用）。 */
export function stationsDir(options = {}) {
  if (options.stationsDir) return resolve(options.stationsDir)
  if (process.env.VWB_STATIONS_DIR) return resolve(process.env.VWB_STATIONS_DIR)
  return resolve(fileURLToPath(new URL('../../../../stations', import.meta.url)))
}

/** 读一个工位卡目录。 */
function readStationDir(dir) {
  const file = join(dir, 'station.json')
  if (!existsSync(file)) return null
  let doc
  try {
    doc = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`工位卡不是合法 JSON：${file}（${error.message}）`)
  }
  const id = String(doc.id ?? '').trim()
  if (!id) throw new Error(`工位卡缺少 id：${file}`)
  const stationFile = join(dir, 'STATION.md')
  const exampleFile = join(dir, 'output.example.json')
  return {
    ...doc,
    id,
    number: String(doc.number ?? id.slice(1, 3)).toUpperCase(),
    dir,
    stationMd: existsSync(stationFile) ? stationFile : null,
    example: existsSync(exampleFile) ? JSON.parse(readFileSync(exampleFile, 'utf8')) : null,
    checks: Array.isArray(doc.checks) ? doc.checks : [],
    deps: Array.isArray(doc.deps) ? doc.deps : [],
    outputs: Array.isArray(doc.outputs) ? doc.outputs : [],
    inputs: Array.isArray(doc.inputs) ? doc.inputs : [],
    attach: Array.isArray(doc.attach) ? doc.attach : [],
  }
}

/**
 * 全部工位（按 S01…S14 顺序）。
 *
 * @param {{stationsDir?: string}} [options]
 */
export function listStations(options = {}) {
  const root = stationsDir(options)
  if (!existsSync(root)) throw new Error(`工位卡目录不存在：${root}`)
  const stations = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^S\d{2}-/.test(entry.name))
    .map((entry) => readStationDir(join(root, entry.name)))
    .filter(Boolean)
  stations.sort((a, b) => String(a.id).localeCompare(String(b.id)))
  return stations
}

/**
 * 按 id / 编号取工位卡。
 *
 * @param {string} ref S02-script / S02 / 02 / 2
 * @param {{stationsDir?: string}} [options]
 */
export function readStation(ref, options = {}) {
  const text = String(ref ?? '').trim().toUpperCase()
  if (!text) throw new Error('要指定工位（如 S02-script / S02 / 02）')
  const stations = listStations(options)
  const normalized = text.match(/^S?(\d{1,2})$/)
  const wanted = normalized ? `S${normalized[1].padStart(2, '0')}` : text
  const hit = stations.find(
    (station) =>
      String(station.id).toUpperCase() === wanted ||
      String(station.id).toUpperCase().startsWith(`${wanted}-`) ||
      String(station.number).toUpperCase() === wanted,
  )
  if (!hit) throw new Error(`没有这个工位：${ref}（可用：${stations.map((station) => station.id).join('、')}）`)
  return hit
}

/**
 * 工位依赖图：downstream 反推 + 传递闭包。
 *
 * @param {{stationsDir?: string}} [options]
 */
export function stationTree(options = {}) {
  const stations = listStations(options)
  const byId = new Map(stations.map((station) => [station.id, station]))
  /** @type {Map<string, string[]>} */
  const downstream = new Map(stations.map((station) => [station.id, []]))
  for (const station of stations) {
    for (const dep of station.deps) {
      const list = downstream.get(dep)
      if (list) list.push(station.id)
    }
  }
  /** 传递闭包：改某站要让它所有下游（含间接）过期 */
  /** @type {Map<string, string[]>} */
  const closure = new Map()
  const collect = (id, seen = new Set()) => {
    if (closure.has(id)) return closure.get(id)
    const result = []
    for (const child of downstream.get(id) ?? []) {
      if (seen.has(child)) continue
      seen.add(child)
      result.push(child, ...collect(child, seen))
    }
    closure.set(id, [...new Set(result)])
    return closure.get(id)
  }
  for (const station of stations) collect(station.id)
  // 环检测（卡与卡互相依赖时不能死等）：返回环路径，界面/CLI 标红
  /** @type {string[][]} */
  const cycles = []
  const visiting = new Set()
  const walk = (id, stack) => {
    if (visiting.has(id)) {
      const index = stack.indexOf(id)
      cycles.push(stack.slice(index).concat(id))
      return
    }
    visiting.add(id)
    stack.push(id)
    for (const dep of byId.get(id)?.deps ?? []) walk(dep, stack)
    stack.pop()
    visiting.delete(id)
  }
  for (const station of stations) walk(station.id, [])
  const uniqueCycles = []
  for (const cycle of cycles) {
    const key = [...new Set(cycle)].sort().join('>')
    if (!uniqueCycles.some((item) => [...new Set(item)].sort().join('>') === key)) uniqueCycles.push(cycle)
  }
  return { stations, byId, downstream, closure, cycles: uniqueCycles }
}
