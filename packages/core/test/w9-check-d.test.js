/**
 * W9 五站检查器测试（S10-render / S11-mix / S12-qc / S13-english / S14-archive）。
 *
 * 每站：好例（卡 output.example.json 的口径）全过 + 坏例（改坏必查项）报错。
 * - S10/S11/S12 依赖真实媒体：测试里用 ffmpeg 现场生成 4 s / 1080×1920 / 30 fps 的最小片
 *   （深色无 3D 片 + 0–2 s 有人物亮区的片 + −14 LUFS 噪声音轨）；本机没有 ffmpeg 时整段 skip 并注明。
 * - S13 只测结构化检查（拍数/词数/禁词/画面字），不依赖媒体。
 * - S14 用临时本地 git 仓库（含 video/breaking-sci 分支与父提交）模拟远端，不联网；
 *   只有 git 不可用时 skip。
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { Project } from '../src/project.js'
import { runChecksFor } from '../src/stations/checks/index.js'

const HAS_FFMPEG = toolExists('ffmpeg', ['-version']) && toolExists('ffprobe', ['-version'])
const HAS_GIT = toolExists('git', ['--version'])
const TITLE_ZH = 'BREAKING 科普 EP.90 · 检查器测试'
const TMP_DIRS = []

function toolExists(command, args = ['-version']) {
  try {
    const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true })
    return result.status === 0
  } catch {
    return false
  }
}

function runCommand(file, args, options = {}) {
  const result = spawnSync(file, args, { encoding: 'utf8', windowsHide: true, ...options })
  if (result.status !== 0) {
    throw new Error(`${file} ${args.join(' ')} 失败（${result.status}）：${String(result.stderr ?? '').slice(-400)}`)
  }
  return result
}

function makeProject(episode = 'EP.901', title = '检查器测试') {
  const root = mkdtempSync(join(tmpdir(), 'w9-check-d-'))
  TMP_DIRS.push(root)
  mkdirSync(join(root, 'projects'), { recursive: true })
  return Project.create({ projectsRoot: join(root, 'projects'), slug: 'check-d', title, episode })
}

function writeFile(file, data) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, data)
}

function writeJsonFile(file, value) {
  writeFile(file, `${JSON.stringify(value, null, 2)}\n`)
}

/** 写一个工位版本目录（交件快照）。 */
function stageVersion(project, stationId, files, version = 'v001') {
  const dir = join(project.dir, 'stations', stationId, version)
  mkdirSync(dir, { recursive: true })
  for (const [rel, data] of Object.entries(files ?? {})) {
    const file = join(dir, rel)
    mkdirSync(dirname(file), { recursive: true })
    if (Buffer.isBuffer(data)) writeFileSync(file, data)
    else if (typeof data === 'string') writeFileSync(file, data, 'utf8')
    else writeJsonFile(file, data)
  }
  return dir
}

/** 项目阶段版本目录（timeline/voice 等 core 阶段）。 */
function stageDir(project, stageId, version = 'v001') {
  const dir = join(project.dir, 'stages', stageId, version)
  mkdirSync(dir, { recursive: true })
  return dir
}

function ctxFor(project, stationId, versionDir, upstream = {}) {
  const state = { schema: 'vwb.stations-state@1', stations: {} }
  for (const [id, value] of Object.entries(upstream)) {
    state.stations[id] = typeof value === 'string'
      ? { status: 'passed', version: value }
      : { status: 'passed', version: 'v001', ...value }
  }
  return { project, station: { id: stationId }, version: 'v001', versionDir, state }
}

async function run(project, stationId, files, upstream = {}) {
  const versionDir = stageVersion(project, stationId, files)
  return runChecksFor(stationId, ctxFor(project, stationId, versionDir, upstream))
}

function resultOf(result, id) {
  const hit = (result.results ?? []).find((item) => item.id === id)
  assert.ok(hit, `缺少检查项 ${id}（实际：${(result.results ?? []).map((item) => item.id).join('、')}）`)
  return hit
}

function expectPass(result, id) {
  const hit = resultOf(result, id)
  assert.equal(hit.ok, true, `${id} 应该通过，实际：${hit.msg}`)
  assert.ok(hit.level !== 'warn', `${id} 不应是 warn：${hit.msg}`)
  assert.ok(String(hit.msg ?? '').length > 0, `${id} 应写 msg`)
}

function expectBad(result, id) {
  const hit = resultOf(result, id)
  assert.equal(hit.ok, false, `${id} 应该失败，实际通过：${hit.msg}`)
  assert.ok(String(hit.fix ?? '').length > 0, `${id} 失败必须给 fix`)
}

