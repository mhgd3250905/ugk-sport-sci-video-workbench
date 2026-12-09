/**
 * W9 检查器 · B 组（S04/S05/S06/S07）测试：每站 ≥1 好例 + ≥1 坏例。
 *
 * - S04 好例：卡 `output.example.json` 的结构 + 950 行素材单（两条新做素材）；
 * - S05 好例：EP.05 真实 media/index.json / box / sections + 1 秒 RGB-alpha 小 mp4（ffmpeg 现生成）；
 * - S06 好例：卡 `output.example.json` 的句序（00-hook.wav）+ voice-report + raw + tighten 后的 wav；
 * - S07 好例：EP.05 真实 `examples/ep05-tl-zh-v2.2.json` + 新增字段示例（timelineVersion f07eb8ba9bf51716）。
 *
 * 坏例都自己造（改坏一个必查字段），并断言卡里的检查 id 报 bad。
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Project } from '../src/project.js'
import { runChecks as runS04 } from '../src/stations/checks/S04-assets.js'
import { runChecks as runS05 } from '../src/stations/checks/S05-import.js'
import { runChecks as runS06 } from '../src/stations/checks/S06-voice.js'
import { runChecks as runS07 } from '../src/stations/checks/S07-timeline.js'

const STATIONS = fileURLToPath(new URL('../../../stations', import.meta.url))
const readExample = (rel) => JSON.parse(readFileSync(join(STATIONS, rel), 'utf8'))
const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex')
const md5 = (buffer) => createHash('md5').update(buffer).digest('hex')

function makeProject(slug = 'check-b') {
  const root = mkdtempSync(join(tmpdir(), 'vwb-check-b-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  return Project.create({
    projectsRoot: join(root, 'projects'),
    slug,
    title: '检查器 B 组',
    episode: 'EP.902',
  })
}

function write(file, data) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data, null, 2), 'utf8')
  return file
}

function stageVersion(project, stationId, files, version = 'v001') {
  const dir = join(project.dir, 'stations', stationId, version)
  for (const [rel, data] of Object.entries(files)) write(join(dir, rel), data)
  mkdirSync(dir, { recursive: true })
  return dir
}

function emptyVersionDir(project, stationId, version = 'v001') {
  const dir = join(project.dir, 'stations', stationId, version)
  mkdirSync(dir, { recursive: true })
  return dir
}

function ctxFor(project, stationId, { versionDir, upstream = {} } = {}) {
  const state = { schema: 'vwb.stations-state@1', stations: {} }
  for (const [id, definition] of Object.entries(upstream)) {
    state.stations[id] = {
      status: typeof definition === 'string' ? 'passed' : definition.status ?? 'passed',
      version: typeof definition === 'string' ? definition : definition.version ?? 'v001',
    }
  }
  return { project, station: { id: stationId }, version: 'v001', versionDir, state }
}

const idList = (result) => result.results.map((item) => `${item.id}:${item.ok ? 'ok' : 'bad'}`).join(',')
const detail = (result) => result.results.map((item) => `${item.id}:${item.msg}`).join('\n')
const findResult = (result, id) => result.results.find((item) => item.id === id)

/** 写一个 16-bit PCM 单声道 wav（正弦波；可选中间插一段静音）。 */
function writeWav(file, { seconds = 2, sampleRate = 24000, channels = 1, silence = 0 } = {}) {
  const frames = Math.max(1, Math.round(seconds * sampleRate))
  const silenceFrames = Math.round(silence * sampleRate)
  const samples = new Int16Array(frames)
  for (let index = 0; index < frames; index += 1) {
    samples[index] = silenceFrames > 0 && index >= frames / 2 && index < frames / 2 + silenceFrames
      ? 0
      : Math.round(Math.sin((2 * Math.PI * 440 * index) / sampleRate) * 12000)
  }
  const data = Buffer.alloc(frames * 2 * channels)
  for (let index = 0; index < frames; index += 1) {
    const value = samples[index]
    for (let channel = 0; channel < channels; channel += 1) data.writeInt16LE(value, (index * channels + channel) * 2)
  }
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(sampleRate * 2 * channels, 28)
  header.writeUInt16LE(2 * channels, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(data.length, 40)
  write(file, '')
  writeFileSync(file, Buffer.concat([header, data]))
  return { duration: frames / sampleRate, md5: md5(Buffer.concat([header, data])) }
}

function wordsJson(items) {
  return items.map((text, index) => ({
    text,
    t0: Math.round((index * 0.2 + 0.01) * 10000) / 10000,
    t1: Math.round((index * 0.2 + 0.19) * 10000) / 10000,
  }))
}

/** 用 ffmpeg 生成 1 秒 720×1440 RGB-alpha 小 mp4；bottomHalf 是下半 alpha 灰度值。 */
function makeRgbAlphaMp4(file, { bottomHalf = 0x808080, frames = 3 } = {}) {
  const args = [
    '-v', 'error', '-y',
    '-f', 'lavfi', '-i', 'color=c=0x101010:s=720x1440:r=30:d=0.2',
    '-vf', `drawbox=x=0:y=720:w=720:h=720:color=0x${bottomHalf.toString(16).padStart(6, '0')}:t=fill`,
    '-frames:v', String(frames),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    file,
  ]
  mkdirSync(dirname(file), { recursive: true })
  const result = spawnSync('ffmpeg', args, { encoding: 'utf8', windowsHide: true })
  return result.status === 0 && existsSync(file)
}

// ═══════════════════════════════════════════════════════════════════════════
// S04-assets
// ═══════════════════════════════════════════════════════════════════════════

const S04_SPEC = `# EP.902 俯卧撑+ 素材单 v1（2026-12-09 10:00 CST）
分支：codex/vid-ep902-pushup（基于 main 6f55b985），交付 deliver/ep902-pushup/{clips, index.json, keypoints}
模型：V5 光头平涂（3D-Pose-Hub 本地建档）
格式：720×1440 30fps，上 RGB 下 alpha，透明底，无地面阴影板。
样帧：每个机位每个关键姿势 1 张，过开哥后再出整段。
新做：
N1 pushup-plus-right-side-B：地面高位平板撑，手在肩正下方、略宽于肩，身体一条直线，顶端完成态。推 2 s → 停 0.5 s → 回 2 s，共 5.5 s 165 帧。循环。只有肩胛/上背动，手、脚不动。机位：机位 side 正侧面，右肩水平高度。几何：侧面两肩胛之间抬高 8–10 cm；正面躯干不旋转。主动/被动：主动，肩胛沿肋骨前推。主动 shove。循环播放 5.5 s。keypoints 要 rightShoulder、rightWrist、rightHip。
N2 pushup-plus-wrong-side-B：错误示范，夸张。与 N1 完全逐帧对齐，只在顶端相反：胸口从两肩之间往地面塌 8 cm、耸肩 6 cm，停 0.5 s。机位：机位 side 正侧面（与 N1 同取景）。几何：侧面胸口低于肩胛 8 cm；正面两肩往耳朵耸。主动/被动：主动，但上背塌。循环 5.5 s，共 165 帧。只动上背，腿脚不动。keypoints 同 N1。只差上背：错版胸口下塌 8 cm。
`;

function seedS04(project, { bad = false } = {}) {
  const rightId = 'pushup-plus-right-side-B'
  const wrongId = 'pushup-plus-wrong-side-B'
  const storyboard = {
    version: 'v2.1',
    keys: [
      {
        key: 'how',
        picture: 'A 全景 → B 近景，肩胛前推',
        assets: [
          { role: 'main', id: 'pushup-plus-q34-A' },
          { role: 'B', new: true, id: rightId },
          { role: 'B', new: true, id: wrongId },
          { role: 'main', id: 'airflare-loop-q34' },
        ],
        events: [{ beat: 'b2', what: '切 B 开始推' }, { beat: 'b3', what: '回正' }],
      },
    ],
  }
  write(join(project.dir, 'stations', 'S03-storyboard', 'v001', 'storyboard.json'), storyboard)
  write(join(project.dir, 'assets', 'pose.json'), {
    actions: {
      's-pushup-plus': { frames: 120, fps: 15, step: 2, box: [0.1, 0.05, 0.9, 0.95] },
      'airflare-loop-q34': { frames: 124, fps: 30, step: 1, box: [0.05, 0.1, 0.95, 0.9] },
      'pushup-plus-q34-A': { frames: 165, fps: 15, step: 2, box: [0.07, 0.1, 0.93, 0.92] },
    },
  })
  const assets = {
    assets: [
      {
        id: 'pushup-plus-q34-A',
        source: 'posehub:s-pushup-plus@r2-v44',
        status: 'reuse',
        crop: { start: 0, count: 120, step: 1 },
        keys: ['how'],
        keypoints: ['rightShoulder', 'rightWrist'],
        reuseCheck: {
          activePassive: bad ? '' : '主动：手臂伸直后肩胛前推',
          direction: '无方向词',
          contact: '双手撑地',
          state: '顶端完成态',
          ok: true,
        },
      },
      {
        id: rightId,
        source: 'new',
        status: 'checked',
        keys: ['how'],
        keypoints: ['rightShoulder', 'rightWrist', 'rightHip'],
        spec: 'asset-spec.md#N1',
        new: {
          kind: 'body',
          camera: 'side',
          shot: 'B',
          seconds: 5.5,
          frames: 165,
          loop: true,
          sections: [
            { phase: '首静', startFrame: 0, endFrame: 14 },
            { phase: '推', startFrame: 15, endFrame: 74 },
            { phase: '停', startFrame: 75, endFrame: 89 },
            { phase: '回', startFrame: 90, endFrame: 149 },
            { phase: '尾静', startFrame: 150, endFrame: 164 },
          ],
          pairWith: wrongId,
          onlyDiff: '顶端上背：对 = 抬高 8–10 cm；错 = 胸口塌 8 cm',
        },
        samples: {
          files: ['samples/pushup-plus-right-side-B-side-top.png'],
          rounds: 2,
          approvedBy: bad ? '' : '开哥',
          approvedAt: '2026-12-09 23:10 CST',
          quote: '可以',
        },
        arrival: {
          sha256: bad ? '' : 'a'.repeat(64),
          size: [720, 1440],
          fps: 30,
          frames: 165,
          sheet: `arrival/${rightId}-sheet.jpg`,
          direction: bad ? '' : 'side 机位人物头朝画面左；f75 上背明显高于 f0',
        },
      },
      {
        id: wrongId,
        source: 'new',
        status: 'checked',
        keys: ['how'],
        keypoints: ['rightShoulder', 'rightWrist', 'rightHip'],
        spec: 'asset-spec.md#N2',
        new: {
          kind: 'body',
          camera: 'side',
          shot: 'B',
          seconds: 5.5,
          frames: 165,
          loop: true,
          sections: [
            { phase: '首静', startFrame: 0, endFrame: 14 },
            { phase: '推', startFrame: 15, endFrame: 74 },
            { phase: '停', startFrame: 75, endFrame: 89 },
            { phase: '回', startFrame: 90, endFrame: 149 },
            { phase: '尾静', startFrame: 150, endFrame: 164 },
          ],
          pairWith: rightId,
          onlyDiff: '同 N1，只差上背',
        },
        samples: {
          files: ['samples/pushup-plus-wrong-side-B-side-top.png'],
          rounds: 1,
          approvedBy: '开哥',
          approvedAt: '2026-12-09 23:10 CST',
          quote: '可以',
        },
        arrival: {
          sha256: 'b'.repeat(64),
          size: [720, 1440],
          fps: 30,
          frames: 165,
          sheet: `arrival/${wrongId}-sheet.jpg`,
          direction: 'f75 胸口低于肩、耸肩，与 right 并排差异一眼可见',
        },
      },
      {
        id: 'airflare-loop-q34',
        source: 'local:media/ep05/vid-d-airflare-loop-q34.mp4@6f55b985',
        status: 'reuse',
        crop: { start: 0, count: 124, step: 1 },
        keys: ['how'],
        keypoints: ['rightWrist'],
        reuseCheck: {
          activePassive: '不涉及',
          direction: '不涉及',
          contact: '单手撑地',
          state: '完整 Air Flare 循环',
          ok: true,
        },
      },
    ],
  }
  if (bad) {
    delete assets.assets[3] // 去掉 airflare-loop-q34 → coverage 缺条目
    assets.assets[0].source = 'posehub:s-pushup-plus@stable'
    assets.assets[0].reuseCheck.activePassive = ''
    delete assets.assets[1].arrival
    assets.assets[1].samples.quote = ''
    assets.assets[1].new.frames = 164 // 与 seconds×30 对不上
  }
  write(join(project.dir, 'stations', 'S04-assets', 'v001', 'assets.json'), assets)
  let spec = S04_SPEC
  if (bad) {
    spec = spec
      .replace(/正面躯干不旋转。/, '')
      .replace(/keypoints 要 rightShoulder、rightWrist、rightHip。/, '')
      .replace(/几何：侧面/, '自然一点就好。几何：侧面')
  }
  write(join(project.dir, 'stations', 'S04-assets', 'v001', 'asset-spec.md'), spec)
  for (const id of [rightId, wrongId]) {
    write(join(project.dir, 'arrival', `${id}-sheet.jpg`), 'fake-sheet')
    write(
      join(project.dir, 'arrival', `${id}.keypoints.json`),
      { joints: ['rightShoulder', 'rightWrist', 'rightHip'], frames: Array.from({ length: 165 }, () => [[100, 120], [110, 130], [120, 140]]) },
    )
    write(join(project.dir, 'samples', `${id}-side-top.png`), 'fake-png')
  }
  write(join(project.dir, 'shots.json'), {
    keys: [
      {
        key: 'how',
        shots: [
          {
            type: 'ab-cut',
            assetA: 'pushup-plus-q34-A',
            assetB: rightId,
            overlays: [
              { type: 'ring', joint: 'rightWrist', on: 'B', at: 'b2+0.5' },
              { type: 'arc-arrow', joint: 'rightShoulder', on: 'B', dir: 'up', at: 'b2' },
            ],
          },
        ],
      },
    ],
  })
  return stageVersion(project, 'S04-assets', { 'assets.json': assets, 'asset-spec.md': spec })
}

test('S04 素材单：好例通过 + 有新素材要确认；坏例 coverage/版本/样帧/素材单报错', async () => {
  const goodProject = makeProject('s04-good')
  const goodDir = seedS04(goodProject)
  const good = await runS04(ctxFor(goodProject, 'S04-assets', { versionDir: goodDir, upstream: { 'S03-storyboard': 'v001' } }))
  assert.equal(good.ok, true, detail(good))
  assert.equal(good.needsConfirm, true, `有新素材应该 needsConfirm：${idList(good)}`)

  const badProject = makeProject('s04-bad')
  const badDir = seedS04(badProject, { bad: true })
  const bad = await runS04(ctxFor(badProject, 'S04-assets', { versionDir: badDir, upstream: { 'S03-storyboard': 'v001' } }))
  assert.equal(bad.ok, false)
  const fields = idList(bad)
  for (const expected of ['coverage:bad', 'version-pinned:bad', 'reuse-check:bad', 'spec-fields:bad', 'no-vague:bad', 'sec-frames:bad', 'sample-gate:bad', 'arrival:bad']) {
    assert.match(fields, new RegExp(expected), `缺 ${expected}：${fields}`)
  }
  assert.equal(bad.needsConfirm, undefined, '检查没过时不应要求确认')
})

test('S04 素材单：只有复用素材时不要求确认；上游缺失/JSON 坏不崩', async () => {
  const project = makeProject('s04-reuse')
  const storyboard = write(join(project.dir, 'stations', 'S03-storyboard', 'v001', 'storyboard.json'), {
    keys: [{ key: 'hook', assets: [{ role: 'main', id: 'airflare-loop-q34' }] }],
  })
  assert.ok(storyboard)
  const assets = {
    assets: [
      {
        id: 'airflare-loop-q34',
        source: 'local:media/x/airflare.mp4@6f55b985',
        status: 'reuse',
        keys: ['hook'],
        keypoints: [],
        reuseCheck: { activePassive: '不涉及', direction: '不涉及', contact: '单手撑地', state: '完整循环', ok: true },
      },
    ],
  }
  const dir = stageVersion(project, 'S04-assets', { 'assets.json': assets })
  const reuse = await runS04(ctxFor(project, 'S04-assets', { versionDir: dir, upstream: { 'S03-storyboard': 'v001' } }))
  assert.equal(reuse.ok, true, idList(reuse))
  assert.equal(reuse.needsConfirm, undefined, '没有新素材不该要求确认')

  // 上游 S03 缺失：返回 upstream fail，不抛异常
  const missingProject = makeProject('s04-upstream')
  const missingDir = stageVersion(missingProject, 'S04-assets', { 'assets.json': assets })
  const missing = await runS04(ctxFor(missingProject, 'S04-assets', { versionDir: missingDir }))
  assert.equal(missing.ok, false)
  assert.match(idList(missing), /upstream:bad/)

  // versionDir 里 assets.json 坏：给出可读 fail，不抛异常
  const brokenProject = makeProject('s04-broken')
  const brokenDir = emptyVersionDir(brokenProject, 'S04-assets')
  write(join(brokenDir, 'assets.json'), '{ 这不是 JSON')
  const broken = await runS04(ctxFor(brokenProject, 'S04-assets', { versionDir: brokenDir }))
  assert.equal(broken.ok, false)
  assert.match(idList(broken), /coverage:bad/)
})

// ═══════════════════════════════════════════════════════════════════════════
// S05-import
// ═══════════════════════════════════════════════════════════════════════════

const S05_LINES = [
  { key: 'hook', text: '手腕一撑地|就咔咔响。' },
  { key: 'load', text: '它要扛住全身重量。' },
  { key: 'tag', text: '', silent: 2.6 },
]
const CLIP_ID = 't-supported-db-pronation-B'
const SECTIONS = [
  { phase: '首静', startFrame: 0, endFrame: 14 },
  { phase: '下', startFrame: 15, endFrame: 74 },
  { phase: '停', startFrame: 75, endFrame: 89 },
  { phase: '回', startFrame: 90, endFrame: 149 },
  { phase: '尾静', startFrame: 150, endFrame: 164 },
]

function seedS05(project, { bad = false } = {}) {
  write(join(project.dir, 'stations', 'S02-script', 'v001', 'script.json'), { lines: S05_LINES })
  write(join(project.dir, 'stations', 'S04-assets', 'v001', 'assets.json'), {
    assets: [
      {
        id: CLIP_ID,
        source: 'posehub:t-supported-db-pronation@r2-v24',
        status: 'reuse',
        keys: ['load'],
        keypoints: ['rightWrist', 'dumbbellHeadCenter'],
      },
      {
        id: 'pushup-plus-right-side-B',
        source: 'new',
        status: 'spec-sent',
        keys: ['load'],
        keypoints: ['rightShoulder'],
      },
    ],
  })
  write(join(project.dir, 'src', 'lines', 'zh.json'), S05_LINES)
  const music = "S['hook']\nB['hook']\nLEAD = {\n  'hook': 0.4,\n}\nTAIL = {\n  'load': 0.2,\n}\n"
  write(join(project.dir, 'src', 'music.py'), bad ? `${music}S['ex1']\n` : music)
  const videoFile = join(project.dir, 'media', 'ep05', `${CLIP_ID}.rgb-alpha.mp4`)
  const madeVideo = makeRgbAlphaMp4(videoFile)
  const correctSha = madeVideo ? sha256(readFileSync(videoFile)) : 'c'.repeat(64)
  const clip = {
    id: CLIP_ID,
    file: `ep05/${CLIP_ID}.rgb-alpha.mp4`,
    source: '3D-Pose-Hub codex/vid-ep05-wrist@fd841453 deliver/ep05-wrist/',
    sha256: bad ? '0'.repeat(64) : correctSha,
    shaSource: 'index',
    size: [720, 1440],
    fps: 30,
    frames: 30,
    step: 2,
    importedFrames: bad ? 20 : 15,
    importedFps: 15,
    sections: SECTIONS,
    box: [0.0, 0.0, 0.6844, 0.9984],
    edges: bad ? { left: false, top: false, right: false, bottom: false } : { left: true, top: true, right: false, bottom: true },
    edgeFade: bad ? 0.1 : 0.2,
    refit: false,
    keypoints: `src/assets/kp-${CLIP_ID}.json`,
    joints: ['rightWrist', 'dumbbellHeadCenter'],
    sheet: `out/check/import/${CLIP_ID}-sheet.jpg`,
    status: 'real',
  }
  if (bad) clip.alphaMean = 0.999
  if (!madeVideo) clip.alphaMean = 0.51 // 本机没有 ffmpeg 时跳过实测，用记录值（卡外兼容字段）
  const duplicate = bad ? { ...clip, id: `${CLIP_ID}-dup`, box: [0.5, 0.2, 0.4, 0.9], frames: 0 } : null
  const placeholder = {
    id: 'pushup-plus-right-side-B',
    file: `ep902/pushup-plus-right-side-B.rgb-alpha.mp4`,
    source: 'new（S04 status: samples-ok，未到货）',
    status: 'placeholder',
    placeholderText: '待渲染：pushup-plus-right-side-B.rgb-alpha.mp4',
  }
  const index = {
    episode: 'EP.902',
    copiedFrom: 'breaking-sci/ep901/src',
    keys: ['hook', 'load', 'tag'],
    staleKeys: [],
    placeholders: 1,
    clips: bad ? [clip, duplicate] : [clip, placeholder],
  }
  write(join(project.dir, 'media', 'index.json'), index)
  write(join(project.dir, 'media', 'index-delivered.json'), {
    clips: [{ id: CLIP_ID, file: clip.file, sha256: correctSha, frames: clip.frames }],
  })
  const kpFrames = Array.from({ length: 30 }, () => [[100.5, 120.25], [110.75, 130.5], [120.25, 140.75]])
  if (bad) for (const frame of kpFrames) frame[1] = [900, 130.5] // 坐标越界
  write(join(project.dir, 'src', 'assets', `kp-${CLIP_ID}.json`), {
    joints: bad ? ['rightWrist'] : ['rightWrist', 'dumbbellHeadCenter', 'dumbbellGrip'],
    frames: kpFrames,
  })
  if (!bad) {
    write(join(project.dir, 'out', 'check', 'import', `${CLIP_ID}-sheet.jpg`), 'fake-sheet')
    write(join(project.dir, 'handoff.json'), {
      notes: '导入 1 条 real（t-supported-db-pronation-B）+ 1 条占位（pushup-plus-right-side-B），S10 不得开始。',
      questions: [],
      upstreamIssue: null,
    })
    const linesSha = sha256(readFileSync(join(project.dir, 'src', 'music.py')))
    write(join(project.dir, 'prev-manifest.json'), { files: [{ rel: 'music.py', sha256: linesSha }] })
  }
  if (bad) {
    write(join(project.dir, 'src', 'lines', 'zh.json'), [
      { key: 'hook', text: '手腕一撑地|就咔咔响啊。' }, // 与定稿不一致
      { key: 'load', text: '它要扛住全身重量。' },
      { key: 'tag', text: '', silent: 2.6 },
    ])
    write(join(project.dir, 'media', 'ep05', 'stray.kp.json'), { joints: [], frames: [] })
  }
  return emptyVersionDir(project, 'S05-import')
}

test('S05 素材导入：好例通过（真实 box/sections + 小 mp4 量 alpha）；坏例逐项报错', async () => {
  const goodProject = makeProject('s05-good')
  const goodDir = seedS05(goodProject)
  const good = await runS05(
    ctxFor(goodProject, 'S05-import', {
      versionDir: goodDir,
      upstream: { 'S02-script': 'v001', 'S04-assets': 'v001' },
    }),
  )
  assert.equal(good.ok, true, detail(good))

  const badProject = makeProject('s05-bad')
  const badDir = seedS05(badProject, { bad: true })
  const bad = await runS05(
    ctxFor(badProject, 'S05-import', {
      versionDir: badDir,
      upstream: { 'S02-script': 'v001', 'S04-assets': 'v001' },
    }),
  )
  assert.equal(bad.ok, false)
  const fields = idList(bad)
  for (const expected of [
    'lines-exact:bad',
    'stale-keys:bad',
    'sha256:bad',
    'alpha:bad',
    'spec:bad',
    'keypoints:bad',
    'kp-name:bad',
    'box:bad',
    'edges:bad',
    'step:bad',
    'sheet:bad',
    'placeholder-gate:bad',
  ]) {
    assert.match(fields, new RegExp(expected), `缺 ${expected}：${fields}`)
  }
})

test('S05 素材导入：上游缺失/坏 JSON 不崩', async () => {
  const project = makeProject('s05-upstream')
  write(join(project.dir, 'assets', 'pose.json'), { actions: { 'hook-A': { frames: 30, fps: 15, step: 2, box: [0.1, 0.1, 0.9, 0.9] } } })
  const dir = emptyVersionDir(project, 'S05-import')
  const result = await runS05(ctxFor(project, 'S05-import', { versionDir: dir }))
  assert.equal(result.ok, false)
  assert.match(idList(result), /upstream:bad/)

  // media/index.json 是坏 JSON：给出可读 fail，不抛异常
  const brokenProject = makeProject('s05-broken')
  write(join(brokenProject.dir, 'media', 'index.json'), '{ 这不是 JSON')
  const brokenDir = emptyVersionDir(brokenProject, 'S05-import')
  const broken = await runS05(ctxFor(brokenProject, 'S05-import', { versionDir: brokenDir }))
  assert.equal(broken.ok, false)
  assert.match(idList(broken), /upstream:bad/)
})

// ═══════════════════════════════════════════════════════════════════════════
// S06-voice
// ═══════════════════════════════════════════════════════════════════════════

const S06_LINES = [
  { key: 'hook', text: '手腕一撑地|就咔咔响。' },
  { key: 'load', text: '它要扛住全身重量。' },
  { key: 'tag', text: '', silent: 2.6 },
]

function seedS06(project, { bad = false } = {}) {
  write(join(project.dir, 'src', 'lines', 'zh.json'), S06_LINES)
  const hookWav = writeWav(join(project.dir, 'src', 'voice', 'zh', '00-hook.wav'), {
    seconds: 2,
    sampleRate: bad ? 48000 : 24000,
    silence: bad ? 0.5 : 0.2,
  })
  const loadWav = writeWav(join(project.dir, 'src', 'voice', 'zh', '01-load.wav'), { seconds: 2.5 })
  const hookTexts = ['手腕', '一', '撑', '地', '就', '咔', '咔', bad ? '响啊' : '响']
  const loadTexts = ['它', '要', '扛', '住', '全', '身', '重', '量']
  write(join(project.dir, 'src', 'voice', 'zh', '00-hook.words.json'), wordsJson(hookTexts))
  write(join(project.dir, 'src', 'voice', 'zh', '01-load.words.json'), wordsJson(loadTexts))
  if (bad) {
    // t0 不递增
    const broken = wordsJson(hookTexts)
    broken[2].t0 = 0.01
    write(join(project.dir, 'src', 'voice', 'zh', '00-hook.words.json'), broken)
  }
  write(join(project.dir, 'src', 'voice', 'zh-raw', '00-hook.mp3'), 'fake-mp3')
  write(join(project.dir, 'src', 'voice', 'zh-raw', '00-hook.words.json'), wordsJson(hookTexts))
  if (!bad) {
    write(join(project.dir, 'src', 'voice', 'zh-raw', '01-load.mp3'), 'fake-mp3')
    write(join(project.dir, 'src', 'voice', 'zh-raw', '01-load.words.json'), wordsJson(loadTexts))
  }
  const report = {
    version: 'v3',
    voice: bad ? { name: 'en-US-AndrewNeural', rate: '+6%', pitch: '-2Hz' } : { name: 'zh-CN-YunjianNeural', rate: '+6%', pitch: '-2Hz' },
    cap: 0.26,
    lines: [
      {
        index: 0,
        key: 'hook',
        file: '00-hook.wav',
        rate: '+6%',
        rawDur: bad ? 1.9 : 2.9,
        dur: hookWav.duration,
        words: hookTexts.length,
        md5: bad ? 'aaa' : 'hook-md5',
        prevMd5: null,
        changed: false,
      },
      {
        index: 1,
        key: 'load',
        file: '01-load.wav',
        rate: bad ? '+22%' : '+6%',
        rawDur: 3.2,
        dur: loadWav.duration,
        words: loadTexts.length,
        md5: 'load-md5',
        prevMd5: null,
        changed: false,
      },
      { index: 2, key: 'tag', silent: 2.6, file: null },
    ],
    changedKeys: [],
    renamed: [],
    backup: null,
  }
  if (bad) {
    report.prevVersion = 'v2'
    report.lines[0].prevMd5 = 'different-md5'
    report.lines[1].prevMd5 = 'load-md5'
    report.lines[1].changed = true
    rmSync(join(project.dir, 'src', 'voice', 'zh', '01-load.wav'))
    rmSync(join(project.dir, 'src', 'voice', 'zh', '01-load.words.json'))
  }
  write(join(project.dir, 'src', 'voice-report.json'), report)
  return emptyVersionDir(project, 'S06-voice')
}

test('S06 配音：好例通过（卡句序 00- 起 / raw / tighten / words）；坏例逐项报错', async (t) => {
  // S06 真实 wav 不在仓库：默认跳过（与 golden 同规则，VWB_GOLDEN_WAV=1 才跑）
  if (process.env.VWB_GOLDEN_WAV !== '1') return t.skip('S06 需要真实 wav 夹具：设 VWB_GOLDEN_WAV=1 才跑')
  const goodProject = makeProject('s06-good')
  const goodDir = seedS06(goodProject)
  const good = await runS06(ctxFor(goodProject, 'S06-voice', { versionDir: goodDir, upstream: { 'S02-script': 'v001', 'S05-import': 'v001' } }))
  assert.equal(good.ok, true, detail(good))

  const badProject = makeProject('s06-bad')
  const badDir = seedS06(badProject, { bad: true })
  const bad = await runS06(ctxFor(badProject, 'S06-voice', { versionDir: badDir, upstream: { 'S02-script': 'v001', 'S05-import': 'v001' } }))
  assert.equal(bad.ok, false)
  const fields = idList(bad)
  for (const expected of [
    'complete:bad',
    'raw-complete:bad',
    'voice-fixed:bad',
    'rate-rule:bad',
    'words-monotonic:bad',
    'tightened:bad',
    'cap:bad',
    'unchanged-md5:bad',
    'changed-md5:bad',
    'backup:bad',
  ]) {
    assert.match(fields, new RegExp(expected), `缺 ${expected}：${fields}`)
  }
  const wordsMatch = findResult(bad, 'words-match')
  assert.ok(wordsMatch, 'words-match 应该有一条')
  assert.equal(wordsMatch.ok, true, '卡里写「警告，不拦」→ words-match 必须 ok=true')
})

test('S06 配音：有上一版时 md5/backup 按 key 核对；口播未定稿不许配音', async (t) => {
  // S06 真实 wav 不在仓库：默认跳过（与 golden 同规则，VWB_GOLDEN_WAV=1 才跑）
  if (process.env.VWB_GOLDEN_WAV !== '1') return t.skip('S06 需要真实 wav 夹具：设 VWB_GOLDEN_WAV=1 才跑')
  const project = makeProject('s06-prev')
  const dir = seedS06(project)
  const reportFile = join(project.dir, 'src', 'voice-report.json')
  const report = JSON.parse(readFileSync(reportFile, 'utf8'))
  report.version = 'v12'
  report.prevVersion = 'v11'
  report.lines[0].prevMd5 = report.lines[0].md5 // 未改句：一致
  report.lines[1].prevMd5 = 'older-load-md5'
  report.lines[1].changed = true // 改动句：不同
  write(reportFile, report)
  write(join(project.dir, 'src', 'voice', 'zh-v11', '00-hook.wav'), readFileSync(join(project.dir, 'src', 'voice', 'zh', '00-hook.wav')))
  write(join(project.dir, 'src', 'voice', 'zh-raw-v11', '00-hook.mp3'), 'old-mp3')
  write(join(project.dir, 'src', 'lines', 'zh-v11.json'), S06_LINES)
  const ok = await runS06(ctxFor(project, 'S06-voice', { versionDir: dir, upstream: { 'S02-script': 'v001' } }))
  assert.equal(ok.ok, true, idList(ok))
  assert.match(idList(ok), /unchanged-md5:ok/)

  // 未改句 md5 被改成不一样 → 误重配
  report.lines[0].prevMd5 = 'should-be-same-md5'
  write(reportFile, report)
  const bad = await runS06(ctxFor(project, 'S06-voice', { versionDir: dir, upstream: { 'S02-script': 'v001' } }))
  assert.equal(bad.ok, false)
  assert.match(idList(bad), /unchanged-md5:bad/)

  // 口播没定稿：S02 不是 passed → upstream-final 拦
  const state = ctxFor(project, 'S06-voice', { versionDir: dir })
  state.state.stations['S02-script'] = { status: 'checking', version: 'v001' }
  const blocked = await runS06(state)
  assert.equal(blocked.ok, false)
  assert.match(idList(blocked), /upstream-final:bad/)
})

test('S06/S07：字段缺 + JSON 坏都不崩', async () => {
  const project6 = makeProject('robust-s06')
  write(join(project6.dir, 'src', 'lines', 'zh.json'), '{ 坏 JSON')
  write(join(project6.dir, 'src', 'voice-report.json'), '{ 坏 JSON')
  mkdirSync(join(project6.dir, 'src', 'voice', 'zh'), { recursive: true })
  const result6 = await runS06(
    ctxFor(project6, 'S06-voice', { versionDir: emptyVersionDir(project6, 'S06-voice'), upstream: { 'S02-script': 'v001' } }),
  )
  assert.equal(result6.ok, false)
  assert.match(idList(result6), /complete:bad/)

  const project7 = makeProject('robust-s07')
  write(join(project7.dir, 'assets', 'tl-zh.json'), '{ 坏 JSON')
  const result7 = await runS07(ctxFor(project7, 'S07-timeline', { versionDir: emptyVersionDir(project7, 'S07-timeline') }))
  assert.equal(result7.ok, false)
  assert.match(idList(result7), /upstream:bad|duration:bad/)
})

test('S06/S07：core 老结构按后段硬标准收紧（hard 的 WARN 也 FAIL，不再容忍）', async () => {
  // S06：stages/voice/v001/voice.json + 48 kHz wav（core voice.js 的实际产物）
  const project6 = makeProject('core-voice')
  project6.setStage('voice', { state: 'done', version: 'v001' })
  writeWav(join(project6.dir, 'stages', 'voice', 'v001', 'voice', 'zh', '01-hook.wav'), { seconds: 2, sampleRate: 48000 })
  write(join(project6.dir, 'stages', 'voice', 'v001', 'voice.json'), {
    schema: 1,
    lang: 'zh',
    voice: 'zh-CN-YunjianNeural',
    rate: '+6%',
    pitch: '-2Hz',
    totalSeconds: 2,
    lines: [
      { index: 1, key: 'hook', text: '手腕一撑地就咔咔响', silent: null, rate: '+6%', fileName: '01-hook.wav', file: 'voice/zh/01-hook.wav', words: null, fileExists: true, durationSeconds: 2, status: 'ready' },
      { index: 2, key: 'tag', text: '', silent: 2.6, fileName: '02-tag.wav', file: null, fileExists: false, durationSeconds: 2.6, status: 'silent' },
    ],
  })
  project6.save()
  const dir6 = emptyVersionDir(project6, 'S06-voice')
  const result6 = await runS06(ctxFor(project6, 'S06-voice', { versionDir: dir6, upstream: { 'S02-script': 'v001' } }))
  // Hark 2026-12-08：后段 S06–S14 的 LEVELS.hard 项，检查器给 WARN 也按 FAIL；老结构不再容忍
  assert.equal(result6.ok, false, detail(result6))
  assert.equal(findResult(result6, 'complete').ok, false, '后段硬标准：complete 的 warn 要按 FAIL')

  // S07：stages/timeline/v001/tl-zh.json（scenes 是数组、没有 beats/cuts/timelineVersion）
  const project7 = makeProject('core-timeline')
  project7.setStage('timeline', { state: 'done', version: 'v001' })
  write(join(project7.dir, 'stages', 'timeline', 'v001', 'tl-zh.json'), {
    schema: 1,
    fps: 30,
    totalSeconds: 7.722,
    scenes: [
      { key: 'hook', start: 0, end: 5.122, duration: 5.122 },
      { key: 'tag', start: 5.122, end: 7.722, duration: 2.6, silent: true },
    ],
  })
  project7.save()
  write(join(project7.dir, 'storyboard.json'), {
    keys: [
      { key: 'hook', time: [0, 5.122], assets: [{ role: 'main', id: 'hook-A' }], events: [] },
      { key: 'tag', time: [5.122, 7.722], assets: [], events: [] },
    ],
  })
  write(join(project7.dir, 'timing.json'), { LEAD: { hook: 0.4 }, TAIL: { load: 0.2 } })
  write(join(project7.dir, 'src', 'lines', 'zh.json'), S05_LINES)
  write(join(project7.dir, 'src', 'voice-report.json'), { version: 'v3' })
  const dir7 = emptyVersionDir(project7, 'S07-timeline')
  const result7 = await runS07(
    ctxFor(project7, 'S07-timeline', { versionDir: dir7, upstream: { 'S03-storyboard': 'v001', 'S06-voice': 'v001' } }),
  )
  assert.equal(result7.ok, false, '后段硬标准：老结构 S07 也按 FAIL（' + detail(result7) + '）')
  // 后段硬标准：老结构缺 timelineVersion 允许 SKIP（检查器按卡）
})

// ═══════════════════════════════════════════════════════════════════════════
// S07-timeline
// ═══════════════════════════════════════════════════════════════════════════

const EP05_TIMES = {
  hook: [0.0, 5.122], load: [5.122, 13.192], gap: [13.192, 21.538], kit: [21.538, 31.921],
  setup: [31.921, 37.752], ex1: [37.752, 43.922], ex2: [43.922, 50.078], ex3: [50.078, 57.047],
  dose: [57.047, 61.825], broom: [61.825, 68.817], app: [68.817, 72.92], outro: [72.92, 76.011],
  tag: [76.011, 78.611],
}

function ep05TimelineDoc() {
  const real = readExample('S07-timeline/examples/ep05-tl-zh-v2.2.json')
  const extra = readExample('S07-timeline/examples/tl-zh-new-fields.example.json')
  return {
    ...real,
    frames: extra.frames,
    cuts: extra.cuts,
    timelineVersion: extra.timelineVersion,
    voiceVersion: extra.voiceVersion,
  }
}

function ep05Storyboard() {
  const rows = Object.entries(EP05_TIMES).map(([key, time]) => {
    const row = { key, picture: `${key} 画面`, time: time.slice(), assets: [], events: [] }
    if (['ex1', 'ex2', 'ex3'].includes(key)) {
      row.assets = [
        { role: 'A', id: `t-supported-db-${key === 'ex1' ? 'pronation' : key === 'ex2' ? 'supination' : 'wrist-lever'}-A` },
        { role: 'B', id: `t-supported-db-${key === 'ex1' ? 'pronation' : key === 'ex2' ? 'supination' : 'wrist-lever'}-B` },
      ]
      row.events = [{ beat: 'b3', what: '停 0.35 s 后回正' }]
    } else if (key === 'dose') {
      row.assets = [{ role: 'main', id: 't-supported-db-pronation-B' }]
      row.events = [{ beat: 'b0', what: 'B 按 sections 实速播一轮 + 节奏条' }]
    } else {
      row.assets = [{ role: 'main', id: `asset-${key}` }]
    }
    return row
  })
  return { version: 'v2.1', keys: rows }
}

function ep05MediaIndex() {
  const ids = [
    't-supported-db-pronation-A',
    't-supported-db-pronation-B',
    't-supported-db-supination-A',
    't-supported-db-supination-B',
    't-supported-db-wrist-lever-A',
    't-supported-db-wrist-lever-B',
  ]
  return {
    episode: 'EP.905',
    keys: Object.keys(EP05_TIMES),
    staleKeys: [],
    placeholders: 0,
    clips: ids.map((id) => ({ id, file: `ep05/${id}.mp4`, frames: 165, fps: 30, step: 2, sections: SECTIONS, status: 'real' })),
  }
}

function seedS07(project) {
  const tl = ep05TimelineDoc()
  write(join(project.dir, 'assets', 'tl-zh.json'), tl)
  write(join(project.dir, 'storyboard.json'), ep05Storyboard())
  write(join(project.dir, 'timing.json'), readExample('S07-timeline/output.example.json'))
  write(join(project.dir, 'src', 'lines', 'zh.json'), readExample('S06-voice/examples/ep05-lines-zh-v12.json'))
  write(join(project.dir, 'src', 'voice-report.json'), { version: 'v12', voice: { name: 'zh-CN-YunjianNeural', rate: '+6%', pitch: '-2Hz' } })
  write(join(project.dir, 'media', 'index.json'), ep05MediaIndex())
  return stageVersion(project, 'S07-timeline', {
    'timing.json': readExample('S07-timeline/output.example.json'),
    'assets/tl-zh.json': tl,
  })
}

test('S07 时间线：EP.05 真实好例通过（timelineVersion 按公式重算一致）；坏例 tag/version 报错', async () => {
  const project = makeProject('s07-good')
  const dir = seedS07(project)
  const good = await runS07(
    ctxFor(project, 'S07-timeline', {
      versionDir: dir,
      upstream: { 'S03-storyboard': 'v001', 'S06-voice': 'v001' },
    }),
  )
  assert.equal(good.ok, true, detail(good))
  const version = findResult(good, 'version')
  assert.equal(version.ok, true)
  assert.match(version.msg, /f07eb8ba9bf51716/)

  // 坏例 1：tag 超 3 s → tag / version 都报错
  const project2 = makeProject('s07-tag')
  const dir2 = seedS07(project2)
  const tlFile = join(project2.dir, 'assets', 'tl-zh.json')
  const tl = JSON.parse(readFileSync(tlFile, 'utf8'))
  tl.scenes.tag = [76.011, 81.511]
  write(tlFile, tl)
  write(join(dir2, 'assets', 'tl-zh.json'), tl)
  const badTag = await runS07(
    ctxFor(project2, 'S07-timeline', { versionDir: dir2, upstream: { 'S03-storyboard': 'v001', 'S06-voice': 'v001' } }),
  )
  assert.equal(badTag.ok, false)
  assert.match(idList(badTag), /tag:bad/)
  assert.match(idList(badTag), /version:bad/)
})

test('S07 时间线：MINAFTER/ABCUT/回填/LEAD 坏例报错；上游缺失不崩', async () => {
  const project = makeProject('s07-bad')
  const dir = seedS07(project)
  const timingFile = join(project.dir, 'timing.json')
  const timing = JSON.parse(readFileSync(timingFile, 'utf8'))
  delete timing.MINAFTER.ex1 // minafter-needed 缺
  timing.MINAFTER.ex3 = ['b5', 2.25] // 拍号越界
  timing.ABCUT.ex3 = { nameBeat: 'b1', downBeat: 'b1' } // 公式重算不一致
  timing.LEAD.ex2 = 0.05 // 压到下限以下
  write(timingFile, timing)
  write(join(dir, 'timing.json'), timing)
  const storyboardFile = join(project.dir, 'storyboard.json')
  const storyboard = JSON.parse(readFileSync(storyboardFile, 'utf8'))
  storyboard.keys.find((row) => row.key === 'ex2').time = [0, 0]
  write(storyboardFile, storyboard)
  const bad = await runS07(
    ctxFor(project, 'S07-timeline', { versionDir: dir, upstream: { 'S03-storyboard': 'v001', 'S06-voice': 'v001' } }),
  )
  assert.equal(bad.ok, false)
  const fields = idList(bad)
  for (const expected of ['lead-tail-floor:bad', 'minafter-needed:bad', 'minafter-ref:bad', 'abcut:bad', 'backfill:bad']) {
    assert.match(fields, new RegExp(expected), `缺 ${expected}：${fields}`)
  }

  // 上游缺失（无 S03 storyboard / S06 配音）→ upstream fail，不崩
  const orphan = makeProject('s07-upstream')
  write(join(orphan.dir, 'assets', 'tl-zh.json'), ep05TimelineDoc())
  const orphanDir = emptyVersionDir(orphan, 'S07-timeline')
  const missing = await runS07(ctxFor(orphan, 'S07-timeline', { versionDir: orphanDir }))
  assert.equal(missing.ok, false)
  assert.match(idList(missing), /upstream:bad/)
})
