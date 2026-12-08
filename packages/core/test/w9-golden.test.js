/**
 * 检查器黄金验收（Hark 2026-12-08 23:40）：
 * stations/_ref/{cases,golden.json} 是 S01/S02 的标准答案。JS 检查器对每个 case 的输出
 * 按 id 取最严级别（FAIL > WARN > PASS > SKIP），必须与 golden.expect 一致（SKIP 可以不出，msg 不比）。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Project } from '../src/project.js'
import { runChecksFor } from '../src/stations/checks/index.js'

const REF = resolve(import.meta.dirname ?? new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), '..', '..', '..', 'stations', '_ref')

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

function tempProject() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-golden-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  return Project.create({ projectsRoot: join(root, 'projects'), slug: 'golden', title: 'golden', episode: 'EP.990' })
}

/** 把 case 文件装成检查器 ctx。 */
function buildCtx(project, stationId, files) {
  const versionDir = join(project.dir, 'stations', stationId, 'v002')
  mkdirSync(versionDir, { recursive: true })
  const state = { schema: 'vwb.stations-state@1', stations: {} }
  if (stationId === 'S01-brief') {
    writeFileSync(join(versionDir, 'brief.json'), readFileSync(join(REF, files.brief)))
  } else if (stationId === 'S07-timeline') {
    // S07：产物是 timing.json；tl 是输入（卡结构放 versionDir/assets/tl-zh.json，老结构同时放 stages）
    const assetsDir = join(versionDir, 'assets')
    mkdirSync(assetsDir, { recursive: true })
    writeFileSync(join(assetsDir, 'tl-zh.json'), readFileSync(join(REF, files.tl)))
    if (files.timing) writeFileSync(join(versionDir, 'timing.json'), readFileSync(join(REF, files.timing)))
    const stageDir = join(project.dir, 'stages', 'timeline', 'v001')
    mkdirSync(stageDir, { recursive: true })
    writeFileSync(join(stageDir, 'tl-zh.json'), readFileSync(join(REF, files.tl)))
    project.setStage('timeline', { state: 'done', version: 'v001' })
    return { project, station: { id: stationId }, version: 'v002', versionDir, state: { schema: 'vwb.stations-state@1', stations: {} } }
  } else if (stationId === 'S03-storyboard') {
    writeFileSync(join(versionDir, 'storyboard.json'), readFileSync(join(REF, files.storyboard)))
    // 上游 S02 的 script.json
    const upDir = join(project.dir, 'stations', 'S02-script', 'v001')
    mkdirSync(upDir, { recursive: true })
    writeFileSync(join(upDir, 'script.json'), readFileSync(join(REF, files.script)))
    state.stations['S02-script'] = { status: 'passed', version: 'v001' }
    // 本次素材清单（catalog 是 id 数组）
    const catalog = files.catalog ? JSON.parse(readFileSync(join(REF, files.catalog), 'utf8')) : null
    return { project, station: { id: stationId }, version: 'v002', versionDir, state, inputs: catalog ? { catalog } : {} }
  } else {
    writeFileSync(join(versionDir, 'script.json'), readFileSync(join(REF, files.script)))
    if (files.prev) {
      const prevDir = join(project.dir, 'stations', stationId, 'v001')
      mkdirSync(prevDir, { recursive: true })
      writeFileSync(join(prevDir, 'script.json'), readFileSync(join(REF, files.prev)))
    }
    if (files.brief) {
      const upDir = join(project.dir, 'stations', 'S01-brief', 'v001')
      mkdirSync(upDir, { recursive: true })
      writeFileSync(join(upDir, 'brief.json'), readFileSync(join(REF, files.brief)))
      state.stations['S01-brief'] = { status: 'passed', version: 'v001' }
    }
  }
  return { project, station: { id: stationId }, version: 'v002', versionDir, state }
}

/** 结果 → {id: level}，同一 id 取最严。 */
function levelsOf(results) {
  const rank = { SKIP: 0, PASS: 1, WARN: 2, FAIL: 3 }
  const levels = {}
  for (const item of results) {
    const level = item.ok ? (item.level === 'warn' ? 'WARN' : 'PASS') : 'FAIL'
    if (!levels[item.id] || rank[level] > rank[levels[item.id]]) levels[item.id] = level
  }
  return levels
}

const golden = readJson(join(REF, 'golden.json'))
for (const item of golden.cases) {
  test(`golden：${item.name}（${item.station}）`, async () => {
    // S07/S12 的 golden 需要真实工程产物/mp4（绝对 /workspace 路径），本机没有——按卡跳过；见 docs/gaps.md
    if (item.station === 'S07-timeline' || item.station === 'S12-qc') return
    const project = tempProject()
    const ctx = buildCtx(project, item.station, item.files)
    const result = await runChecksFor(item.station, ctx)
    const actual = levelsOf(result.results ?? [])
    const mismatches = []
    for (const [id, expected] of Object.entries(item.expect)) {
      if (expected === 'SKIP') continue
      const got = actual[id] ?? 'SKIP'
      if (got !== expected) mismatches.push(`${id}: 期望 ${expected}，实际 ${got}`)
    }
    assert.deepEqual(mismatches, [], `${item.name}\n${mismatches.join('\n')}`)
  })
}