function expectAllOk(result) {
  const bad = (result.results ?? []).filter((item) => !item.ok)
  assert.equal(result.ok, true, `应该全过，失败项：${bad.map((item) => `${item.id}:${item.msg}`).join('；')}`)
  assert.equal(bad.length, 0)
}

function expectIdBadOrWarn(result, id) {
  const hit = resultOf(result, id)
  assert.ok(hit.ok === false || hit.level === 'warn', `${id} 应该 fail 或 warn`)
}

// ── S10 / S11 / S12 的媒体夹具 ────────────────────────────────────────────

let MEDIA = null

function buildMedia() {
  const dir = mkdtempSync(join(tmpdir(), 'w9-check-d-media-'))
  TMP_DIRS.push(dir)
  const videoArgs = [
    '-color_range', 'tv',
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-bf', '0',
    '-pix_fmt', 'yuv420p',
    '-profile:v', 'high',
    '-level', '4.1',
    '-threads', '2',
    '-f', 'h264',
  ]
  const scale = 'scale=in_range=pc:out_range=tv,format=yuv420p'
  const bright = join(dir, 'bright.h264')
  runCommand('ffmpeg', [
    '-v', 'error', '-y',
    '-f', 'lavfi',
    '-i', 'color=c=0x202030:s=1080x1920:r=30:d=4',
    '-vf', `drawbox=x=200:y=700:w=400:h=300:color=white@1:t=fill:enable='between(t,0,2)',${scale}`,
    ...videoArgs,
    bright,
  ])
  const dark = join(dir, 'dark.h264')
  runCommand('ffmpeg', [
    '-v', 'error', '-y',
    '-f', 'lavfi',
    '-i', 'color=c=0x202030:s=1080x1920:r=30:d=4',
    '-vf', scale,
    ...videoArgs,
    dark,
  ])

  // 音轨：4 s 粉噪 → 两遍 loudnorm 到 −14 LUFS / TP −2.2（卡 §5.3）
  const noise = join(dir, 'noise.wav')
  runCommand('ffmpeg', [
    '-v', 'error', '-y',
    '-f', 'lavfi',
    '-i', 'anoisesrc=duration=4:color=pink:amplitude=0.25:sample_rate=48000',
    '-ac', '2', '-ar', '48000',
    noise,
  ])
  const measure = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-nostats', '-i', noise, '-af', 'loudnorm=I=-14:TP=-2.2:LRA=11:print_format=json', '-f', 'null', '-'],
    { encoding: 'utf8', windowsHide: true },
  )
  const json = /\{[^{}]*"input_i"[\s\S]*?"target_offset"[^}]*\}/.exec(String(measure.stderr ?? ''))?.[0]
  assert.ok(json, `loudnorm 测量没输出 JSON：${String(measure.stderr ?? '').slice(-300)}`)
  const measured = JSON.parse(json)
  const loud = join(dir, 'loud.wav')
  runCommand('ffmpeg', [
    '-v', 'error', '-y',
    '-i', noise,
    '-af',
    `loudnorm=I=-14:TP=-2.2:LRA=11:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true,aresample=48000`,
    '-ac', '2', '-ar', '48000',
    loud,
  ])

  const mux = (video, name, title) => {
    const file = join(dir, name)
    runCommand('ffmpeg', [
      '-v', 'error', '-y',
      '-framerate', '30', '-i', video,
      '-i', loud,
      '-map', '0:v', '-map', '1:a',
      '-c:v', 'copy',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
      '-movflags', '+faststart',
      '-metadata', `title=${title}`,
      file,
    ])
    return file
  }
  const filmDark = mux(dark, 'breaking-sci-ep90-check-zh-1080x1920-v1.mp4', TITLE_ZH)
  const filmBright = mux(bright, 'breaking-sci-ep91-check-zh-1080x1920-v1.mp4', 'BREAKING 科普 EP.91 · 检查器测试')

  const m4a = join(dir, 'zh.m4a')
  runCommand('ffmpeg', ['-v', 'error', '-y', '-i', loud, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', m4a])
  const sheet = join(dir, 'sheet.jpg')
  runCommand('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=2160x640', '-frames:v', '1', sheet])

  return { dir, bright, dark, loud, m4a, sheet, filmDark, filmBright }
}

function fitMedia(project, source, rel) {
  const target = join(project.dir, rel)
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(source, target)
  return target
}

const TIMELINE_4S = [
  { key: 'hook', start: 0, end: 1.5, duration: 1.5 },
  { key: 'ex1', start: 1.5, end: 3.5, duration: 2.0 },
  { key: 'tag', start: 3.5, end: 4, duration: 0.5, silent: true },
]

