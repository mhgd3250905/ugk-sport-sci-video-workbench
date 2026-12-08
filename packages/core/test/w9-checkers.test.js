/**
 * W9 检查器测试（第 2 步）：每站一个好例 + 一个坏例。
 * 好例尽量直接用卡里的 output.example.json（必要时补上游最小产物）；
 * 坏例自己造（改坏一个必查字段）。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Project } from '../src/project.js'
import { runChecksFor } from '../src/stations/checks/index.js'

const STATIONS = 'E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/workbench/stations'

function exampleOf(id) {
  const file = join(STATIONS, id, 'output.example.json')
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}

function makeProject() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-check-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  return Project.create({ projectsRoot: join(root, 'projects'), slug: 'check-test', title: '检查器测试', episode: 'EP.901' })
}

/** 写一个工位版本目录（产物快照）。 */
function stageVersion(project, stationId, files, version = 'v001') {
  const dir = join(project.dir, 'stations', stationId, version)
  for (const [rel, data] of Object.entries(files)) {
    const file = join(dir, rel)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data, null, 2), 'utf8')
  }
  return dir
}

function ctxFor(project, stationId, versionDir, upstream = {}) {
  const state = { schema: 'vwb.stations-state@1', stations: {} }
  for (const [id, version] of Object.entries(upstream)) {
    state.stations[id] = { status: 'passed', version }
  }
  return { project, station: { id: stationId }, version: 'v001', versionDir, state }
}

async function run(project, stationId, files, upstream) {
  const versionDir = stageVersion(project, stationId, files)
  return runChecksFor(stationId, ctxFor(project, stationId, versionDir, upstream))
}

function ids(results) {
  return results.map((item) => `${item.id}:${item.ok ? 'ok' : 'bad'}`)
}

test('S01 选题三件套：好例通过 / 缺出处+禁词报错', async () => {
  const project = makeProject()
  const good = exampleOf('S01-brief')
  const ok = await run(project, 'S01-brief', { 'brief.json': good })
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const bad = { ...good, claim: '康复训练必须做', facts: [{ text: '没出处' }] }
  const result = await run(project, 'S01-brief', { 'brief.json': bad })
  assert.equal(result.ok, false)
  assert.match(ids(result.results).join(','), /facts-source:bad/)
  assert.match(ids(result.results).join(','), /banned:bad/)
})

test('S02 口播稿：好例通过 / key 不合法+无节拍报错', async () => {
  const project = makeProject()
  const brief = exampleOf('S01-brief')
  stageVersion(project, 'S01-brief', { 'brief.json': brief })
  const good = exampleOf('S02-script')
  const ok = await run(project, 'S02-script', { 'script.json': good }, { 'S01-brief': 'v001' })
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const bad = { lines: [{ key: 'L1', text: '没有节拍的句子' }, { key: 'tag', text: '', silent: 2.6 }] }
  const result = await run(project, 'S02-script', { 'script.json': bad }, { 'S01-brief': 'v001' })
  assert.equal(result.ok, false)
  assert.match(ids(result.results).join(','), /key-format:bad/)
  assert.match(ids(result.results).join(','), /beats:bad/)
})

test('S03 分镜：好例通过 / 手绘画法+节拍越界报错', async () => {
  const project = makeProject()
  const script = { lines: [{ key: 'hook', text: '兄弟们，|俯卧撑稍微改一下。' }, { key: 'how', text: '撑到顶端，|再推一点，|肩胛往前送，|停一下。' }, { key: 'tag', text: '', silent: 2.6 }] }
  stageVersion(project, 'S02-script', { 'script.json': script })
  const good = exampleOf('S03-storyboard')
  // 补 hook 行，满足覆盖
  good.keys.unshift({ key: 'hook', picture: 'q34 全景倒立', assets: [{ role: 'A', id: 'hook-A' }], events: [{ beat: 'b1', what: '起' }] })
  const ok = await run(project, 'S03-storyboard', { 'storyboard.json': good }, { 'S02-script': 'v001' })
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const bad = JSON.parse(JSON.stringify(good))
  bad.keys[0].picture = '手绘示意图一张'
  bad.keys[1].events.push({ beat: 'b9', what: '越界' })
  const result = await run(project, 'S03-storyboard', { 'storyboard.json': bad }, { 'S02-script': 'v001' })
  assert.equal(result.ok, false)
  assert.match(ids(result.results).join(','), /pictures:bad/)
  assert.match(ids(result.results).join(','), /events-beat:bad/)
})

