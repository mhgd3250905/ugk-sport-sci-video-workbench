/**
 * 错误包装单测（Hark 2026-12-09）：英文异常也要附在中文前缀后面，别吞成通用提示。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { describeFailure } from '../host/routes.js'

test('中文错误：原样返回，code 透出', () => {
  const result = describeFailure(Object.assign(new Error('项目不存在：demo'), { code: 'not-found' }))
  assert.equal(result.message, '项目不存在：demo')
  assert.equal(result.code, 'not-found')
  assert.equal(result.hasChinese, true)
})

test('英文错误：中文前缀 + 原始英文', () => {
  const result = describeFailure(new Error('result is not defined'))
  assert.match(result.message, /工作台操作未完成，请查看宿主日志：result is not defined/)
  assert.equal(result.hasChinese, false)
})

test('非 Error / 空消息：不崩', () => {
  assert.match(describeFailure('boom').message, /：boom/)
  assert.match(describeFailure(null).message, /工作台操作未完成/)
})