function setTimeline(project, options = {}) {
  const lang = options.lang ?? 'zh'
  const scenes = options.scenes ?? TIMELINE_4S
  const duration = options.duration ?? 4
  project.setStage('timeline', { state: 'done', version: 'v001' })
  const dir = stageDir(project, 'timeline', 'v001')
  writeJsonFile(join(dir, `tl-${lang}.json`), {
    fps: 30,
    duration,
    totalSeconds: duration,
    scenes,
    ...(options.voice ? { voice: options.voice } : {}),
  })
}

function setVoice(project, lines) {
  project.setStage('voice', { state: 'done', version: 'v001' })
  const dir = stageDir(project, 'voice', 'v001')
  for (const line of lines) {
    if (line.silent) continue
    const index = String(line.index).padStart(2, '0')
    writeFile(join(dir, 'voice', 'zh', `${index}-${line.key}.wav`), Buffer.from('RIFFfake'))
  }
  writeJsonFile(join(dir, 'voice.json'), {
    schema: 1,
    lang: 'zh',
    lines: lines.map((line) => ({
      ...line,
      file: line.silent ? null : `voice/zh/${String(line.index).padStart(2, '0')}-${line.key}.wav`,
      fileExists: !line.silent,
    })),
  })
}

// ── S10-render ─────────────────────────────────────────────────────────────

function setupS10(project) {
  writeFile(join(project.dir, 'assets', 'pose', 'demo-A', '000.webp'), Buffer.from('webp'))
  writeFile(join(project.dir, 'assets', 'pose', 'demo-B', '000.webp'), Buffer.from('webp'))
  writeJsonFile(join(project.dir, 'assets', 'pose.json'), {
    actions: {
      'demo-A': { frames: 60, fps: 30, box: [0.1, 0.2, 0.9, 0.8] },
      'demo-B': { frames: 60, fps: 30, box: [0.1, 0.2, 0.9, 0.8] },
    },
  })
  writeJsonFile(join(project.dir, 'episode.json'), {
    episode: 'EP.901',
    title: '检查器测试',
    appPlaceholder: false,
    exPlaceholder: false,
    wrongPlaceholder: false,
  })
  setTimeline(project)
  const shots = {
    episode: 'EP.901',
    keys: [
      { key: 'hook', shots: [{ type: 'clip', asset: 'demo-A', from: 'start', to: 'end' }] },
      { key: 'ex1', shots: [{ type: 'ab-cut', assetA: 'demo-A', assetB: 'demo-B', from: 'start', to: 'end', cut: 'b1' }] },
    ],
  }
  stageVersion(project, 'S08-shots', { 'shots.json': shots })
  stageVersion(project, 'S09-review', {
    'review.json': { sheet: 'out/check/x.jpg', frames: [], pass: true, shotsVersion: 'v001' },
  })
  fitMedia(project, MEDIA.dark, 'out/video-zh.h264')
  writeJsonFile(join(project.dir, 'out', 'render-zh.json'), {
    lang: 'zh',
    timelineVersion: 'v001',
    duration: 4,
    frames: 120,
    partSize: 300,
    parts: [{ p: 0, a: 0, b: 120, frames: 120, renderSec: 2, tries: 1 }],
    keyProbe: [
      { key: 'hook', t: 0.75, subjectRatio: 0.14, ok: true },
      { key: 'ex1', t: 2.5, subjectRatio: 0.12, ok: true },
    ],
    output: 'out/video-zh.h264',
  })
  return project
}

test('S10-render：好例通过；闸门/分段/时间线/3D 探测/清理坏例报错', { skip: !HAS_FFMPEG }, async () => {
  const project = setupS10(makeProject())
  const upstream = { 'S02-script': 'v001', 'S07-timeline': 'v001', 'S08-shots': 'v001', 'S09-review': 'v001' }
  const ok = await run(project, 'S10-render', {}, upstream)
  expectAllOk(ok)
  for (const id of [
    'gate-final-copy',
    'gate-assets',
    'gate-no-placeholder',
    'gate-keys',
    'gate-review',
    'gate-fresh',
    'parts',
    'frames',
    'spec',
    'timeline-version',
    'key-3d-probe',
    'cleanup',
  ]) {
    expectPass(ok, id)
  }

  // 坏例：S02 过期 + parts 段长不对 + timelineVersion 旧 + 3D 探测太低 + 帧目录残留 + 缺素材
  const badProject = setupS10(makeProject())
  const render = JSON.parse(readFileSync(join(badProject.dir, 'out', 'render-zh.json'), 'utf8'))
  render.parts = [{ p: 0, a: 0, b: 300, frames: 300 }]
  render.timelineVersion = 'v999'
  render.keyProbe = [
    { key: 'hook', t: 0.75, subjectRatio: 0.14, ok: true },
    { key: 'ex1', t: 2.5, subjectRatio: 0.001, ok: true },
  ]
  writeJsonFile(join(badProject.dir, 'out', 'render-zh.json'), render)
  writeFile(join(badProject.dir, 'frames', 'f0001.jpg'), Buffer.from('jpg'))
  rmSync(join(badProject.dir, 'assets', 'pose', 'demo-B'), { recursive: true, force: true })
  const badUpstream = { ...upstream, 'S02-script': { version: 'v001', status: 'expired' } }
  const bad = await run(badProject, 'S10-render', {}, badUpstream)
  assert.equal(bad.ok, false)
  expectBad(bad, 'gate-final-copy')
  expectBad(bad, 'gate-assets')
  expectBad(bad, 'parts')
  expectBad(bad, 'timeline-version')
  expectBad(bad, 'key-3d-probe')
  expectBad(bad, 'cleanup')
  expectPass(bad, 'frames')
})