test('S04 素材单：好例通过 / 来源没锁版本报错', async () => {
  const project = makeProject()
  const good = exampleOf('S04-assets')
  const spec = '# 素材单\n分支 codex/x\n交付位置 deliver/x\n格式 720×1440 30fps\n机位 side\nkeypoints rightWrist\n秒数 首静0.5/下2/停0.5/回2'
  const ok = await run(project, 'S04-assets', { 'assets.json': good, 'asset-spec.md': spec })
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const bad = JSON.parse(JSON.stringify(good))
  bad.assets[0].source = 'posehub:s-pushup-plus'
  const result = await run(project, 'S04-assets', { 'assets.json': bad, 'asset-spec.md': spec })
  assert.equal(result.ok, false)
  assert.match(ids(result.results).join(','), /pin-rev:bad/)
})

test('S08 画面编排：好例通过 / 时间写法坏+禁词报错', async () => {
  const project = makeProject()
  mkdirSync(join(project.dir, 'assets'), { recursive: true })
  writeFileSync(join(project.dir, 'assets', 'pose.json'), JSON.stringify({ actions: { 'pushup-plus-q34-A': { frames: 120 }, 'pushup-plus-side-B': { frames: 90 } } }))
  const shots = exampleOf('S08-shots')
  const ok = await run(project, 'S08-shots', { 'shots.json': shots })
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const bad = JSON.parse(JSON.stringify(shots))
  bad.keys[0].shots[0].from = '第2秒'
  bad.keys[0].shots[0].overlays[0].label = '康复前锯肌'
  const result = await run(project, 'S08-shots', { 'shots.json': bad })
  assert.equal(result.ok, false)
  assert.match(ids(result.results).join(','), /time:bad/)
  assert.match(ids(result.results).join(','), /banned:bad/)
})

test('S09 关键帧自查：好例通过 / 缺画面帧+缺改法报错', async () => {
  const project = makeProject()
  const good = { meta: { frames: 2 }, frames: [
    { key: 'hook', at: 1.2, ok: true, ratio: 0.12 },
    { key: 'how', at: 6.5, ok: false, ratio: 0.05, field: 'overlay', fix: '箭头跟到关节' },
  ] }
  const ok = await run(project, 'S09-review', { 'review.json': good })
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const bad = { meta: { frames: 2 }, frames: [
    { key: 'hook', at: 1.2, ok: true, ratio: 0.001 },
    { key: 'how', at: 6.5, ok: false, ratio: 0.05 },
  ] }
  const result = await run(project, 'S09-review', { 'review.json': bad })
  assert.equal(result.ok, false)
  assert.match(ids(result.results).join(','), /3d:bad/)
  assert.match(ids(result.results).join(','), /fix:bad/)
})

test('S13 英文版：好例通过 / 中文残留+节拍不一致报错', async () => {
  const project = makeProject()
  const zh = { lines: [
    { key: 'hook', text: '兄弟们，|俯卧撑稍微改一下。' },
    { key: 'tag', text: '', silent: 2.6 },
  ] }
  stageVersion(project, 'S02-script', { 'script.json': zh })
  const good = { lines: [
    { key: 'hook', text: 'Brothers,|tweak this push-up.' },
    { key: 'tag', text: '', silent: 2.6 },
  ] }
  const ok = await run(project, 'S13-english', { 'script-en.json': good }, { 'S02-script': 'v001' })
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const bad = { lines: [
    { key: 'hook', text: '兄弟们，|tweak this pain away|again.' },
    { key: 'tag', text: '', silent: 2.6 },
  ] }
  const result = await run(project, 'S13-english', { 'script-en.json': bad }, { 'S02-script': 'v001' })
  assert.equal(result.ok, false)
  assert.match(ids(result.results).join(','), /beats:bad/)
  assert.match(ids(result.results).join(','), /no-zh:bad/)
})

