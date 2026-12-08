/** W8：素材单 / 画面合成准备 / 关键帧自查（纯函数部分）。 */
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { writeFileSync as fsWrite } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import { saveCopy } from '../src/copy.js'
import { saveStoryboard } from '../src/storyboard.js'
import { buildAssetSpec, renderAssetSpecMarkdown, recordSampleReview, saveAssetSpec } from '../src/asset-spec.js'
import { buildTimelineAsset, markTimings } from '../src/compose.js'
import { defaultSampleTimes } from '../src/contact-sheet.js'
import { assertRenderPrerequisites } from '../src/render.js'
import { createVersion } from '../src/versions.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

test('buildAssetSpec：逐行抽素材，缺的标 missing，现成素材不算缺', async () => {
  const root = makeTempDir('asset-spec')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveStoryboard(project, [
      { scene: 'hook', copy: '手腕一撑地', picture: '特写', asset: 'hook-wrist', seconds: 2.5 },
      { scene: 'load', copy: '扛全身重量', picture: '倒立', asset: 'load-handstand', seconds: 3 },
      { scene: 'tag', copy: '片尾', picture: '卡片', asset: '现成素材', seconds: 2 },
      { scene: 'gap', copy: '没人练', picture: '', asset: '', seconds: 1.5 },
    ])
    mkdirSync(join(project.dir, 'assets'), { recursive: true })
    writeFileSync(join(project.dir, 'assets', 'hook-wrist.mp4'), 'x')

    const spec = buildAssetSpec(project)
    assert.equal(spec.counts.total, 4)
    assert.equal(spec.counts.missing, 1, '只有 load-handstand 缺')
    assert.deepEqual(spec.missing, ['load-handstand'])
    assert.equal(spec.entries[0].status, 'ready')
    assert.equal(spec.entries[0].foundFile, 'assets/hook-wrist.mp4')
    assert.equal(spec.entries[2].status, 'ready')
    assert.match(spec.entries[2].note, /现成素材/)
    assert.equal(spec.entries[3].status, 'ready', '空素材 = 不需要 3D 动作')

    const md = renderAssetSpecMarkdown(spec)
    assert.match(md, /合计 \*\*4\*\* 条/)
    assert.match(md, /缺的素材/)
    assert.match(md, /`load-handstand`/)
    assert.match(md, /样帧出来先给开哥看/)
  } finally {
    cleanTempDir(root)
  }
})

test('buildAssetSpec：分镜没保存时给空单，不报错', () => {
  const root = makeTempDir('asset-spec-empty')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const spec = buildAssetSpec(project)
    assert.equal(spec.counts.total, 0)
    assert.equal(spec.counts.missing, 0)
    assert.equal(spec.storyboardVersion, null)
  } finally {
    cleanTempDir(root)
  }
})

test('buildTimelineAsset：场景/节拍/字幕齐活，^ 不进字幕', async () => {
  const root = makeTempDir('compose-assets')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveCopy(project, [
      { key: 'hook', text: '手腕一撑地|就^咔咔响？', silent: null },
      { key: 'tag', text: '', silent: 2 },
    ])
    const timeline = {
      totalSeconds: 10,
      scenes: [
        { key: 'hook', start: 0, end: 8, text: '手腕一撑地就咔咔响？' },
        { key: 'tag', start: 8, end: 10, text: '', silent: true },
      ],
    }
    const copyLines = new Map([['hook', '手腕一撑地|就^咔咔响？'], ['tag', '']])
    const asset = buildTimelineAsset(timeline, copyLines, { hook: [1, 2, 3], tag: [1, 2] })

    assert.equal(asset.duration, 10)
    assert.deepEqual(asset.scenes.hook, [0, 8])
    assert.deepEqual(asset.scenes.tag, [8, 10])
    assert.equal(asset.beats.hook.length, 3, '沿用模板期望的 beat 数量')
    assert.equal(asset.beats.tag.length, 2)
    assert.equal(asset.subs.length, 2, '只有 | 切字幕（^ 是画面节拍），tag 静音没字幕')
    assert.ok(asset.subs.every((row) => !row[0].includes('^')), '字幕里不能有 ^')
    assert.ok(asset.subs.every((row) => !row[0].includes('|')), '字幕里不能有 |')
    assert.ok(asset.subs.every((row) => row[1] >= 0 && row[2] <= 10))
  } finally {
    cleanTempDir(root)
  }
})

test('buildTimelineAsset：模板没给 beat 形状时兜底 6 拍', () => {
  const asset = buildTimelineAsset(
    { totalSeconds: 6, scenes: [{ key: 'a', start: 0, end: 6, text: '一句话' }] },
    new Map(),
    {},
  )
  assert.equal(asset.beats.a.length, 6)
  assert.equal(asset.subs.length, 1)
})

test('defaultSampleTimes：按「开始+0.5 / 叠加线显现后 / 切镜前」抽，不取中点，片尾 tag 单抽一个', () => {
  const scenes = [
    { key: 'hook', start: 0, end: 5 },
    { key: 'load', start: 5, end: 12 },
    { key: 'ex1', start: 12, end: 20 },
    { key: 'tag', start: 20, end: 22, silent: true },
  ]
  const times = defaultSampleTimes({ totalSeconds: 22, scenes }, 6)
  assert.equal(times.length, 6)
  assert.ok(times.every((value) => value > 0 && value < 22))
  assert.deepEqual(times, [...times].sort((a, b) => a - b), '时间点必须递增')
  // 第一个点应是第一个场景的 start+0.5，不是中点 2.5
  assert.equal(times[0], 0.5)
  // 最后一个是片尾 tag 的 start+0.3
  assert.equal(times[times.length - 1], 20.3)
  // 都不应该是场景中点
  assert.ok(!times.includes(2.5) && !times.includes(8.5), '不能取中点')

  assert.deepEqual(defaultSampleTimes({ totalSeconds: 0, scenes: [] }, 6), [])
  const few = defaultSampleTimes({ totalSeconds: 10, scenes: [{ key: 'hook', start: 0, end: 10 }] }, 6)
  assert.ok(few.length >= 3, '单场景至少给 3 个点（开始+0.5 / 显现后 / 切镜前）')
  assert.ok(few[0] > 0 && few[0] < 1, '第一个点在场景开头附近')
})