// ── S11-mix ────────────────────────────────────────────────────────────────

function setupS11(project) {
  setTimeline(project, {
    scenes: TIMELINE_4S,
    voice: [
      { key: 'hook', speech: [0.4, 1.5] },
      { key: 'ex1', speech: [1.5, 3.5] },
    ],
  })
  setVoice(project, [
    { index: 1, key: 'hook', durationSeconds: 1.1 },
    { index: 2, key: 'ex1', durationSeconds: 2.0 },
    { index: 3, key: 'tag', silent: 0.5 },
  ])
  fitMedia(project, MEDIA.dark, 'out/video-zh.h264')
  writeJsonFile(join(project.dir, 'out', 'render-zh.json'), {
    lang: 'zh',
    timelineVersion: 'v001',
    frames: 120,
    partSize: 300,
    parts: [{ p: 0, a: 0, b: 120, frames: 120 }],
  })
  fitMedia(project, MEDIA.filmDark, 'out/breaking-sci-ep90-check-zh-1080x1920-v1.mp4')
  fitMedia(project, MEDIA.loud, 'out/mix-zh.wav')
  fitMedia(project, MEDIA.m4a, 'audio/zh.m4a')
  writeJsonFile(join(project.dir, 'out', 'mix-zh.meta.json'), {
    lang: 'zh',
    timelineVersion: 'v001',
    voiceVersion: 'v001',
    music: 'score',
    musicKeys: { firstKey: 'hook', dropKey: 'ex1', tag: 'tag' },
    measuredInputI: -18.5,
    measuredInputTP: -5.2,
  })
  return project
}

test('S11-mix：好例通过；时间线不同源/命名/缺 m4a 坏例报错', { skip: !HAS_FFMPEG }, async () => {
  const project = setupS11(makeProject())
  const ok = await run(project, 'S11-mix', {})
  expectAllOk(ok)
  for (const id of [
    'scene-keys',
    'same-source',
    'voice-complete',
    'av-length',
    'duration',
    'video-copied',
    'loudness',
    'true-peak',
    'audio-format',
    'tail-silence',
    'faststart',
    'title',
    'name',
    'm4a',
  ]) {
    expectPass(ok, id)
  }

  // 坏例：混音记录旧时间线 + 成片命名不合规 + 缺 m4a + 缺 h264（video-copied 无从核对）
  const badProject = makeProject()
  setTimeline(badProject, {
    scenes: TIMELINE_4S,
    voice: [{ key: 'hook', speech: [0.4, 1.5] }],
  })
  setVoice(badProject, [{ index: 1, key: 'hook', durationSeconds: 1.1 }])
  fitMedia(badProject, MEDIA.filmDark, 'out/final.mp4')
  fitMedia(badProject, MEDIA.loud, 'out/mix-zh.wav')
  writeJsonFile(join(badProject.dir, 'out', 'mix-zh.meta.json'), {
    lang: 'zh',
    timelineVersion: 'v999',
    musicKeys: { firstKey: 'hook', dropKey: 'leader', tag: 'tag' },
  })
  const bad = await run(badProject, 'S11-mix', {})
  assert.equal(bad.ok, false)
  expectBad(bad, 'same-source')
  expectBad(bad, 'scene-keys')
  expectBad(bad, 'name')
  expectBad(bad, 'video-copied')
  expectBad(bad, 'm4a')
})

// ── S12-qc ─────────────────────────────────────────────────────────────────

