/**
 * 样帧黑场判定单测（Hark 2026-12-09 指定：用实测值）。
 * 坏帧（2.2MB 黑场成片 2.43s）：pblack=99、YMIN=0/YAVG=15.73/YMAX=255（jpg 实测）
 * 好帧（58MB 成片 09-19 2.43s）：pblack=91、YMIN=0/YAVG=19.71/YMAX=255（jpg 实测）
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseFramePblack, isBlankFramePblack, frameVerdict } from '../host/frame-stats.js'

test('实测坏帧 pblack=99 → 判黑场', () => {
  assert.equal(isBlankFramePblack(99), true)
  assert.equal(isBlankFramePblack(parseFramePblack('frame:0 pblack:99 pts:0')), true)
})

test('实测好帧 pblack=91 → 判正常（不被误杀）', () => {
  assert.equal(isBlankFramePblack(91), false)
  assert.equal(isBlankFramePblack(parseFramePblack('[Parsed_blackframe_1] frame:0 pblack:91 pts:0 t:0]')), false)
})

test('取不到 pblack 时不判黑场', () => {
  assert.equal(parseFramePblack('no stats'), null)
  assert.equal(isBlankFramePblack(null), false)
  assert.equal(isBlankFramePblack(undefined), false)
})

test('已有黑帧（pblack=99）→ 判定丢弃重抽；好帧 91 → 保留；解析不到 → unknown 告警', () => {
  assert.equal(frameVerdict(99).action, 'blank')
  assert.equal(frameVerdict(91).action, 'keep')
  const unknown = frameVerdict(null)
  assert.equal(unknown.action, 'unknown')
  assert.match(unknown.warning, /无法判断黑场/)
})