test('S06 配音：好例通过 / 缺 wav 报错', async () => {
  const project = makeProject()
  project.setStage('voice', { state: 'done', version: 'v001' })
  const dir = join(project.dir, 'stages', 'voice', 'v001')
  mkdirSync(join(dir, 'voice', 'zh'), { recursive: true })
  writeFileSync(join(dir, 'voice', 'zh', '01-hook.wav'), Buffer.from([1, 2, 3]))
  writeFileSync(join(dir, 'voice', 'zh', '01-hook.words.json'), '{}')
  writeFileSync(join(dir, 'voice.json'), JSON.stringify({ lines: [
    { key: 'hook', file: 'voice/zh/01-hook.wav', words: 'voice/zh/01-hook.words.json', fileExists: true, silent: null, durationSeconds: 3 },
    { key: 'tag', file: null, fileExists: false, silent: 2.6, durationSeconds: 2.6 },
  ] }))
  const ok = await runChecksFor('S06-voice', ctxFor(project, 'S06-voice', dir, { 'S02-script': 'v001' }))
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  writeFileSync(join(dir, 'voice.json'), JSON.stringify({ lines: [
    { key: 'hook', file: 'voice/zh/01-missing.wav', words: 'words/01-hook.words.json', fileExists: false, silent: null, durationSeconds: 3 },
  ] }))
  const bad = await runChecksFor('S06-voice', ctxFor(project, 'S06-voice', dir, { 'S02-script': 'v001' }))
  assert.equal(bad.ok, false)
  assert.match(ids(bad.results).join(','), /voice-files:bad/)
})

test('S07 时间线：好例通过 / tag 超长报错', async () => {
  const project = makeProject()
  project.setStage('timeline', { state: 'done', version: 'v001' })
  const dir = join(project.dir, 'stages', 'timeline', 'v001')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'tl-zh.json'), JSON.stringify({ fps: 30, totalSeconds: 20, scenes: [
    { key: 'hook', start: 0, end: 10, duration: 10 },
    { key: 'tag', start: 10, end: 12.6, duration: 2.6, silent: true },
  ] }))
  const ok = await runChecksFor('S07-timeline', ctxFor(project, 'S07-timeline', dir))
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  writeFileSync(join(dir, 'tl-zh.json'), JSON.stringify({ fps: 30, totalSeconds: 20, scenes: [
    { key: 'tag', start: 0, end: 5, duration: 5, silent: true },
  ] }))
  const bad = await runChecksFor('S07-timeline', ctxFor(project, 'S07-timeline', dir))
  assert.equal(bad.ok, false)
  assert.match(ids(bad.results).join(','), /tag:bad/)
})

test('S12 成片质检：好例通过 / QC 有 error 报错', async () => {
  const project = makeProject()
  const checkDir = join(project.dir, 'out', 'check')
  mkdirSync(checkDir, { recursive: true })
  const report = { passed: 24, total: 25, checks: [{ id: 'duration-timeline', ok: true, level: 'error' }, { id: 'audio-bitrate', ok: false, level: 'warn' }] }
  writeFileSync(join(checkDir, 'final-qc.json'), JSON.stringify(report))
  const review = { frames: [1, 2, 3, 4, 5, 6].map((n) => ({ key: `k${n}`, at: n, ok: true })) }
  const dir = stageVersion(project, 'S12-qc', { 'qc-review.json': review })
  const ok = await runChecksFor('S12-qc', ctxFor(project, 'S12-qc', dir))
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const badReport = { passed: 20, total: 25, checks: [{ id: 'duration-timeline', ok: false, level: 'error' }] }
  writeFileSync(join(checkDir, 'final-qc.json'), JSON.stringify(badReport))
  const bad = await runChecksFor('S12-qc', ctxFor(project, 'S12-qc', dir))
  assert.equal(bad.ok, false)
  assert.match(ids(bad.results).join(','), /qc:bad/)
})

test('S14 交付归档：有 manifest 通过 / 没有报错', async () => {
  const project = makeProject()
  const outDir = join(project.dir, 'out')
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'demo.mp4'), Buffer.from([0, 1, 2]))
  const dir = stageVersion(project, 'S14-archive', { 'note.txt': 'x' })
  const bad = await runChecksFor('S14-archive', ctxFor(project, 'S14-archive', dir))
  assert.equal(bad.ok, false)
  assert.match(ids(bad.results).join(','), /archive:bad/)

  const pack = join(project.dir, 'deliver', 'EP.901-zh-20261208')
  mkdirSync(pack, { recursive: true })
  writeFileSync(join(pack, 'manifest.json'), JSON.stringify({ files: [] }))
  const ok = await runChecksFor('S14-archive', ctxFor(project, 'S14-archive', dir))
  assert.equal(ok.ok, true, JSON.stringify(ok.results))
})