function setupS12(project, options = {}) {
  const filmName = 'breaking-sci-ep91-check-zh-1080x1920-v1.mp4'
  fitMedia(project, MEDIA.filmBright, `out/${filmName}`)
    // S12 tl-version：渲染器会写 <name>.meta.json（这里模拟）
    const tlVersion = project.data?.stages?.timeline?.version ?? project.stage?.('timeline')?.version ?? 'v001'
    writeFileSync(join(project.dir, 'out', filmName.replace(/\.mp4$/, '') + '.meta.json'), JSON.stringify({ timelineVersion: tlVersion }))
  fitMedia(project, MEDIA.bright, 'out/video-zh.h264')
  writeJsonFile(join(project.dir, 'out', 'render-zh.json'), {
    lang: 'zh',
    timelineVersion: 'v001',
    frames: 120,
    keyProbe: [{ key: 'hook', t: 1, subjectRatio: 0.14, ok: true }],
  })
  if (!options.noSheet) fitMedia(project, MEDIA.sheet, `out/check/${filmName.replace(/\.mp4$/, '')}-6frames.jpg`)
  const scenes = options.scenes ?? [
    { key: 'hook', start: 0, end: 2, duration: 2 },
    { key: 'ex1', start: 2, end: 3, duration: 1 },
    { key: 'tag', start: 3, end: 4, duration: 1, silent: true },
  ]
  const duration = options.duration ?? 4
  setTimeline(project, { scenes, duration })
  const shots = {
    keys: [
      {
        key: 'hook',
        shots: [
          {
            type: 'clip',
            asset: 'demo-A',
            from: 'start',
            to: 'end',
            overlays: [{ type: 'chip', text: '全身的重量' }],
          },
        ],
      },
      {
        key: 'ex1',
        shots: options.ex1ThreeD
          ? [{ type: 'clip', asset: 'demo-B', from: 'start', to: 'end' }]
          : [{ type: 'section', title: '怎么做' }],
      },
    ],
  }
  if (options.placeholderText) shots.keys[0].shots[0].overlays.push({ type: 'chip', text: '待渲染：demo-B' })
  stageVersion(project, 'S08-shots', { 'shots.json': shots })
  stageVersion(project, 'S02-script', {
    'script.json': {
      lines: [
        { key: 'hook', text: options.banned ? '兄弟们，|康复训练搞起来。' : '兄弟们，|手腕练起来。' },
        { key: 'ex1', text: '慢下，|停一下，|再回来。' },
        { key: 'tag', text: '', silent: 1 },
      ],
    },
  })
  writeJsonFile(join(project.dir, 'episode.json'), { episode: 'EP.901', title: '检查器测试' })
  return project
}

test('S12-qc：好例通过；逐 key 3D / 帧数 / tag / 禁词 / 占位 / 拼图坏例报错', { skip: !HAS_FFMPEG }, async () => {
  const project = setupS12(makeProject())
  const upstream = { 'S07-timeline': 'v001', 'S08-shots': 'v001', 'S02-script': 'v001' }
  const ok = await run(project, 'S12-qc', {}, upstream)
  expectAllOk(ok)
  for (const id of [
    'resolution',
    'frames',
    'duration',
    'av-length',
    'loudness',
    'true-peak',
    'tag',
    'total',
    'banned-zh',
    'banned-en',
    'cjk-left',
    'key-3d',
    'key-3d-coverage',
    'no-placeholder-text',
    'tag-frame',
    'sheet',
  ]) {
    expectPass(ok, id)
  }

  // 坏例：ex1 也变成 3D key（2–4 s 是深色，没有人物）+ 帧数/时长/tag 对不上 + 禁词/占位 + 缺拼图
  const badProject = setupS12(makeProject(), {
    ex1ThreeD: true,
    placeholderText: true,
    banned: true,
    noSheet: true,
    duration: 8,
    scenes: [
      { key: 'hook', start: 0, end: 2, duration: 2 },
      { key: 'ex1', start: 2, end: 4, duration: 2 },
      { key: 'tag', start: 4, end: 8, duration: 4, silent: true },
    ],
  })
  const bad = await run(badProject, 'S12-qc', {}, upstream)
  assert.equal(bad.ok, false)
  expectBad(bad, 'frames')
  expectBad(bad, 'duration')
  expectBad(bad, 'tag')
  expectBad(bad, 'banned-zh')
  expectBad(bad, 'no-placeholder-text')
  expectBad(bad, 'key-3d')
  expectBad(bad, 'key-3d-coverage')
  expectBad(bad, 'sheet')
})

// ── S13-english ────────────────────────────────────────────────────────────

