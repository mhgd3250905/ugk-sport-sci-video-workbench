/** 时间口径：界面与报告一律 Asia/Shanghai（+08:00）。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  SHANGHAI_LABEL,
  formatShanghai,
  formatShanghaiFull,
  formatShanghaiShort,
  isoShanghai,
  relativeShanghai,
  shanghaiParts,
  stampShanghai,
} from '../src/time.js'

test('UTC 17:02 显示成上海 01:02（跨天也要对）', () => {
  const utc = '2026-12-07T17:02:23.720Z'
  assert.equal(formatShanghai(utc), '2026-12-08 01:02:23')
  assert.equal(formatShanghaiShort(utc), '2026-12-08 01:02')
  assert.equal(isoShanghai(utc), `2026-12-08T01:02:23${SHANGHAI_LABEL}`)
  assert.equal(formatShanghaiFull(utc), `2026-12-08 01:02:23 ${SHANGHAI_LABEL}`)
  assert.equal(stampShanghai(utc), '20261208-010223')
})

test('shanghaiParts 拆出正确分量（含跨年）', () => {
  const p = shanghaiParts('2026-12-31T20:00:00Z')
  assert.deepEqual(
    { year: p.year, month: p.month, day: p.day, hour: p.hour },
    { year: 2027, month: 1, day: 1, hour: 4 },
  )
})

test('日期对象与毫秒数都能进', () => {
  const date = new Date('2026-12-07T17:02:23.720Z')
  assert.equal(formatShanghai(date), '2026-12-08 01:02:23')
  assert.equal(formatShanghai(date.getTime()), '2026-12-08 01:02:23')
})

test('relativeShanghai 说人话', () => {
  const now = '2026-12-08T01:00:00Z'
  assert.equal(relativeShanghai('2026-12-08T00:59:40Z', now), '刚刚')
  assert.equal(relativeShanghai('2026-12-08T00:30:00Z', now), '30 分钟前')
  assert.equal(relativeShanghai('2026-12-07T20:00:00Z', now), '5 小时前')
  assert.equal(relativeShanghai('2026-12-01T01:00:00Z', now), '7 天前')
})

test('非法输入不抛错，退化到当前时间', () => {
  assert.match(formatShanghai('not-a-date'), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
})
