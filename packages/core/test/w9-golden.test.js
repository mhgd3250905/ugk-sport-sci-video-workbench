/**
 * 检查器黄金验收（Hark 2026-12-08 23:40）：
 * stations/_ref/{cases,golden.json} 是 S01–S03/S06/S07/S12 的标准答案（S06 默认跳过，VWB_GOLDEN_WAV=1 才跑；S12 VWB_GOLDEN_MP4=1）。JS 检查器对每个 case 的输出
 * 按 id 取最严级别（FAIL > WARN > PASS > SKIP），必须与 golden.expect 一致（SKIP 可以不出，msg 不比）。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync, symlinkSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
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
  } else if (stationId === 'S06-voice') {
    const tree = JSON.parse(readFileSync(join(REF, files.tree), 'utf8'))
    for (const [rel, entry] of Object.entries(tree)) {
      const target = join(project.dir, rel)
      mkdirSync(join(target, '..'), { recursive: true })
      if (entry.file) writeFileSync(target, readFileSync(join(REF, entry.file)))
      else if (entry.abs && existsSync(entry.abs)) writeFileSync(target, readFileSync(entry.abs))
    }
    const srcRoot = join(project.dir, 'src')
    mkdirSync(srcRoot, { recursive: true })
    if (files['voice-report']) writeFileSync(join(srcRoot, 'voice-report.json'), readFileSync(join(REF, files['voice-report'])))
    if (files.timing) writeFileSync(join(srcRoot, 'timing.json'), readFileSync(join(REF, files.timing)))
    if (files.brief) {
      const upDir = join(project.dir, 'stations', 'S01-brief', 'v001')
      mkdirSync(upDir, { recursive: true })
      writeFileSync(join(upDir, 'brief.json'), readFileSync(join(REF, files.brief)))
      state.stations['S01-brief'] = { status: 'passed', version: 'v001' }
    }
    const upstream = files.upstream ? JSON.parse(readFileSync(join(REF, files.upstream), 'utf8')) : null
    state.stations['S02-script'] = upstream?.S02 ?? upstream ?? { status: 'passed', version: 'v001' }
    return { project, station: { id: stationId }, version: 'v002', versionDir, state }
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
    // 口播（beats-count 按 lines 的 | ^ 数拍）：卡结构放 src/lines/zh.json
    if (files.lines) {
      mkdirSync(join(project.dir, 'src', 'lines'), { recursive: true })
      writeFileSync(join(project.dir, 'src', 'lines', 'zh.json'), readFileSync(join(REF, files.lines)))
    }
    return { project, station: { id: stationId }, version: 'v002', versionDir, state: { schema: 'vwb.stations-state@1', stations: {} } }
  } else if (stationId === 'S06-voice') {
    // S06：tree = {项目内相对路径: {file}|{abs,sha256}|{dir}}；wav/mp3 复制，JSON/文本从 cases/ 复制
    const tree = readJson(join(REF, files.tree))
    for (const [rel, entry] of Object.entries(tree)) {
      const target = join(project.dir, rel)
      if (entry.dir) {
        mkdirSync(target, { recursive: true })
        continue
      }
      mkdirSync(dirname(target), { recursive: true })
      if (entry.abs) {
        copyFileSync(entry.abs, target) // 复制不软链：检查器用 Dirent.isFile() 列目录，软链会被当成「缺」
      } else {
        writeFileSync(target, readFileSync(join(REF, entry.file)))
      }
    }
    if (files['voice-report']) writeFileSync(join(project.dir, 'src', 'voice-report.json'), readFileSync(join(REF, files['voice-report'])))
    if (files.timing) writeFileSync(join(project.dir, 'src', 'timing.json'), readFileSync(join(REF, files.timing)))
    if (files.upstream) Object.assign(state.stations, readJson(join(REF, files.upstream)))
    if (files.brief) {
      const upDir = join(project.dir, 'stations', 'S01-brief', 'v001')
      mkdirSync(upDir, { recursive: true })
      writeFileSync(join(upDir, 'brief.json'), readFileSync(join(REF, files.brief)))
      state.stations['S01-brief'] = { status: 'passed', version: 'v001' }
    }
    return { project, station: { id: stationId }, version: 'v002', versionDir, state }
  } else if (stationId === 'S12-qc') {
    // S12：成片放 versionDir/out（软链/复制），时间线作 S07 通过版本，口播作 S02 上游（扫禁词）
    const outDir = join(versionDir, 'out')
    mkdirSync(outDir, { recursive: true })
    const film = join(outDir, 'breaking-sci-golden-zh-1080x1920-v1.mp4')
    try {
      symlinkSync(files.mp4, film)
    } catch {
      copyFileSync(files.mp4, film)
    }
    const tlDir = join(project.dir, 'stations', 'S07-timeline', 'v001')
    mkdirSync(tlDir, { recursive: true })
    writeFileSync(join(tlDir, 'tl-zh.json'), readFileSync(join(REF, files.tl)))
    state.stations['S07-timeline'] = { status: 'passed', version: 'v001' }
    const s02 = join(project.dir, 'stations', 'S02-script', 'v001')
    mkdirSync(s02, { recursive: true })
    writeFileSync(join(s02, 'script.json'), readFileSync(join(REF, files.lines)))
    state.stations['S02-script'] = { status: 'passed', version: 'v001' }
    mkdirSync(join(project.dir, 'src', 'lines'), { recursive: true })
    writeFileSync(join(project.dir, 'src', 'lines', 'zh.json'), readFileSync(join(REF, files.lines)))
    return { project, station: { id: stationId }, version: 'v002', versionDir, state }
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
  test(`golden：${item.name}（${item.station}）`, async (t) => {
    // S01–S07 的输入都在仓库 cases/ 里，真跑。只有 S12 的 mp4 不进仓库：路径不存在或 sha256 不符就跳过；
    // 量 mp4 要跑 ffmpeg ebur128（每条约 20–30 s），默认不跑，设 VWB_GOLDEN_MP4=1 才跑（_ref/README）。
    const files = { ...item.files }
    if (item.station === 'S12-qc') {
      if (process.env.VWB_GOLDEN_MP4 !== '1') return t.skip('S12 量 mp4 较重：设 VWB_GOLDEN_MP4=1 才跑')
      if (!item.mp4 || !existsSync(item.mp4)) return t.skip(`本机没有成片 ${item.mp4}`)
      const sha = createHash('sha256').update(readFileSync(item.mp4)).digest('hex')
      if (sha !== item.mp4Sha256) return t.skip(`成片 sha256 不符 ${item.mp4}`)
      files.mp4 = item.mp4
    }
    if (item.station === 'S06-voice') {
      // S06 的 wav/mp3 不进仓库（tree 里记绝对路径 + sha256）：默认跳过，VWB_GOLDEN_WAV=1 且本机文件齐、sha 相符才跑
      if (process.env.VWB_GOLDEN_WAV !== '1') return t.skip('S06 要真实配音 wav/mp3：设 VWB_GOLDEN_WAV=1 才跑')
      const tree = readJson(join(REF, files.tree))
      for (const entry of Object.values(tree)) {
        if (!entry.abs) continue
        if (!existsSync(entry.abs)) return t.skip(`本机没有 ${entry.abs}`)
        const sha = createHash('sha256').update(readFileSync(entry.abs)).digest('hex')
        if (sha !== entry.sha256) return t.skip(`sha256 不符 ${entry.abs}`)
      }
    }
    const project = tempProject()
    // S06 golden 的 wav 是 /workspace 绝对路径、不在仓库：默认跳过，VWB_GOLDEN_WAV=1 才跑（_ref/README）。
    if (item.station === 'S06-voice' && process.env.VWB_GOLDEN_WAV !== '1') return t.skip('S06 wav 不在仓库：设 VWB_GOLDEN_WAV=1 才跑')
    const ctx = buildCtx(project, item.station, files)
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