function setupS13(project) {
  setTimeline(project, {
    duration: 10,
    scenes: [
      { key: 'hook', start: 0, end: 3.5, duration: 3.5 },
      { key: 'kit', start: 3.5, end: 8.5, duration: 5 },
      { key: 'tag', start: 8.5, end: 10, duration: 1.5, silent: true },
    ],
    voice: [
      { key: 'hook', speech: [0.4, 3.4] },
      { key: 'kit', speech: [3.4, 8.4] },
    ],
  })
  setTimeline(project, {
    lang: 'en',
    duration: 9,
    scenes: [
      { key: 'hook', start: 0, end: 3.2, duration: 3.2 },
      { key: 'kit', start: 3.2, end: 8, duration: 4.8 },
      { key: 'tag', start: 8, end: 9, duration: 1, silent: true },
    ],
  })
  stageVersion(project, 'S02-script', {
    'script.json': {
      lines: [
        { key: 'hook', text: '今天分享|三个动作。' },
        { key: 'kit', text: '找一个平面，|凳子、^桌子都行，|再找一个握把。' },
        { key: 'tag', text: '', silent: 1.5 },
      ],
    },
  })
  stageVersion(project, 'S08-shots', {
    'shots.json': {
      keys: [
        {
          key: 'hook',
          shots: [{ type: 'clip', asset: 'demo-A', overlays: [{ type: 'chip', text: '全身的重量' }] }],
        },
        {
          key: 'kit',
          names: { ex1: { name: '单头哑铃内旋', short: '内旋' } },
          shots: [
            {
              type: 'clip',
              asset: 'demo-B',
              overlays: [
                { type: 'arc-arrow', label: '往左倒 ←' },
                { type: 'stamp', text: '本钱' },
              ],
            },
            { type: 'tiles', items: [{ label: '前臂肌群' }] },
          ],
        },
      ],
    },
  })
  return project
}

const S13_SCRIPT_EN = {
  lines: [
    { key: 'hook', text: 'Today, |three exercises.', rate: '+8%' },
    { key: 'kit', text: 'Find a flat surface, |a stool ^or a table, |then a handle.', rate: '+8%' },
    { key: 'tag', text: '', silent: 1.5 },
  ],
}

const S13_TEXT_EN = {
  episode: {
    series: 'BREAKING SCIENCE',
    title: '3 Exercises',
    names: { ex1: { name: 'Dumbbell Pronation', short: 'Pronation' } },
    app: { name: 'Wrist Trainer', badges: ['app-store-en.svg', 'google-play-en.svg'] },
    credit: '3D motion: UGK Pose-Hub',
  },
  texts: [
    { key: 'hook', field: 'overlays.text', kind: 'chip', zh: '全身的重量', en: 'Full body weight' },
    { key: 'kit', field: 'overlays.label', kind: 'arc-arrow', zh: '往左倒 ←', en: '← Tip left' },
    { key: 'kit', field: 'tiles.label', kind: 'muscle-label', zh: '前臂肌群', en: 'Forearm muscles' },
    { key: 'kit', field: 'stamp', kind: 'stamp', zh: '本钱', en: 'ASSET' },
    { key: 'kit', field: 'names.ex1.name', kind: 'title', zh: '单头哑铃内旋', en: 'Dumbbell Pronation' },
    { key: 'kit', field: 'names.ex1.short', kind: 'action', zh: '内旋', en: 'Pronation' },
  ],
}

