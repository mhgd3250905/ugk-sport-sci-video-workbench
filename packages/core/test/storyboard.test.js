/** 分镜表：解析 TEMPLATE 格式、缺素材检测、版本化读写。 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import {
  analyzeStoryboard,
  listStoryboardVersions,
  normalizeRows,
  parseStoryboardMarkdown,
  readStoryboard,
  renderStoryboardMarkdown,
  saveStoryboard,
} from '../src/storyboard.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const TEMPLATE_STORYBOARD = readFileSync(
  join(import.meta.dirname, '..', '..', '..', 'TEMPLATE', 'src', 'storyboard.md'),
  'utf8',
)

test('能解析 TEMPLATE 的分镜表（# | 时间 | 口播 | 画面 | 槽位/素材 | 状态）', () => {
  const rows = parseStoryboardMarkdown(TEMPLATE_STORYBOARD)
  assert.ok(rows.length >= 12, `应解析出 12+ 行，实际 ${rows.length}`)
  const hook = rows[0]
  assert.equal(hook.scene, 'hook', '「1 hook」要拆出场景名')
  assert.equal(hook.seconds, 5.12, '时间区间 0.00–5.12 要算成 5.12 秒')
  assert.match(hook.copy, /倒立/)
  assert.match(hook.picture, /循环播放/)
  assert.ok(hook.asset.length > 0)
  assert.ok(rows.every((row) => Number.isFinite(row.seconds) && row.seconds >= 0))
})

test('能解析工作台自己的表（场景 | 口播 | 画面 | 素材 | 时长）', () => {
  const md = [
    '| # | 场景 | 口播 | 画面 | 素材 | 时长（秒） |',
    '|---|---|---|---|---|---|',
    '| 1 | hook | 开场一句 | 倒立循环 | af-q34 | 5 |',
    '| 2 | load | 第二句 | 前臂特写 |  | 3.5 |',
  ].join('\n')
  const rows = parseStoryboardMarkdown(md)
  assert.equal(rows.length, 2)
  assert.equal(rows[0].scene, 'hook')
  assert.equal(rows[0].seconds, 5)
  assert.equal(rows[1].asset, '')
})

test('analyzeStoryboard：缺素材按行号报出来，总时长累加', () => {
  const result = analyzeStoryboard([
    { scene: 'a', copy: '一', picture: 'p', asset: 'af-q34', seconds: 5 },
    { scene: 'b', copy: '二', picture: 'p', asset: '', seconds: 3.5 },
    { scene: 'c', copy: '三', picture: 'p', asset: '   ', seconds: 1.5 },
  ])
  assert.equal(result.totalSeconds, 10)
  assert.equal(result.missingCount, 2)
  assert.deepEqual(result.missingAssets, ['第 2 行（b）', '第 3 行（c）'])
})

test('normalizeRows：补 index、数字收敛、去空白', () => {
  const rows = normalizeRows([
    { scene: '  hook  ', copy: ' 台词 ', picture: ' 画面 ', asset: '  ', seconds: '4.567' },
    { scene: 'x', seconds: -1 },
    { scene: 'y', seconds: 'abc' },
  ])
  assert.equal(rows[0].scene, 'hook')
  assert.equal(rows[0].asset, '')
  assert.equal(rows[0].seconds, 4.57)
  assert.equal(rows[1].seconds, 0, '负数当 0')
  assert.equal(rows[2].seconds, 0, '非数字当 0')
  assert.deepEqual(rows.map((row) => row.index), [1, 2, 3])
})

test('saveStoryboard：写 json + md，读回来一致；旧版保留', async () => {
  const root = makeTempDir('sb-save')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const rows = parseStoryboardMarkdown(TEMPLATE_STORYBOARD)
    const first = await saveStoryboard(project, rows, { note: '从模板导入' })
    assert.equal(first.version, 'v001')
    assert.equal(project.stage('storyboard').version, 'v001')
    // 分镜定稿是确认点（Hark 2026-12-09）：保存只进待开哥确认，定稿只认人点
    assert.equal(project.stage('storyboard').state, 'needs_review')

    const doc = readStoryboard(project)
    assert.equal(doc.rows.length, rows.length)
    assert.equal(doc.totalSeconds, first.totalSeconds)

    const second = await saveStoryboard(project, rows.slice(0, 3), { note: '精简' })
    assert.equal(second.version, 'v002')
    assert.equal(readStoryboard(project).rows.length, 3)

    const versions = listStoryboardVersions(project)
    assert.deepEqual(versions.map((item) => item.id), ['v002', 'v001'])
    assert.equal(versions[0].rows, 3)
    assert.equal(versions[1].rows, rows.length)
  } finally {
    cleanTempDir(root)
  }
})

test('render → parse 往返稳定（我们自己的表头）', () => {
  const rows = [
    { index: 1, scene: 'hook', copy: '开场', picture: '倒立', asset: 'af-q34', seconds: 5 },
    { index: 2, scene: 'load', copy: '第二句', picture: '特写', asset: '', seconds: 3 },
  ]
  const markdown = renderStoryboardMarkdown(rows, { title: 'EP.05 测试' })
  const parsed = parseStoryboardMarkdown(markdown)
  assert.equal(parsed.length, 2)
  assert.equal(parsed[0].scene, 'hook')
  assert.equal(parsed[1].asset, '')
  assert.equal(parsed[1].seconds, 3)
})

test('readStoryboard：没有版本时给空文档', () => {
  const root = makeTempDir('sb-empty')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const doc = readStoryboard(project)
    assert.equal(doc.version, null)
    assert.deepEqual(doc.rows, [])
    assert.equal(doc.totalSeconds, 0)
  } finally {
    cleanTempDir(root)
  }
})
