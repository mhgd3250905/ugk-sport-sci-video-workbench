/**
 * W9 检查器测试（C 组）：S08-shots / S09-review。
 *
 * 口径：以 Hark 经验卡 §6.1 为准；正例用 stations/<站>/examples/ 里的真实产物（EP.05 / EP.04 / EP.03 /
 * EP.01-fixed），反例用卡里标注的坏例 + 自己改坏一个必查字段。S09 的 ⊕ 几何项用合成 boxes.json
 * （引擎 debug 导出格式见 docs/gaps.md 的待定项）验证。
 */
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Project } from '../src/project.js'
import { runChecksFor } from '../src/stations/checks/index.js'

// Hark 审：原来写死 Windows 绝对路径，沙盒/CI 上 9 条 S08 用例 ENOENT；改为仓库内 stations/
const STATIONS = fileURLToPath(new URL('../../../stations', import.meta.url))

// ════════════════════════════════════════════════════════════════════════
// 通用夹具
// ════════════════════════════════════════════════════════════════════════
function readJsonFile(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

function makeProject(slug = 'check-c') {
  const root = mkdtempSync(join(tmpdir(), 'vwb-w9c-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  return Project.create({ projectsRoot: join(root, 'projects'), slug: `${slug}-${Math.random().toString(36).slice(2, 8)}`, title: '检查器测试', episode: 'EP.901' })
}

function writeJson(file, data) {
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data, null, 2), 'utf8')
}

/** 写一个工位版本目录（产物快照）。 */
function stageVersion(project, stationId, files, version = 'v001') {
  const dir = join(project.dir, 'stations', stationId, version)
  for (const [rel, data] of Object.entries(files)) writeJson(join(dir, rel), data)
  return dir
}

function ctxFor(project, stationId, versionDir, upstream = {}) {
  const state = { schema: 'vwb.stations-state@1', stations: {} }
  for (const [id, version] of Object.entries(upstream)) state.stations[id] = { status: 'passed', version }
  return { project, station: { id: stationId }, version: 'v001', versionDir, state }
}

async function run(stationId, project, files, upstream = {}, versionDir = null) {
  const dir = versionDir ?? stageVersion(project, stationId, files)
  return runChecksFor(stationId, ctxFor(project, stationId, dir, upstream))
}

function ids(result) {
  return result.results.map((item) => `${item.id}:${item.ok ? 'ok' : 'bad'}`)
}

function fail(result, id) {
  return result.results.some((item) => item.id === id && item.ok === false)
}

// ════════════════════════════════════════════════════════════════════════
// S08：examples 数据 → 项目 media/index.json + assets/kp-*.json
// ════════════════════════════════════════════════════════════════════════
const S08_EXAMPLES = join(STATIONS, 'S08-shots', 'examples')

/**
 * 把 examples/<case>/ 的 pose-boxes.json + joints.json（+ ep05 的 media-index.json 源帧数）
 * 拼成 S05 口径的 media/index.json；kp-<id>.json 拷到 assets/ 并写进 keypoints。
 */
function installMedia(project, exampleDir, kpNames = []) {
  const poseBoxes = readJsonFile(join(exampleDir, 'pose-boxes.json'))
  const joints = readJsonFile(join(exampleDir, 'joints.json'))
  const realIndexFile = join(exampleDir, 'media-index.json')
  const real = new Map()
  if (existsSync(realIndexFile)) {
    const index = readJsonFile(realIndexFile)
    for (const clip of index.clips ?? []) {
      const stem = String(clip.file ?? '').replace(/\.rgb-alpha\.mp4$/, '')
      if (clip.camera) real.set(`${clip.id}-${clip.camera}`, clip)
      if (!clip.camera) real.set(clip.id, clip)
      if (stem) real.set(stem, clip)
    }
  }
  const clips = []
  for (const [id, pose] of Object.entries(poseBoxes)) {
    if (id.startsWith('_')) continue
    const hit = real.get(id)
    const step = Number(pose.step) || 1
    const frames = hit?.frames ?? (Number.isFinite(pose.frames) ? (step > 1 ? (pose.frames - 1) * step + 1 : pose.frames) : null)
    const entry = {
      id,
      frames,
      step,
      importedFrames: pose.frames,
      importedFps: Number(pose.fps) || 30,
      fps: 30,
      camera: /[-_]([AB])$/.exec(id)?.[1] ?? '',
      sections: hit?.sections ?? [],
      box: pose.box ?? null,
      joints: Array.isArray(joints[id]) ? joints[id] : [],
      keypoints: null,
      status: 'real',
    }
    if (kpNames.includes(id)) {
      const from = join(exampleDir, `kp-${id}.json`)
      if (existsSync(from)) {
        mkdirSync(join(project.dir, 'assets'), { recursive: true })
        copyFileSync(from, join(project.dir, 'assets', `kp-${id}.json`))
        entry.keypoints = `assets/kp-${id}.json`
      }
    }
    clips.push(entry)
  }
  writeJson(join(project.dir, 'media', 'index.json'), { episode: 'EP.05', clips })
}

/** 装一个 S08 用例：素材 + S07 时间线 + S02 口播（+ 可选 S03 分镜）。 */
function installS08Upstream(project, exampleDir, options = {}) {
  installMedia(project, exampleDir, options.kpNames ?? [])
  stageVersion(project, 'S07-timeline', { 'tl-zh.json': readJsonFile(join(exampleDir, 'tl-zh.json')) })
  stageVersion(project, 'S02-script', { 'script.json': { lines: readJsonFile(join(exampleDir, 'lines-zh.json')) } })
  const upstream = { 'S07-timeline': 'v001', 'S02-script': 'v001' }
  if (options.storyboard) {
    stageVersion(project, 'S03-storyboard', { 'storyboard.json': options.storyboard })
    upstream['S03-storyboard'] = 'v001'
  }
  return upstream
}

// ════════════════════════════════════════════════════════════════════════
// S08 正例
// ════════════════════════════════════════════════════════════════════════
test('S08 正例 EP.05（实拍 12 key）：0 FAIL', async () => {
  const exampleDir = join(S08_EXAMPLES, 'ep05-wrist')
  const project = makeProject('s08-ep05-good')
  const upstream = installS08Upstream(project, exampleDir, { kpNames: ['t-supported-db-pronation-B'] })
  const shots = readJsonFile(join(exampleDir, 'shots.json'))
  const result = await run('S08-shots', project, { 'shots.json': shots }, upstream)
  // 老时间线（_ref EP.05 v2.2 无 cuts）按 Hark 新规 abcut-tc 必须 FAIL；其余检查不允许 FAIL
  const realFails = result.results.filter((item) => !item.ok && item.id !== 'abcut-tc')
  assert.deepEqual(realFails, [], JSON.stringify(realFails))
  assert.ok(result.results.some((item) => item.id === 'abcut-tc' && !item.ok), '老时间线无 cuts 时 abcut-tc 应 FAIL')
  const list = ids(result)
  for (const id of ['schema', 'coverage', 'time', 'frames', 'sections', 'hold', 'ab-cut', 'direction', 'position', 'text-length', 'text-layers', 'names', 'banned']) {
    assert.ok(list.includes(`${id}:ok`), `缺 ${id}:ok → ${list.join(',')}`)
  }
  // 方向弧 ex1 用 keypoints 实测（铃头往画面左）；ex2/ex3 没有 kp 文件 → warn 而不是 FAIL
  assert.ok(result.results.some((item) => item.id === 'direction' && item.level === 'warn'))
})

test('S08 正例 EP.04 compare/demo（_partial）：0 FAIL', async () => {
  const exampleDir = join(S08_EXAMPLES, 'ep04-wgs')
  const project = makeProject('s08-ep04-good')
  const upstream = installS08Upstream(project, exampleDir)
  const shots = readJsonFile(join(exampleDir, 'shots.json'))
  const result = await run('S08-shots', project, { 'shots.json': shots }, upstream)
  assert.equal(result.ok, true, JSON.stringify(result.results.filter((item) => !item.ok)))
  const list = ids(result)
  assert.ok(list.includes('compare:ok'))
  assert.ok(list.includes('hold:ok'))
})

test('S08 正例 EP.03 compare（先灰着等）：0 FAIL', async () => {
  const exampleDir = join(S08_EXAMPLES, 'ep03-sit-fig4')
  const project = makeProject('s08-ep03-good')
  const upstream = installS08Upstream(project, exampleDir)
  const shots = readJsonFile(join(exampleDir, 'shots.json'))
  const result = await run('S08-shots', project, { 'shots.json': shots }, upstream)
  assert.equal(result.ok, true, JSON.stringify(result.results.filter((item) => !item.ok)))
})

test('S08 正例 EP.01 shots-fixed：0 FAIL', async () => {
  const exampleDir = join(S08_EXAMPLES, 'ep01-flare-hip')
  const project = makeProject('s08-ep01-fixed')
  const upstream = installS08Upstream(project, exampleDir)
  const shots = readJsonFile(join(exampleDir, 'shots-fixed.json'))
  const result = await run('S08-shots', project, { 'shots.json': shots }, upstream)
  assert.equal(result.ok, true, JSON.stringify(result.results.filter((item) => !item.ok)))
})

// ════════════════════════════════════════════════════════════════════════
// S08 反例
// ════════════════════════════════════════════════════════════════════════
test('S08 反例 EP.05 v2.1 ex3：names/hold/ab-cut/position/joints/文字长度/文字层 都报错', async () => {
  const exampleDir = join(S08_EXAMPLES, 'ep05-wrist')
  const project = makeProject('s08-ep05-bad')
  const upstream = installS08Upstream(project, exampleDir)
  const shots = readJsonFile(join(exampleDir, 'shots-bad-v2.1-ex3.json'))
  const result = await run('S08-shots', project, { 'shots.json': shots }, upstream)
  assert.equal(result.ok, false)
  for (const id of ['names', 'hold', 'abcut-tc', 'position', 'joints', 'text-length', 'text-layers']) {
    assert.ok(fail(result, id), `${id} 应该 FAIL：${JSON.stringify(result.results.find((item) => item.id === id))}`)
  }
})

test('S08 反例 EP.01 shots-bad：section 2.79s / 叠加早于镜头 / chip 12 字', async () => {
  const exampleDir = join(S08_EXAMPLES, 'ep01-flare-hip')
  const project = makeProject('s08-ep01-bad')
  const upstream = installS08Upstream(project, exampleDir)
  const shots = readJsonFile(join(exampleDir, 'shots-bad.json'))
  const result = await run('S08-shots', project, { 'shots.json': shots }, upstream)
  assert.equal(result.ok, false)
  for (const id of ['section', 'time', 'text-length']) {
    assert.ok(fail(result, id), `${id} 应该 FAIL：${JSON.stringify(result.results.find((item) => item.id === id))}`)
  }
})

test('S08 讲解帧对 sections：B 第一键帧不是「下」开始 → FAIL', async () => {
  const exampleDir = join(S08_EXAMPLES, 'ep05-wrist')
  const project = makeProject('s08-sections-bad')
  const upstream = installS08Upstream(project, exampleDir, { kpNames: ['t-supported-db-pronation-B'] })
  const shots = readJsonFile(join(exampleDir, 'shots.json'))
  const ex1 = shots.keys.find((row) => row.key === 'ex1')
  ex1.shots[0].playB.keys[0] = ['b1+1.0', 30] // 应该是 15（下 开始）
  const result = await run('S08-shots', project, { 'shots.json': shots }, upstream)
  assert.equal(result.ok, false)
  assert.ok(fail(result, 'sections'), JSON.stringify(result.results.find((item) => item.id === 'sections')))
})

test('S08 compare：错/对帧数不同 → FAIL（退回 S04）', async () => {
  const exampleDir = join(S08_EXAMPLES, 'ep04-wgs')
  const project = makeProject('s08-compare-bad')
  const upstream = installS08Upstream(project, exampleDir)
  const mediaFile = join(project.dir, 'media', 'index.json')
  const media = readJsonFile(mediaFile)
  media.clips.find((clip) => clip.id === 'wgs-right').frames -= 2
  writeJson(mediaFile, media)
  const shots = readJsonFile(join(exampleDir, 'shots.json'))
  const result = await run('S08-shots', project, { 'shots.json': shots }, upstream)
  assert.equal(result.ok, false)
  assert.ok(fail(result, 'compare'), JSON.stringify(result.results.find((item) => item.id === 'compare')))
})

test('S08 tiles：少于 2 格 → FAIL', async () => {
  const exampleDir = join(S08_EXAMPLES, 'ep05-wrist')
  const project = makeProject('s08-tiles-bad')
  const upstream = installS08Upstream(project, exampleDir, { kpNames: ['t-supported-db-pronation-B'] })
  const shots = readJsonFile(join(exampleDir, 'shots.json'))
  const kit = shots.keys.find((row) => row.key === 'kit')
  kit.shots[0].items = kit.shots[0].items.slice(0, 1)
  const result = await run('S08-shots', project, { 'shots.json': shots }, upstream)
  assert.equal(result.ok, false)
  assert.ok(fail(result, 'tiles'), JSON.stringify(result.results.find((item) => item.id === 'tiles')))
})

// ════════════════════════════════════════════════════════════════════════
// S08 合成：events 落地 / 方向一致
// ════════════════════════════════════════════════════════════════════════
function syntheticTimeline() {
  return {
    totalSeconds: 18,
    scenes: { a: [10, 16], tag: [16, 18] },
    beats: { a: [10.4, 11.0, 12.0, 13.0], tag: [16] },
    subs: [
      ['第一句，', 10.3, 10.9, 'a'],
      ['动作名。', 10.9, 11.5, 'a'],
      ['慢慢下去，', 11.8, 12.6, 'a'],
      ['再回来。', 12.9, 13.6, 'a'],
    ],
  }
}

function syntheticMedia() {
  return {
    episodes: 'EP.901',
    clips: [{
      id: 'demo-A',
      frames: 165,
      step: 2,
      importedFrames: 83,
      camera: 'A',
      sections: [
        { phase: '首静', startFrame: 0, endFrame: 14 },
        { phase: '下', startFrame: 15, endFrame: 74 },
        { phase: '停', startFrame: 75, endFrame: 89 },
        { phase: '回', startFrame: 90, endFrame: 149 },
      ],
      box: [0.2, 0.0938, 0.8047, 0.9406],
      joints: ['rightWrist', 'dumbbellHeadCenter'],
    }],
  }
}

function syntheticShots(overrides = {}) {
  return {
    names: { a: { name: '动作名', short: '动作' } },
    keys: [{
      key: 'a',
      shots: [{
        type: 'clip',
        asset: 'demo-A',
        from: 'start',
        to: 'end',
        place: 'full',
        scale: 0.78,
        dy: 25,
        play: { mode: 'drive', keys: [['b0', 0], ['b2', 75], ['end-0.1', 160]] },
        overlays: [
          { type: 'chip', text: '@name', at: 'b1', until: 'b2' },
          { type: 'ring', joint: 'rightWrist', at: 'b2' },
          ...(overrides.overlays ?? []),
        ],
        ...(overrides.shot ?? {}),
      }],
    }],
  }
}

function installSyntheticKp(project) {
  const frames = []
  for (let i = 0; i < 165; i += 1) {
    const t = i < 15 ? 0 : i > 75 ? 1 : (i - 15) / 60
    // 铃头 f15 (0.60,0.20) → f75 (0.20,0.60)：往画面左、往下
    frames.push([[0.5, 0.5], [0.6 - 0.4 * t, 0.2 + 0.4 * t]])
  }
  writeJson(join(project.dir, 'assets', 'kp-demo-A.json'), { joints: ['rightWrist', 'dumbbellHeadCenter'], frames })
  const media = syntheticMedia()
  media.clips[0].keypoints = 'assets/kp-demo-A.json'
  writeJson(join(project.dir, 'media', 'index.json'), media)
}

test('S08 events 落地：每个 event 拍都有叠加/边界/drive → 通过；落空了 → FAIL', async () => {
  const good = { keys: [{ key: 'a', events: [{ beat: 'b0', what: '起' }, { beat: 'b1', what: '名字' }, { beat: 'b2', what: '到底' }] }] }
  const bad = { keys: [{ key: 'a', events: [{ beat: 'b3', what: '没落地' }] }] }

  const projectGood = makeProject('s08-events-good')
  writeJson(join(projectGood.dir, 'media', 'index.json'), syntheticMedia())
  const upstreamGood = {
    'S07-timeline': 'v001',
    'S02-script': 'v001',
    'S03-storyboard': 'v001',
  }
  const dirGood = stageVersion(projectGood, 'S07-timeline', { 'tl-zh.json': syntheticTimeline() })
  void dirGood
  stageVersion(projectGood, 'S02-script', { 'script.json': { lines: [{ key: 'a', text: '第一句，|动作名。|慢慢下去，|再回来。' }] } })
  stageVersion(projectGood, 'S03-storyboard', { 'storyboard.json': good })
  const okResult = await run('S08-shots', projectGood, { 'shots.json': syntheticShots() }, upstreamGood)
  assert.equal(okResult.ok, true, JSON.stringify(okResult.results.filter((item) => !item.ok)))

  const projectBad = makeProject('s08-events-bad')
  writeJson(join(projectBad.dir, 'media', 'index.json'), syntheticMedia())
  stageVersion(projectBad, 'S07-timeline', { 'tl-zh.json': syntheticTimeline() })
  stageVersion(projectBad, 'S02-script', { 'script.json': { lines: [{ key: 'a', text: '第一句，|动作名。|慢慢下去，|再回来。' }] } })
  stageVersion(projectBad, 'S03-storyboard', { 'storyboard.json': bad })
  const badResult = await run('S08-shots', projectBad, { 'shots.json': syntheticShots() }, upstreamGood)
  assert.equal(badResult.ok, false)
  assert.ok(fail(badResult, 'events'), JSON.stringify(badResult.results.find((item) => item.id === 'events')))
})

test('S08 方向一致：path 往画面左但 dir=right → FAIL；dir=left → 通过', async () => {
  const base = syntheticShots({
    overlays: [{
      type: 'arc-arrow', joint: 'rightWrist', dir: 'right',
      path: { joint: 'dumbbellHeadCenter', from: 15, to: 75 }, at: 'b2',
    }],
  })
  const projectBad = makeProject('s08-dir-bad')
  installSyntheticKp(projectBad)
  stageVersion(projectBad, 'S07-timeline', { 'tl-zh.json': syntheticTimeline() })
  stageVersion(projectBad, 'S02-script', { 'script.json': { lines: [{ key: 'a', text: '第一句，|动作名。|慢慢下去，|再回来。' }] } })
  const upstream = { 'S07-timeline': 'v001', 'S02-script': 'v001' }
  const badResult = await run('S08-shots', projectBad, { 'shots.json': base }, upstream)
  assert.equal(badResult.ok, false)
  assert.ok(fail(badResult, 'direction'), JSON.stringify(badResult.results.find((item) => item.id === 'direction')))

  const projectGood = makeProject('s08-dir-good')
  installSyntheticKp(projectGood)
  stageVersion(projectGood, 'S07-timeline', { 'tl-zh.json': syntheticTimeline() })
  stageVersion(projectGood, 'S02-script', { 'script.json': { lines: [{ key: 'a', text: '第一句，|动作名。|慢慢下去，|再回来。' }] } })
  const goodShots = syntheticShots({
    overlays: [{
      type: 'arc-arrow', joint: 'rightWrist', dir: 'left',
      path: { joint: 'dumbbellHeadCenter', from: 15, to: 75 }, at: 'b2',
    }],
  })
  const goodResult = await run('S08-shots', projectGood, { 'shots.json': goodShots }, upstream)
  assert.equal(goodResult.ok, true, JSON.stringify(goodResult.results.filter((item) => !item.ok)))
})

// ════════════════════════════════════════════════════════════════════════
// S09
// ════════════════════════════════════════════════════════════════════════
const S09_EXAMPLES = join(STATIONS, 'S09-review', 'examples')
const EP05_SHOTS = readJsonFile(join(S08_EXAMPLES, 'ep05-wrist', 'shots.json'))

function reuseS04() {
  return { assets: [{ id: 'reuse-a', source: 'posehub:s-x@r1', status: 'reuse' }] }
}

function installS09Upstream(project, options = {}) {
  const upstream = {}
  if (options.shots !== false) {
    stageVersion(project, 'S08-shots', {
      'shots.json': EP05_SHOTS,
      ...(options.handoff ? { 'handoff.json': options.handoff } : {}),
    })
    upstream['S08-shots'] = 'v001'
  }
  const s04 = options.s04 === undefined ? reuseS04() : options.s04
  if (s04) {
    stageVersion(project, 'S04-assets', { 'assets.json': s04 })
    upstream['S04-assets'] = 'v001'
  }
  return upstream
}

test('S09 正例 EP.05 zh v2.2（12 帧）：0 FAIL、不需要开哥确认', async () => {
  const project = makeProject('s09-good')
  const upstream = installS09Upstream(project)
  const review = readJsonFile(join(S09_EXAMPLES, 'review-ep05-zh-v2.2-good.json'))
  const keyframes = readFileSync(join(S09_EXAMPLES, 'keyframes-ep05-zh-v2.2.txt'), 'utf8')
  const result = await run('S09-review', project, { 'review.json': review, 'keyframes.txt': keyframes }, upstream)
  assert.equal(result.ok, true, JSON.stringify(result.results.filter((item) => !item.ok)))
  assert.equal(result.needsConfirm, undefined)
  const list = ids(result)
  for (const id of ['frames', '3d', 'fix', 'pass', 'kaige']) assert.ok(list.includes(`${id}:ok`), `缺 ${id}:ok → ${list.join(',')}`)
  // 没有 boxes.json：几何项必须 warn 并说明
  for (const id of ['text-out', 'text-overlap', 'anchor', 'subject', 'glyph']) {
    const row = result.results.find((item) => item.id === id)
    assert.equal(row.level, 'warn', `${id} 应为 warn`)
    assert.match(row.msg, /boxes\.json/)
  }
})

test('S09 反例 EP.05 v1ph（占位版被整版否）：3D 检出报错', async () => {
  const project = makeProject('s09-v1ph')
  const upstream = installS09Upstream(project)
  const review = readJsonFile(join(S09_EXAMPLES, 'review-ep05-v1ph-bad.json'))
  const keyframes = readFileSync(join(S09_EXAMPLES, 'keyframes-ep05-v1ph.txt'), 'utf8')
  const result = await run('S09-review', project, { 'review.json': review, 'keyframes.txt': keyframes }, upstream)
  assert.equal(result.ok, false)
  assert.ok(fail(result, '3d'), JSON.stringify(result.results.find((item) => item.id === '3d')))
})

test('S09 反例 EP.05 v2 占位：占位未替换 / 无 3D 帧没判 fail → 报错', async () => {
  const project = makeProject('s09-placeholder')
  const upstream = installS09Upstream(project)
  const review = readJsonFile(join(S09_EXAMPLES, 'review-ep05-v2-placeholder.json'))
  const result = await run('S09-review', project, { 'review.json': review }, upstream)
  assert.equal(result.ok, false)
  assert.ok(fail(result, 'placeholder'), JSON.stringify(result.results.find((item) => item.id === 'placeholder')))
  assert.ok(fail(result, '3d'), JSON.stringify(result.results.find((item) => item.id === '3d')))
})

test('S09 fail 必带改法：缺 type/issue/fix.station/path → FAIL', async () => {
  const project = makeProject('s09-fix')
  const upstream = installS09Upstream(project)
  const review = {
    sheet: 'sheet.jpg',
    times: [41.4],
    frames: [{
      t: 41.4, key: 'ex1', beat: 'b3-0.27', say: '慢慢往左倒下去', ok: false,
      issue: '看到问题但没写类型和改法',
    }],
    extraFrames: [],
    askKaige: { needed: false, reasons: '', questions: [] },
    pass: false,
  }
  const result = await run('S09-review', project, { 'review.json': review }, upstream)
  assert.equal(result.ok, false)
  assert.ok(fail(result, 'fix'), JSON.stringify(result.results.find((item) => item.id === 'fix')))

  // 有 type / station，但 S08 path 在 shots.json 里解析不到 → 也 FAIL
  const project2 = makeProject('s09-fix-path')
  const upstream2 = installS09Upstream(project2)
  const review2 = JSON.parse(JSON.stringify(review))
  review2.frames[0].type = '方向错'
  review2.frames[0].fix = { station: 'S08-shots', key: 'ex1', path: 'shots[0].overlays[99].dir', to: 'front' }
  const result2 = await run('S09-review', project2, { 'review.json': review2 }, upstream2)
  assert.equal(result2.ok, false)
  assert.ok(fail(result2, 'fix'), JSON.stringify(result2.results.find((item) => item.id === 'fix')))
})

test('S09 pass 一致：有帧 ok:false 却 pass=true → FAIL', async () => {
  const project = makeProject('s09-pass')
  const upstream = installS09Upstream(project)
  const review = {
    sheet: 'sheet.jpg',
    times: [41.4],
    frames: [{ t: 41.4, key: 'ex1', beat: 'b3', say: '再回来', ok: false, type: '太静', issue: 'A 静止 4 s', fix: { station: 'S08-shots', key: 'ex1', path: 'shots[0].cut', to: 'b1+0.8' } }],
    extraFrames: [],
    askKaige: { needed: false, reason: '', questions: [] },
    pass: true,
  }
  const result = await run('S09-review', project, { 'review.json': review }, upstream)
  assert.equal(result.ok, false)
  assert.ok(fail(result, 'pass'), JSON.stringify(result.results.find((item) => item.id === 'pass')))
})

test('S09 每帧有判定：t 和 keyframes.txt 对不上 → FAIL', async () => {
  const project = makeProject('s09-frames')
  const upstream = installS09Upstream(project)
  const review = {
    sheet: 'sheet.jpg',
    frames: [
      { t: 41.4, key: 'ex1', ok: true, checks: '3D✓' },
      { t: 99.9, key: 'ex1', ok: true, checks: '3D✓' },
    ],
    extraFrames: [],
    askKaige: { needed: false, reason: '', questions: [] },
    pass: true,
  }
  const keyframes = '41.4\n53.6\n'
  const result = await run('S09-review', project, { 'review.json': review, 'keyframes.txt': keyframes }, upstream)
  assert.equal(result.ok, false)
  assert.ok(fail(result, 'frames'), JSON.stringify(result.results.find((item) => item.id === 'frames')))
})

// ── S09 ⊕ 几何（boxes.json） ─────────────────────────────────────────────
function geometryReview() {
  return {
    sheet: 'sheet.jpg',
    times: [41.4, 53.6],
    frames: [
      { t: 41.4, key: 'ex1', beat: 'b3-0.27', say: '慢慢往左倒下去', ok: true, checks: '3D✓ 位置✓ 弧✓' },
      { t: 53.6, key: 'ex3', beat: 'b2+0.73', say: '手腕慢慢往前压下去', ok: true, checks: '3D✓ 位置✓' },
    ],
    extraFrames: [],
    askKaige: { needed: false, reason: '', questions: [] },
    pass: true,
  }
}

const BOXES_GOOD = {
  frames: [
    {
      t: 41.4,
      texts: [{ text: '再回来', x0: 200, y0: 300, x1: 420, y1: 380 }],
      anchors: [{ type: 'ring', joint: 'rightWrist', x: 540, y: 700, jointX: 560, jointY: 710 }],
      subject: { top: 620, bottom: 1200 },
      missingGlyphs: [],
    },
    {
      t: 53.6,
      texts: [{ text: '往前压 ↘', x0: 700, y0: 400, x1: 930, y1: 460 }],
      anchors: [{ type: 'arc-arrow', joint: 'rightWrist', x: 540, y: 700, jointX: 545, jointY: 702 }],
      subject: { top: 640, bottom: 1240 },
      missingGlyphs: [],
    },
  ],
}

const BOXES_BAD = {
  frames: [
    {
      t: 41.4,
      texts: [
        { text: '再回来', x0: 900, y0: 300, x1: 1000, y1: 380 },
        { text: '慢下 2 秒', x0: 905, y0: 300, x1: 1010, y1: 380 },
      ],
      anchors: [{ type: 'ring', joint: 'rightWrist', x: 540, y: 700, jointX: 610, jointY: 700 }],
      subject: { top: 500, bottom: 1200 },
      missingGlyphs: ['腕'],
    },
    {
      t: 53.6,
      texts: [{ text: '往前压 ↘', x0: 700, y0: 400, x1: 930, y1: 460 }],
      anchors: [],
      subject: { top: 640, bottom: 1330 },
      missingGlyphs: [],
    },
  ],
}

test('S09 几何 boxes.json 正常：0 FAIL（文字框/锚点/人物外框/缺字都过）', async () => {
  const project = makeProject('s09-geom-good')
  const upstream = installS09Upstream(project)
  const result = await run('S09-review', project, { 'review.json': geometryReview(), 'boxes.json': BOXES_GOOD }, upstream)
  assert.equal(result.ok, true, JSON.stringify(result.results.filter((item) => !item.ok)))
})

test('S09 几何 boxes.json 越界/互压/锚点偏移/人物出框/缺字：都 FAIL', async () => {
  const project = makeProject('s09-geom-bad')
  const upstream = installS09Upstream(project)
  const result = await run('S09-review', project, { 'review.json': geometryReview(), 'boxes.json': BOXES_BAD }, upstream)
  assert.equal(result.ok, false)
  for (const id of ['text-out', 'text-overlap', 'anchor', 'subject', 'glyph']) {
    assert.ok(fail(result, id), `${id} 应该 FAIL：${JSON.stringify(result.results.find((item) => item.id === id))}`)
  }
})

// ── S09 开哥确认 ────────────────────────────────────────────────────────
function confirmReview() {
  return {
    sheet: 'sheet.jpg',
    times: [41.4, 53.6],
    frames: [
      { t: 41.4, key: 'ex1', beat: 'b3-0.27', say: '慢慢往左倒下去', ok: true, checks: '3D✓' },
      { t: 53.6, key: 'ex3', beat: 'b2+0.73', say: '手腕慢慢往前压下去', ok: true, checks: '3D✓' },
    ],
    extraFrames: [],
    askKaige: { needed: true, reason: '新素材首次接入', questions: ['前压方向右下对吗？'] },
    pass: true,
  }
}

test('S09 开哥确认：S08 firstUse 非空 → needsConfirm；没有大改动 → 不返回', async () => {
  const project = makeProject('s09-kaige-firstuse')
  const upstream = installS09Upstream(project, { handoff: { notes: 'x', firstUse: ['compare'], questions: [] } })
  const result = await run('S09-review', project, { 'review.json': confirmReview() }, upstream)
  assert.equal(result.ok, true, JSON.stringify(result.results.filter((item) => !item.ok)))
  assert.equal(result.needsConfirm, true)
  assert.equal(result.needsConfirmReason, '大改动，关键帧需开哥看一眼')

  const project2 = makeProject('s09-kaige-none')
  const upstream2 = installS09Upstream(project2)
  const result2 = await run('S09-review', project2, { 'review.json': confirmReview() }, upstream2)
  assert.equal(result2.ok, true, JSON.stringify(result2.results.filter((item) => !item.ok)))
  assert.equal(result2.needsConfirm, undefined)
})

test('S09 开哥确认：S04 有新做素材首次拼接图 → needsConfirm；askKaige.needed=false → FAIL', async () => {
  const newS04 = { assets: [{ id: 'new-B', source: 'new', status: 'checked', new: { camera: 'side' } }] }
  const project = makeProject('s09-kaige-s04')
  const upstream = installS09Upstream(project, { s04: newS04 })
  const result = await run('S09-review', project, { 'review.json': confirmReview() }, upstream)
  assert.equal(result.ok, true, JSON.stringify(result.results.filter((item) => !item.ok)))
  assert.equal(result.needsConfirm, true)

  const project2 = makeProject('s09-kaige-missed')
  const upstream2 = installS09Upstream(project2, { s04: newS04 })
  const review = confirmReview()
  review.askKaige = { needed: false, reason: '', questions: [] }
  const result2 = await run('S09-review', project2, { 'review.json': review }, upstream2)
  assert.equal(result2.ok, false)
  assert.ok(fail(result2, 'kaige'), JSON.stringify(result2.results.find((item) => item.id === 'kaige')))
})

test('S09 实例：新素材首次接入 v2.1 拼图（机器项全过 + 2 问开哥）→ 通过并要开哥确认', async () => {
  const project = makeProject('s09-askkaige')
  const newS04 = { assets: [{ id: 'new-B', source: 'new', status: 'checked', new: { camera: 'side' } }] }
  const upstream = installS09Upstream(project, { s04: newS04 })
  const review = readJsonFile(join(S09_EXAMPLES, 'review-ep05-v2.1-clips-askKaige.json'))
  const result = await run('S09-review', project, { 'review.json': review }, upstream)
  assert.equal(result.ok, true, JSON.stringify(result.results.filter((item) => !item.ok)))
  assert.equal(result.needsConfirm, true)
})