test('S13-english：好例通过；顺序/拍数/空格/rate/silent/词数/禁词/覆盖/长短坏例报错', async () => {
  const project = setupS13(makeProject())
  const upstream = { 'S02-script': 'v001', 'S08-shots': 'v001' }
  const ok = await run(project, 'S13-english', {
    'script-en.json': S13_SCRIPT_EN,
    'text-en.json': S13_TEXT_EN,
  }, upstream)
  expectAllOk(ok)
  for (const id of [
    'keys',
    'beats',
    'nospace',
    'rate',
    'silent-tag',
    'words-total',
    'words-line',
    'banned-en',
    'cjk-left',
    'text-coverage',
    'text-short',
    'text-width',
    'duration',
  ]) {
    expectPass(ok, id)
  }

  const badProject = setupS13(makeProject())
  // 英文时间线超过中文 → duration fail（中文时间线 10 s）
  const enTl = join(badProject.dir, 'stages', 'timeline', 'v001', 'tl-en.json')
  writeJsonFile(enTl, {
    fps: 30,
    duration: 11,
    scenes: [
      { key: 'hook', start: 0, end: 4, duration: 4 },
      { key: 'kit', start: 4, end: 10, duration: 6 },
      { key: 'tag', start: 10, end: 11, duration: 1, silent: true },
    ],
  })
  const badScript = {
    lines: [
      { key: 'kit', text: 'Find a flat surface|a stool^or a table|then a handle.', rate: '+5%' },
      {
        key: 'hook',
        text: 'Today, |three exercises |and more and more and more and more words here to push the total way past the budget.',
        rate: '+8%',
      },
      { key: 'tag', text: 'not silent', silent: 3 },
    ],
  }
  const badText = JSON.parse(JSON.stringify(S13_TEXT_EN))
  badText.texts[0].en = '全身重量 all day'
  badText.texts[0].kind = 'chip'
  badText.texts[1].en = 'Press the wrist forward and down ↘'
  badText.texts.push({ key: 'ex1', field: 'overlays.text', kind: 'chip', zh: '别怕', en: 'no pain no gain' })
  badText.texts = badText.texts.filter((item) => item.zh !== '前臂肌群')
  badText.episode.title = 'Three Very Long Wrist Exercises With A Long Name'
  const bad = await run(badProject, 'S13-english', {
    'script-en.json': badScript,
    'text-en.json': badText,
  }, upstream)
  assert.equal(bad.ok, false)
  expectBad(bad, 'keys')
  expectBad(bad, 'nospace')
  expectBad(bad, 'rate')
  expectBad(bad, 'silent-tag')
  expectBad(bad, 'words-total')
  expectBad(bad, 'banned-en')
  expectBad(bad, 'cjk-left')
  expectBad(bad, 'text-coverage')
  expectBad(bad, 'text-short')
  expectBad(bad, 'text-width')
  expectBad(bad, 'duration')

  const missing = await run(makeProject(), 'S13-english', {}, upstream)
  assert.equal(missing.ok, false)
  expectBad(missing, 'keys')
  expectBad(missing, 'text-coverage')
})

// ── S14-archive ────────────────────────────────────────────────────────────

function gitRun(cwd, args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true })
  assert.equal(result.status, 0, `git ${args.join(' ')} 失败：${String(result.stderr ?? '').slice(-300)}`)
  return String(result.stdout)
}