test('素材单 approve 前必须有「样帧被看过」的记录', async () => {
  const root = makeTempDir('asset-spec-review')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveStoryboard(project, [{ scene: 'hook', copy: 'a', picture: 'b', asset: 'hook-wrist', seconds: 2 }])
    const { version } = await saveAssetSpec(project)
    assert.equal(project.stage('asset-spec').state, 'needs_review')

    // 没看样帧就 approve → 拦
    assert.throws(() => project.approve('asset-spec'), /样帧/)

    // 记录「看过」→ 可以 approve
    const review = recordSampleReview(project, { by: '开哥', note: '样帧没问题' })
    assert.equal(review.version, version)
    assert.equal(review.by, '开哥')
    project.approve('asset-spec', { note: '可以' })
    assert.equal(project.stage('asset-spec').state, 'done')
    assert.ok(project.data.history.some((entry) => entry.action === 'review-samples'))
  } finally {
    cleanTempDir(root)
  }
})

test('recordSampleReview：没写谁看的就拒绝记录', async () => {
  const root = makeTempDir('asset-spec-review-by')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveStoryboard(project, [{ scene: 'hook', copy: 'a', picture: 'b', asset: 'x', seconds: 2 }])
    await saveAssetSpec(project)
    assert.throws(() => recordSampleReview(project, { by: '  ' }), /谁看的/)
  } finally {
    cleanTempDir(root)
  }
})

test('整片渲染前必须有 contact-sheet；--force 放行并记 history', async () => {
  const root = makeTempDir('render-guard')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    // 没有 contact-sheet 版本 → 拦
    assert.throws(() => assertRenderPrerequisites(project), /关键帧自查/)

    // --force 放行，并在 history 留痕
    const forced = assertRenderPrerequisites(project, { force: true })
    assert.equal(forced.forced, true)
    assert.ok(project.data.history.some((entry) => /跳过关键帧自查/.test(entry.note ?? '')))

    // 有版本后正常放行
    await createVersion(project, 'contact-sheet', (dir) => {
      const { writeFileSync: write } = require_fs()
      write(`${dir}/contact-sheet.json`, '{}')
    })
    const ok = assertRenderPrerequisites(project)
    assert.equal(ok.forced, false)
    assert.ok(ok.version)
  } finally {
    cleanTempDir(root)
  }
})

/** 同步拿 fs.writeFileSync（测试里只需写个占位文件）。 */
function require_fs() {
  return { writeFileSync: fsWrite }
}

test('markTimings：按词边界给 | 与 ^ 定时间（^ 只进 beats，不切字幕）', () => {
  // "手腕|就^响"：spoken = 手腕就响（4 个字）
  const words = [
    { text: '手', t0: 0, t1: 0.5 },
    { text: '腕', t0: 0.5, t1: 1.0 },
    { text: '就', t0: 1.0, t1: 1.4 },
    { text: '响', t0: 1.4, t1: 2.0 },
  ]
  const timed = markTimings('手腕|就^响', { words, precision: 'word' }, 3, 2)
  assert.equal(timed.precision, 'word')
  // 字幕只按 | 切 → 两段
  assert.equal(timed.chunks.length, 2)
  assert.equal(timed.chunks[0].text, '手腕')
  assert.equal(timed.chunks[1].text, '就响')
  // 绝对时间 = speechStart + 词时间
  assert.equal(timed.chunks[0].start, 3)
  assert.equal(timed.chunks[0].end, 4)
  assert.equal(timed.chunks[1].start, 4)
  assert.equal(timed.chunks[1].end, 5)
  // 两个节拍：| 在 spoken 下标 2（1.0s）、^ 在 下标 3（1.4s）
  assert.deepEqual(timed.marks.map((mark) => [mark.type, mark.at]), [['|', 4], ['^', 4.4]])
})

test('buildTimelineAsset：有词边界时 beats 用真实节拍时间，不再均分', () => {
  const timeline = {
    totalSeconds: 10,
    scenes: [{ key: 'hook', start: 0, end: 10, speechStart: 0.4 }],
  }
  const copyLines = new Map([['hook', '手腕|就^响']])
  const words = [
    { text: '手', t0: 0, t1: 0.5 },
    { text: '腕', t0: 0.5, t1: 1.0 },
    { text: '就', t0: 1.0, t1: 1.4 },
    { text: '响', t0: 1.4, t1: 2.0 },
  ]
  const asset = buildTimelineAsset(timeline, copyLines, {}, new Map([['hook', { words, precision: 'word' }]]))
  assert.equal(asset.precision.hook, 'word')
  assert.deepEqual(
    asset.beats.hook.map((value) => Math.round(value * 100) / 100),
    [0.4, 1.4, 1.8],
    'beats = 首块起点 + | 与 ^ 的词边界时间（0.4 / 0.4 + 1.0 / 0.4 + 1.4）',
  )
  assert.equal(asset.subs.length, 2)
  assert.deepEqual(
    asset.subs.map((row) => Math.round(row[1] * 100) / 100),
    [0.4, 1.4],
    '字幕起点也按词边界',
  )
})

