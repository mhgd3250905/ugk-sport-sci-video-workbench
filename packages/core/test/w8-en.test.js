/** W8：英文版自动闸门（纯函数）+ en-swaps 套用。 */
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { EN_TITLE_MAX_WIDTH, applySwaps, checkEnLines, countMarks, estimateWidth } from '../src/en.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const ZH = [
  { key: 'hook', text: '手腕一撑地|就^咔咔响？' },
  { key: 'load', text: '它要扛住全身重量。' },
]

test('countMarks：分别数 | 与 ^', () => {
  assert.deepEqual(countMarks('a|b^c|d'), { bars: 2, carets: 1 })
  assert.deepEqual(countMarks('没有标记'), { bars: 0, carets: 0 })
})

test('estimateWidth：CJK 按 64px、ASCII 按 0.55 字宽', () => {
  assert.equal(estimateWidth('手腕', 64), 128)
  assert.ok(estimateWidth('wrist', 64) < estimateWidth('手腕腕', 64))
})

test('checkEnLines：全对时通过', () => {
  const en = [
    { key: 'hook', text: 'Wrist plant|then^click?' },
    { key: 'load', text: 'It carries your weight.' },
  ]
  const check = checkEnLines(ZH, en)
  assert.equal(check.ok, true, JSON.stringify(check.problems))
})

test('checkEnLines：| 或 ^ 数量不一致要拦', () => {
  const en = [
    { key: 'hook', text: 'Wrist plant then click?' }, // 少了 | 和 ^
    { key: 'load', text: 'It carries your weight.' },
  ]
  const check = checkEnLines(ZH, en)
  assert.equal(check.ok, false)
  const reasons = check.problems.map((item) => item.reason)
  assert.ok(reasons.includes('bar-mismatch'))
  assert.ok(reasons.includes('caret-mismatch'))
})

test('checkEnLines：中文残留、超宽、缺句、多 key 都要报', () => {
  const en = [
    { key: 'hook', text: 'Wrist plant|then^click 咔？' },
    { key: 'ghost', text: 'extra line' },
  ]
  const check = checkEnLines(ZH, en)
  const reasons = check.problems.map((item) => item.reason)
  assert.ok(reasons.includes('cjk-residue'))
  assert.ok(reasons.includes('missing'), 'load 缺句')
  assert.ok(reasons.includes('unknown-key'), 'ghost 是多出来的')

  const wide = checkEnLines(
    [{ key: 'a', text: '一句话' }],
    [{ key: 'a', text: 'x'.repeat(Math.ceil(EN_TITLE_MAX_WIDTH / 35) + 4) }],
  )
  assert.ok(wide.problems.some((item) => item.reason === 'too-wide'))
})

test('applySwaps：从中文 src 拷出来的工作区里替换画面字，返回替换条数', () => {
  const root = makeTempDir('en-swaps')
  try {
    const workspace = join(root, 'ws')
    mkdirSync(workspace, { recursive: true })
    writeFileSync(join(workspace, 'index.html'), '<h1>世界最伟大拉伸</h1><p>手腕</p>', 'utf8')
    writeFileSync(join(workspace, 'episode.json'), JSON.stringify({ title: '世界最伟大拉伸' }), 'utf8')

    const count = applySwaps(workspace, {
      世界最伟大拉伸: "World's Greatest Stretch",
      手腕: 'wrist',
      不存在的串: 'x',
    })
    assert.equal(count, 3, '两条在 html、一条在 json')
    assert.match(readFileSync(join(workspace, 'index.html'), 'utf8'), /World's Greatest Stretch/)
    assert.doesNotMatch(readFileSync(join(workspace, 'index.html'), 'utf8'), /世界最伟大拉伸/)
    assert.match(readFileSync(join(workspace, 'episode.json'), 'utf8'), /World's Greatest Stretch/)
  } finally {
    cleanTempDir(root)
  }
})

test('applySwaps：没有 swaps 时什么都不改', () => {
  const root = makeTempDir('en-swaps-empty')
  try {
    const workspace = join(root, 'ws')
    mkdirSync(workspace, { recursive: true })
    writeFileSync(join(workspace, 'index.html'), '中文', 'utf8')
    assert.equal(applySwaps(workspace, {}), 0)
    assert.equal(readFileSync(join(workspace, 'index.html'), 'utf8'), '中文')
  } finally {
    cleanTempDir(root)
  }
})
