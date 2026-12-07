/**
 * 文案自检的单测。
 * 重点：计字规则必须与 TEMPLATE/tools/check_copy.py 逐条一致（python 是权威口径）。
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { checkCopy, countChars, detectDemoActions, loadMarkdownLines, renderCopyReport } from '../src/stages/copy-check.js'

/** 测试临时目录：Windows 落 E 盘，其他平台落系统临时目录（绝不当相对路径用）。 */
const SCRATCH =
  process.env.VWB_TEST_ROOT ??
  (process.platform === 'win32'
    ? 'E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/_scratch/core-tests'
    : join(tmpdir(), 'vwb-core-tests'))
const FIXTURES = join(import.meta.dirname, 'fixtures')
const EP05 = JSON.parse(readFileSync(join(FIXTURES, 'ep05-lines.json'), 'utf8'))

test('计字：汉字按字、英文单词与数字串各算 1、标点与切点符号不计', () => {
  assert.equal(countChars('手腕'), 2)
  assert.equal(countChars('Air Flare'), 2)
  assert.equal(countChars('0.69'), 1)
  assert.equal(countChars('倒立、|定格、|Flare，'), 5) // 倒立 定格 Flare = 2+2+1
  assert.equal(countChars('凳子、^桌子'), 4)
  assert.equal(countChars('，。！？——'), 0)
  assert.equal(countChars("don't"), 1)
})

test('EP.05 示例文案自检通过，且字数/示范动作/估算时长符合手册口径', () => {
  const result = checkCopy(EP05)
  assert.equal(result.ok, true)
  // 309 字 / 61.8s 口播 + 12 句停顿 4.2s + Tag 3s + 示范动作 3 个 × 2.5s = 76.5s
  assert.equal(result.totals.chars, 309)
  assert.equal(result.totals.spokenLines, 12)
  assert.equal(result.totals.demoActions, 3, 'EP.05 应自动识别出 ex1/ex2/ex3 三个示范动作')
  assert.equal(result.totals.demoSeconds, 7.5)
  assert.ok(
    Math.abs(result.totals.estimatedSeconds - 76.5) < 0.5,
    `估算 ${result.totals.estimatedSeconds} 应约等于 76.5`,
  )
})

test('示范动作自动识别 exN / demo*，也支持手工覆盖', () => {
  const lines = [
    { key: 'hook', text: '开场' },
    { key: 'ex1', text: '第一个动作' },
    { key: 'ex2', text: '第二个动作' },
    { key: 'demo-a', text: '示范' },
    { key: 'outro', text: '收尾' },
  ]
  assert.equal(detectDemoActions(lines), 3)
  const auto = checkCopy(lines)
  assert.equal(auto.totals.demoActions, 3)
  assert.equal(auto.totals.demoSeconds, 7.5)
  const manual = checkCopy(lines, { demoActions: 0 })
  assert.equal(manual.totals.demoActions, 0)
  assert.ok(manual.totals.estimatedSeconds < auto.totals.estimatedSeconds)
})

test('出现硬禁词即 FAIL，并指出是哪个词', () => {
  const result = checkCopy([{ key: 'a', text: '这个动作可以治疗手腕疼。', silent: null }])
  assert.equal(result.ok, false)
  assert.match(result.rows[0].problems.join(), /禁词「治疗」/)
})

test('超字数 FAIL，并给出超出多少', () => {
  const long = '好'.repeat(420)
  const result = checkCopy([{ key: 'big', text: long, silent: null }])
  assert.equal(result.ok, false)
  assert.equal(result.totals.overChars, 10)
})

test('估算超时 FAIL', () => {
  const result = checkCopy([{ key: 'slow', text: '好'.repeat(300) }], { cps: 3 })
  assert.equal(result.ok, false)
  assert.ok(result.totals.overSeconds > 0)
})

test('静音场景不计字数，但计入总时长', () => {
  const result = checkCopy([
    { key: 'x', text: '一句正常的话', silent: null },
    { key: 'tag', text: '', silent: 2.6 },
  ])
  assert.equal(result.totals.chars, 6)
  assert.ok(result.totals.estimatedSeconds > 2.6)
})

test('软警告不导致 FAIL，但要出现在问题列', () => {
  const result = checkCopy([{ key: 'w', text: '手腕慢慢往左倒下去。' }])
  assert.equal(result.ok, true)
  assert.match(result.rows[0].problems.join(), /往左/)
})

test('单句超过 45 字给拆句提示', () => {
  const result = checkCopy([{ key: 'l', text: '好'.repeat(46) }])
  assert.match(result.rows[0].problems.join(), /偏长/)
})

test('Markdown 稿的 loader 能按「1. 口播句」取行', () => {
  const md = ['# 标题', '', '1. 第一句口播。', '2、第二句口播。', '随便一行'].join('\n')
  const lines = loadMarkdownLines(writeTemp('a.md', md))
  assert.equal(lines.length, 2)
  assert.equal(lines[0].key, 'L1')
  assert.equal(lines[1].text, '第二句口播。')
})

test('渲染成文本时带 PASS/FAIL 结尾', () => {
  const okText = renderCopyReport(checkCopy(EP05))
  assert.match(okText, /PASS$/)
  const failText = renderCopyReport(checkCopy([{ key: 'a', text: '治疗' }]))
  assert.match(failText, /FAIL$/)
})

function writeTemp(name, content) {
  const dir = mkdtempSync(join(SCRATCH, 'md-'))
  const file = join(dir, name)
  writeFileSync(file, content, 'utf8')
  return file
}
