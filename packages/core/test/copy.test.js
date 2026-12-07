/** 文案读写 / 实时分析 / 版本对比。 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  analyzeCopy,
  diffCopyVersions,
  listCopyVersions,
  modelTextToLines,
  normalizeLines,
  readCopy,
  saveCopy,
} from '../src/copy.js'
import { Project } from '../src/project.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const EP05 = JSON.parse(
  readFileSync(join(import.meta.dirname, 'fixtures', 'ep05-lines.json'), 'utf8'),
)

test('normalizeLines：接受对象数组与纯字符串，补 key、修 silent', () => {
  const lines = normalizeLines([
    { key: 'hook', text: '开场' },
    '第二句',
    { text: '第三句', silent: 2.6 },
    { key: '', text: '第四句', silent: 0 },
  ])
  assert.equal(lines.length, 4)
  assert.equal(lines[0].key, 'hook')
  assert.equal(lines[1].key, 'L2')
  assert.equal(lines[2].silent, 2.6)
  assert.equal(lines[3].key, 'L4')
  assert.equal(lines[3].silent, null, 'silent=0 视为没有')
  assert.throws(() => normalizeLines('不是数组'), /必须是数组/)
})

test('analyzeCopy：EP.05 指标与问题分级', () => {
  const { metrics, problems } = analyzeCopy(EP05)
  assert.equal(metrics.chars, 309)
  assert.equal(metrics.lines, 12)
  assert.equal(metrics.silentLines, 1)
  assert.equal(metrics.demoActions, 3)
  assert.equal(metrics.demoSec, 2.5)
  assert.ok(metrics.ok)
  // EP.05 里有「往左/往右」这类软警告 + 长句提示，但没有禁词
  assert.ok(problems.length >= 2)
  assert.ok(problems.every((problem) => problem.level === 'warn'))
})

test('analyzeCopy：禁词是 error 级，能被单独挑出来', () => {
  const { metrics, problems } = analyzeCopy([{ key: 'x', text: '这个动作能治疗手腕疼。', silent: null }])
  const banned = problems.filter((problem) => problem.code === 'banned')
  assert.equal(banned.length, 1)
  assert.equal(banned[0].level, 'error')
  assert.match(banned[0].message, /禁词/)
  assert.equal(metrics.ok, false)
})

test('saveCopy：两次保存得到 v001/v002，当前指针指向最新，旧版不动', async () => {
  const root = makeTempDir('copy-save')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const first = await saveCopy(project, EP05, { note: '第一版' })
    assert.equal(first.version, 'v001')

    const second = await saveCopy(project, [...EP05.slice(0, 2)], { note: '精简版' })
    assert.equal(second.version, 'v002')
    assert.equal(project.stage('copy').version, 'v002')
    assert.equal(project.stage('copy').state, 'needs_review')

    const current = readCopy(project)
    assert.equal(current.version, 'v002')
    assert.equal(current.lines.length, 2)

    const versions = listCopyVersions(project)
    assert.deepEqual(versions.map((item) => item.id), ['v002', 'v001'])
    assert.equal(versions[0].current, true)
    assert.equal(versions[0].note, '精简版')
    assert.equal(versions[1].chars, 309, '旧版摘要仍能算出来')
  } finally {
    cleanTempDir(root)
  }
})

test('readCopy：没有版本时返回空文档而不是报错', () => {
  const root = makeTempDir('copy-empty')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const doc = readCopy(project)
    assert.equal(doc.version, null)
    assert.deepEqual(doc.lines, [])
    assert.equal(doc.metrics.chars, 0)
  } finally {
    cleanTempDir(root)
  }
})

test('diffCopyVersions：改/增/删/同 四种变化都能标出来', async () => {
  const root = makeTempDir('copy-diff')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveCopy(project, [
      { key: 'a', text: '第一句', silent: null },
      { key: 'b', text: '第二句', silent: null },
      { key: 'c', text: '第三句', silent: null },
    ])
    await saveCopy(project, [
      { key: 'a', text: '第一句', silent: null },
      { key: 'b', text: '第二句改了', silent: null },
      { key: 'd', text: '新加一句', silent: null },
    ])

    const diff = diffCopyVersions(project, 'v001', 'v002')
    assert.equal(diff.summary.same, 1)
    assert.equal(diff.summary.changed, 1)
    assert.equal(diff.summary.added, 1)
    assert.equal(diff.summary.removed, 1)

    const changed = diff.rows.find((row) => row.key === 'b')
    assert.equal(changed.change, 'changed')
    assert.equal(changed.from, '第二句')
    assert.equal(changed.to, '第二句改了')
    const removed = diff.rows.find((row) => row.key === 'c')
    assert.equal(removed.change, 'removed')
    assert.equal(removed.to, null)
  } finally {
    cleanTempDir(root)
  }
})

test('modelTextToLines：模型输出的编号行 → 文案行，尽量沿用旧 key', () => {
  const text = ['# EP.06 口播 v4', '', '1. 第一句', '2. 第二句', '字数：20', '估算：4 秒'].join('\n')
  const lines = modelTextToLines(text, [{ key: 'hook' }, { key: 'load' }])
  assert.deepEqual(lines, [
    { key: 'hook', text: '第一句', silent: null },
    { key: 'load', text: '第二句', silent: null },
  ])
  const fresh = modelTextToLines('1. 只有一句')
  assert.equal(fresh[0].key, 'L1')
})
