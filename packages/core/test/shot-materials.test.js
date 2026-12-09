/** 分镜素材清单 + 刷新素材（shot-materials.js）。 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { BANNED } from '../src/stages/copy-check.js'
import {
  buildMaterialList,
  findInboxMaterial,
  materialSlotId,
  materialStatus,
  readMaterialState,
  refreshMaterials,
  renderMaterialListMarkdown,
} from '../src/shot-materials.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const HAS_FFMPEG = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).status === 0
const ffmpeg = (args) => {
  const run = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
}

const ROWS = [
  { scene: 'hook', picture: '拍1 侧面坐姿 → 拍2 起身', asset: '', seconds: 4 },
  { scene: 'cause', picture: '推镜到臀部', asset: 'glute-bridge', seconds: 0 },
]
const COPY = new Map([['hook', '久坐之后跳 bboy，|最吃亏的是臀大肌。'], ['cause', '坐久了臀大肌像睡着了，发力全靠腰。']])

function project(dir) {
  return { dir, data: { episode: 'EP.947', title: '久坐跳 bboy 先练臀' } }
}

test('清单：每镜一个槽，不看 asset 是否填；秒数/帧数/命名/路径/状态', () => {
  const dir = makeTempDir('materials-list')
  try {
    const list = buildMaterialList(project(dir), { rows: ROWS, copyLines: COPY })
    assert.equal(list.shots.length, 2)
    const [hook, cause] = list.shots
    assert.equal(hook.slot, 'shot-hook')
    assert.equal(hook.seconds, 4)
    assert.equal(hook.frames, 120)
    assert.equal(hook.status, 'missing')
    assert.equal(hook.files.rgbAlpha, 'hook.rgb-alpha.mp4')
    assert.equal(hook.recommended, join(dir, 'materials', 'inbox', 'hook.rgb-alpha.mp4'))
    assert.equal(cause.secondsEstimated, true)
    assert.ok(cause.frames > 0)
    assert.match(cause.poseHubHint, /glute-bridge/)
    assert.equal(cause.slot, 'shot-cause', '填了 asset 也照样给槽')

    const md = renderMaterialListMarkdown(list)
    assert.match(md, /## 01 @hook · 约 4\.0 s · 120 帧/)
    assert.ok(md.includes(join(dir, 'materials', 'inbox')))
    assert.match(md, /hook\.rgb-alpha\.mp4/)
    assert.match(md, /可用 Pose-Hub 动作 glute-bridge，也可自做/)
    assert.match(md, /拍1 侧面坐姿/)
    for (const word of BANNED) assert.ok(!md.includes(word), `清单不该有禁词 ${word}`)

    const one = renderMaterialListMarkdown(buildMaterialList(project(dir), { rows: ROWS, copyLines: COPY, key: 'cause' }))
    assert.match(one, /交付规格/)
    assert.match(one, /## 02 @cause/)
    assert.ok(!one.includes('@hook ·'))
  } finally {
    cleanTempDir(dir)
  }
})

test('投放识别：按优先级取第一个；状态 inbox', () => {
  const dir = makeTempDir('materials-find')
  try {
    const inbox = join(dir, 'materials', 'inbox')
    mkdirSync(join(inbox, 'hook'), { recursive: true })
    writeFileSync(join(inbox, 'hook.png'), 'x')
    writeFileSync(join(inbox, 'hook', '000.webp'), 'x')
    writeFileSync(join(inbox, 'hook.mp4'), 'x')
    const found = findInboxMaterial(inbox, 'hook')
    assert.equal(found.kind, 'webp-seq')
    assert.deepEqual(found.candidates, ['hook', 'hook.mp4', 'hook.png'])
    writeFileSync(join(inbox, 'hook.rgb-alpha.mp4'), 'x')
    assert.equal(findInboxMaterial(inbox, 'hook').kind, 'rgb-alpha')
    assert.equal(materialStatus(dir, 'hook').status, 'inbox')
    assert.equal(materialStatus(dir, 'cause').status, 'missing')
  } finally {
    cleanTempDir(dir)
  }
})

test('刷新：webp 序列与静图导入 → pose.json + state；再刷 unchanged；改文件 → stale → 再导入', { skip: HAS_FFMPEG ? false : '没有 ffmpeg' }, async () => {
  const dir = makeTempDir('materials-refresh')
  try {
    const inbox = join(dir, 'materials', 'inbox')
    mkdirSync(join(inbox, 'hook'), { recursive: true })
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=red@0.5:s=64x64:d=0.2:r=30', '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-start_number', '0', join(inbox, 'hook', '%03d.webp')])
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=blue:s=160x90', '-frames:v', '1', join(inbox, 'cause.png')])
    // 已有的别的动作，导入不能弄丢
    mkdirSync(join(dir, 'assets'), { recursive: true })
    writeFileSync(join(dir, 'assets', 'pose.json'), JSON.stringify({ actions: { other: { frames: 3 } } }))

    const first = await refreshMaterials(project(dir), { rows: ROWS })
    assert.deepEqual(first.results.map((r) => [r.key, r.result]), [['hook', 'imported'], ['cause', 'imported']], JSON.stringify(first.results))
    const pose = JSON.parse(readFileSync(join(dir, 'assets', 'pose.json'), 'utf8'))
    assert.ok(pose.actions.other, '别的条目要留着')
    assert.equal(pose.actions['shot-hook'].frames, 3)
    assert.equal(pose.actions['shot-cause'].frames, 1)
    assert.equal(pose.actions['shot-cause'].opaque, true)
    assert.deepEqual(pose.actions['shot-cause'].box.map((v) => Math.round(v * 100)), [0, 22, 100, 78])
    assert.ok(existsSync(join(dir, 'assets', 'pose', 'shot-cause', '000.webp')))
    const state = readMaterialState(dir)
    assert.match(state.shots.hook.importedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+08:00$/)
    assert.equal(state.shots.hook.sha256.length, 64)
    assert.equal(materialStatus(dir, 'hook').status, 'ready')

    const second = await refreshMaterials(project(dir), { rows: ROWS })
    assert.deepEqual(second.results.map((r) => r.result), ['unchanged', 'unchanged'])

    ffmpeg(['-f', 'lavfi', '-i', 'color=c=green:s=90x160', '-frames:v', '1', join(inbox, 'cause.png')])
    assert.equal(materialStatus(dir, 'cause').status, 'stale')
    const third = await refreshMaterials(project(dir), { rows: ROWS, key: 'cause' })
    assert.equal(third.results.length, 1)
    assert.equal(third.results[0].result, 'imported')
    assert.match(third.message, /导入 1 镜/)
  } finally {
    cleanTempDir(dir)
  }
})

test('刷新：坏文件报 error，不动已有 pose.json', { skip: HAS_FFMPEG ? false : '没有 ffmpeg' }, async () => {
  const dir = makeTempDir('materials-bad')
  try {
    const inbox = join(dir, 'materials', 'inbox')
    mkdirSync(inbox, { recursive: true })
    writeFileSync(join(inbox, 'hook.mp4'), 'not a video')
    mkdirSync(join(dir, 'assets'), { recursive: true })
    const before = JSON.stringify({ actions: { other: { frames: 3 } } })
    writeFileSync(join(dir, 'assets', 'pose.json'), before)
    const out = await refreshMaterials(project(dir), { rows: ROWS, key: 'hook' })
    assert.equal(out.results[0].result, 'error')
    assert.ok(out.results[0].reason)
    assert.equal(readFileSync(join(dir, 'assets', 'pose.json'), 'utf8'), before)
    assert.equal(readMaterialState(dir).shots.hook, undefined)
    assert.ok(!existsSync(join(dir, 'assets', 'pose', materialSlotId('hook'))))
  } finally {
    cleanTempDir(dir)
  }
})

test('刷新：rgb-alpha 与普通 mp4 各 1 秒小样', { skip: HAS_FFMPEG ? false : '没有 ffmpeg' }, async () => {
  const dir = makeTempDir('materials-video')
  try {
    const inbox = join(dir, 'materials', 'inbox')
    mkdirSync(inbox, { recursive: true })
    // 上半 RGB（testsrc），下半 alpha（中间白方块）
    ffmpeg([
      '-f', 'lavfi', '-i', 'testsrc=s=720x720:d=1:r=30',
      '-f', 'lavfi', '-i', 'color=c=black:s=720x720:d=1:r=30',
      '-filter_complex', '[1:v]drawbox=x=200:y=150:w=320:h=420:color=white:t=fill[m];[0:v][m]vstack[v]',
      '-map', '[v]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', join(inbox, 'hook.rgb-alpha.mp4'),
    ])
    ffmpeg(['-f', 'lavfi', '-i', 'testsrc=s=360x640:d=1:r=30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', join(inbox, 'cause.mp4')])
    const out = await refreshMaterials(project(dir), { rows: ROWS })
    assert.deepEqual(out.results.map((r) => r.result), ['imported', 'imported'], JSON.stringify(out.results))
    const pose = JSON.parse(readFileSync(join(dir, 'assets', 'pose.json'), 'utf8'))
    assert.equal(pose.actions['shot-hook'].frames, 15)
    assert.equal(pose.actions['shot-hook'].step, 2)
    assert.ok(pose.actions['shot-hook'].box[0] > 0.2, JSON.stringify(pose.actions['shot-hook'].box))
    assert.equal(pose.actions['shot-cause'].frames, 15)
    assert.equal(readdirSync(join(dir, 'assets', 'pose', 'shot-cause')).length, 15)
  } finally {
    cleanTempDir(dir)
  }
})
