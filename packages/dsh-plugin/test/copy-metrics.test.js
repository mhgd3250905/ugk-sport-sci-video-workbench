/**
 * P2-A 口播稿页纯函数单测：估时、分段、估时条颜色。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  spokenChars,
  estimateLineSeconds,
  estimateTotalSeconds,
  segmentLines,
  estimateTone,
} from '../client-src/lib/copy-metrics.js'

test('spokenChars：去掉 | ^ 与空白', () => {
  assert.equal(spokenChars('兄弟们，|俯卧撑^稍微改一下。'), 11)
  assert.equal(spokenChars(''), 0)
})

test('estimateLineSeconds：汉字/5 + 0.35；静音用 silent', () => {
  assert.equal(estimateLineSeconds({ text: '兄弟们，|俯卧撑稍微改一下。' }), Math.round((11 / 5 + 0.35) * 10) / 10)
  assert.equal(estimateLineSeconds({ text: '一二三四五' }), 1.4)
  assert.equal(estimateLineSeconds({ text: '', silent: 2.6 }), 2.6)
  assert.equal(estimateLineSeconds({ text: '' }), 0)
})

test('estimateTotalSeconds：逐句累加并保留一位小数', () => {
  const total = estimateTotalSeconds([
    { text: '一二三四五', silent: null },
    { text: '', silent: 2.6 },
  ])
  assert.equal(total, 4)
})

test('segmentLines：每段最多 4 句，段名/段估时正确', () => {
  const lines = Array.from({ length: 6 }, (_, index) => ({ id: `l${index}`, text: '一二三四五' }))
  const segs = segmentLines(lines, 4)
  assert.equal(segs.length, 2)
  assert.equal(segs[0].name, '第1段')
  assert.equal(segs[0].items.length, 4)
  assert.equal(segs[1].items.length, 2)
  assert.equal(segs[0].seconds, 5.6)
})

test('estimateTone：90s 内绿、超过红', () => {
  assert.equal(estimateTone(90), 'ok')
  assert.equal(estimateTone(90.1), 'over')
})
