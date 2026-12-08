/** W8：素材单 / 画面合成准备 / 关键帧自查（纯函数部分）。 */
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import { saveCopy } from '../src/copy.js'
import { saveStoryboard } from '../src/storyboard.js'
import { buildAssetSpec, renderAssetSpecMarkdown } from '../src/asset-spec.js'
import { buildTimelineAsset } from '../src/compose.js'
import { defaultSampleTimes } from '../src/contact-sheet.js'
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
    assert.equal(asset.subs.length, 3, 'hook 三句字幕（| 与 ^ 都当分隔符），tag 静音没字幕')
    assert.ok(asset.subs.every((row) => !row[0].includes('^')), '字幕里不能有 ^')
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

test('defaultSampleTimes：场景够多时取场景中点，场景少时按总时长均分', () => {
  const scenes = Array.from({ length: 8 }, (_, i) => ({ start: i * 10, end: i * 10 + 10 }))
  const times = defaultSampleTimes({ totalSeconds: 80, scenes }, 6)
  assert.equal(times.length, 6)
  assert.ok(times.every((value) => value > 0 && value < 80))
  assert.deepEqual(
    times,
    [...times].sort((a, b) => a - b),
    '时间点必须递增（渲染器按它抽帧）',
  )

  const few = defaultSampleTimes({ totalSeconds: 10, scenes: [{ start: 0, end: 10 }] }, 6)
  assert.deepEqual(few, [0.83, 2.5, 4.17, 5.83, 7.5, 9.17])

  assert.deepEqual(defaultSampleTimes({ totalSeconds: 0, scenes: [] }, 6), [])
})