function writeRepoFile(repo, rel, data) {
  const file = join(repo, ...rel.split('/'))
  mkdirSync(dirname(file), { recursive: true })
  if (Buffer.isBuffer(data)) writeFileSync(file, data)
  else if (typeof data === 'string') writeFileSync(file, data, 'utf8')
  else writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

const README_SECTION = `## 本轮任务（2026-12-07）：EP.90 检查器测试

改动：测试检查器归档项；音频 audio/zh.m4a 已更新（直接用）。

| 期 | 语言 | 工程 | 帧数 | 时长 | 音频 | 输出文件名 |
|---|---|---|---|---|---|---|
| EP.90 | zh v1 | ep90-check/src | 120 | 4.00 s | audio/zh.m4a（−14.3 LUFS） | breaking-sci-ep90-check-zh-1080x1920-v1.mp4 |

命令同上两节（\`node render.mjs zh <帧目录> range:0:120\` …；编码/封装参数不变）。
自检抽帧：
- zh：0.5 s、1.0 s、1.5 s、3.9 s（片尾 tag）。
- en：0.5 s、1.0 s、1.5 s、3.9 s（片尾 tag）。
`

function makeArchiveRepo() {
  const repo = mkdtempSync(join(tmpdir(), 'w9-check-d-repo-'))
  TMP_DIRS.push(repo)
  gitRun(repo, ['init'])
  gitRun(repo, ['config', 'user.name', 'uuugk2'])
  gitRun(repo, ['config', 'user.email', 'uuugk2@users.noreply.github.com'])
  writeRepoFile(repo, 'breaking-sci/README.md', '# breaking-sci\n\n（上一轮的任务节）\n')
  gitRun(repo, ['add', '-A'])
  gitRun(repo, ['commit', '-m', 'base'])
  const baseSha = gitRun(repo, ['rev-parse', 'HEAD']).trim()

  writeRepoFile(repo, 'breaking-sci/README.md', `${readFileSync(join(repo, 'breaking-sci', 'README.md'), 'utf8')}\n${README_SECTION}`)
  writeRepoFile(repo, 'breaking-sci/ep90-check/src/assets/tl-zh.json', { fps: 30, duration: 4, scenes: [] })
  writeRepoFile(repo, 'breaking-sci/ep90-check/audio/zh.m4a', Buffer.from('fake-m4a'))
  writeRepoFile(
    repo,
    'breaking-sci/ep90-check/media/README.md',
    '素材来源分支 codex/vid-ep90-check @ abcdef12 deliver/ep90-check/\n\n素材规格 720×1440 30 fps；mp4 不在本分支。\n',
  )
  writeRepoFile(repo, 'breaking-sci/ep90-check/media/index.json', { clips: [] })
  gitRun(repo, ['add', '-A'])
  gitRun(repo, ['commit', '-m', 'ep90'])
  const sha = gitRun(repo, ['rev-parse', 'HEAD']).trim()
  gitRun(repo, ['branch', 'video/breaking-sci', sha])

  // 坏提交：把 mp4 / 留档文件也推进分支（分支先停在好提交，坏例里再指过去）
  writeRepoFile(repo, 'breaking-sci/ep90-check/media/clip.mp4', Buffer.from('mp4'))
  writeRepoFile(repo, 'breaking-sci/ep90-check/media/index-v1ph.html', '<html></html>')
  gitRun(repo, ['add', '-A'])
  gitRun(repo, ['commit', '-m', 'bad'])
  const badSha = gitRun(repo, ['rev-parse', 'HEAD']).trim()

  return { repo, baseSha, sha, badSha }
}

function archiveDoc(repoInfo, overrides = {}) {
  return {
    branch: 'video/breaking-sci',
    remote: repoInfo.repo,
    repo: repoInfo.repo,
    parent: repoInfo.baseSha,
    sha: repoInfo.sha,
    author: 'uuugk2 <uuugk2@users.noreply.github.com>',
    message: 'Breaking 科普 EP.90 检查器测试 zh v1：测试归档；zh 4.000 s / 120 帧 −14.3 LUFS，待本机出 1080 成片',
    episodeDir: 'breaking-sci/ep90-check',
    pushed: ['src', 'src-en', 'media', 'audio/zh.m4a', 'breaking-sci/README.md'],
    sizeMB: 1,
    mp4InBranch: 0,
    renderRows: [
      {
        ep: 'EP.90',
        lang: 'zh v1',
        project: 'ep90-check/src',
        frames: 120,
        duration: 4,
        audio: 'audio/zh.m4a',
        lufs: -14.3,
        output: 'breaking-sci-ep90-check-zh-1080x1920-v1.mp4',
        selfCheck: [0.5, 1, 1.5, 3.9],
      },
    ],
    localKept: ['out/mix-zh-v0.1.wav'],
    ...overrides,
  }
}

test('S14-archive：好例通过；mp4 进分支/留档文件/体积/本地留档坏例报错（本地 git，不联网）', { skip: !HAS_GIT }, async () => {
  const repoInfo = makeArchiveRepo()
  const project = makeProject()
  writeFile(join(project.dir, 'out', 'mix-zh-v0.1.wav'), Buffer.from('wav'))
  const ok = await run(project, 'S14-archive', { 'archive.json': archiveDoc(repoInfo) })
  expectAllOk(ok)
  for (const id of [
    'pushed',
    'append-only',
    'author',
    'layout',
    'no-mp4',
    'no-archive-files',
    'size',
    'readme-row',
    'readme-selfcheck',
    'media-readme',
    'worktree-clean',
    'local-kept',
  ]) {
    expectPass(ok, id)
  }
  // audio：分支里有 m4a 但本地没有，只能给 warn（不误判通过也不误判失败）
  expectIdBadOrWarn(ok, 'audio')

  // 坏例 1：推的是坏提交（mp4 + v1ph 进了分支）
  gitRun(repoInfo.repo, ['branch', '-f', 'video/breaking-sci', repoInfo.badSha])
  const badProject = makeProject()
  writeFile(join(badProject.dir, 'out', 'mix-zh-v0.1.wav'), Buffer.from('wav'))
  const bad1 = await run(badProject, 'S14-archive', {
    'archive.json': archiveDoc(repoInfo, { sha: repoInfo.badSha, parent: repoInfo.sha }),
  })
  assert.equal(bad1.ok, false)
  expectBad(bad1, 'no-mp4')
  expectBad(bad1, 'no-archive-files')

  // 坏例 2：archive.json 记的体积超标、mp4InBranch 不为 0、漏了本地留档
  const bad2 = await run(makeProject(), 'S14-archive', {
    'archive.json': archiveDoc(repoInfo, {
      repo: '', // 没有本地对象 → 体积/文件清单按 archive.json 记录核对
      sizeMB: 130,
      mp4InBranch: 2,
      localKept: ['out/not-there.wav'],
    }),
  })
  assert.equal(bad2.ok, false)
  expectBad(bad2, 'size')
  expectBad(bad2, 'no-mp4')
  expectBad(bad2, 'local-kept')

  // 坏例 3：没交 archive.json
  const missing = await run(makeProject(), 'S14-archive', {})
  assert.equal(missing.ok, false)
  expectBad(missing, 'pushed')
  expectBad(missing, 'layout')
})

after(() => {
  for (const dir of TMP_DIRS) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* ignore */
    }
  }
})

before(() => {
  if (HAS_FFMPEG) MEDIA = buildMedia()
})
