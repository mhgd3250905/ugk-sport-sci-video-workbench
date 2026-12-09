/**
 * P4-F 布局测试：阶段页视口自适应（画布自滚、对话坞常驻底部、输入框不被挤走）。
 * 直接校验样式契约，防止再写回 56vh / max-height:none / 200px 留白那套。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../client-src/styles.css', import.meta.url), 'utf8')
const blockOf = (selector) => {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) return ''
  const end = css.indexOf('}', start)
  return css.slice(start, end)
}

test('阶段页：视口高度 + 画布 flex 自滚（不再 56vh 上限）', () => {
  const page = blockOf('.vwb-v2-page')
  assert.match(page, /display: flex/)
  assert.match(page, /overflow: hidden/)
  const body = blockOf('.vwb-v2-body')
  assert.match(body, /flex: 1 1 auto/)
  assert.match(body, /min-height: 0/)
  const canvas = blockOf('.vwb-v2-canvas')
  assert.match(canvas, /flex: 1 1 auto/)
  assert.match(canvas, /overflow: auto/)
  assert.doesNotMatch(canvas, /56vh/)
})

test('对话坞常驻底部：总高 ≤ 40vh，日志自己滚，输入框块不被压缩', () => {
  const dock = blockOf('.vwb-dock')
  assert.match(dock, /flex: 0 0 auto/)
  assert.match(dock, /max-height: 40vh/)
  assert.match(dock, /overflow: hidden/)
  const log = blockOf('.vwb-dock-log')
  assert.match(log, /flex: 1 1 auto/)
  assert.match(log, /overflow: auto/)
  assert.match(css, /\.vwb-dock > \* \{ flex: 0 0 auto; \}/)
})

test('⑥ 成片确认不再用 200px 底部留白', () => {
  const final2 = blockOf('.vwb-final2')
  assert.doesNotMatch(final2, /200px/)
  assert.doesNotMatch(css, /padding-bottom: 200px/)
})

test('fit 只归零 page 祖先滚动，不清画布/日志的滚动位置', () => {
  const source = readFileSync(new URL('../client-src/pages/StagePage.jsx', import.meta.url), 'utf8')
  assert.match(source, /page\.parentElement/)
  assert.match(source, /node\.scrollTop = 0|node\.scrollTop > 0/)
  assert.doesNotMatch(source, /document\.querySelectorAll\('\*'\)/)
})