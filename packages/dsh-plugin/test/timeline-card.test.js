/**
 * ⑤时间线轨道（Hark 2026-12-09，开哥 EP.947：三条轨挤在左边约 15%、每段只剩一个字母）。
 * 用 timeline.py 真实输出形状（scenes 对象 / voice 带 speech / subs 数组 / cuts 对象）。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTimelineView, normalizeTrackRows, segmentLeftPercent, segmentWidthPercent } from '../client-src/lib/timeline.js'

// TEMPLATE/src/timeline.py zh 的真实输出（沙盒跑出来的 EP.991，cuts 按卡结构 ABCUT 形状补一条）
const CARD = {
  duration: 8.4,
  scenes: { hook: [0.0, 1.95], move: [1.95, 3.58], dose: [3.58, 8.41] },
  voice: [
    { key: 'hook', file: '00-hook.wav', start: 0.4, dur: 1.4, speech: [0.4, 1.8] },
    { key: 'move', file: '01-move.wav', start: 2.03, dur: 1.4, speech: [2.03, 3.43] },
    { key: 'dose', file: '02-dose.wav', start: 3.66, dur: 1.4, speech: [3.66, 5.06] },
  ],
  subs: [
    ['全身的重量压在哪？', 0.35, 1.91, 'hook'],
    ['第一个动作，慢慢做。', 1.98, 3.54, 'move'],
    ['每天三组就够。', 3.61, 5.56, 'dose'],
  ],
  beats: { hook: [0.4], move: [2.03], dose: [3.66] },
  frames: 252,
  cuts: { move: { tc: 2.9, aHold: 0.95, tB: 0.4 } },
  timelineVersion: 'b59004ab95fc085f',
}

test('卡结构三种形状都认：段按真实秒数定位，总长取最晚段尾', () => {
  const view = buildTimelineView(CARD)
  assert.equal(view.duration, 8.41)
  assert.equal(view.timelineVersion, 'b59004ab95fc085f')
  const [voice, shot, sub] = view.tracks
  assert.deepEqual(voice.segments.map((s) => [s.label, s.start, +s.duration.toFixed(2)]), [['hook', 0.4, 1.4], ['move', 2.03, 1.4], ['dose', 3.66, 1.4]])
  assert.deepEqual(shot.segments.map((s) => [s.label, s.start, +s.duration.toFixed(2)]), [['hook', 0, 1.95], ['move', 1.95, 1.63], ['dose', 3.58, 4.83]])
  // 字幕显示文字（不是首字母 s），id 不和口播撞
  assert.deepEqual(sub.segments.map((s) => s.label), ['全身的重量压在哪？', '第一个动作，慢慢做。', '每天三组就够。'])
  assert.ok(sub.segments.every((s) => s.id.startsWith('sub-')))
})

test('镜头轨占满整条轨道（最后一镜右端 = 100%），不再挤在左边', () => {
  const view = buildTimelineView(CARD)
  const shot = view.tracks[1].segments
  const last = shot[shot.length - 1]
  const right = segmentLeftPercent(last, view.duration) + segmentWidthPercent(last, view.duration)
  assert.ok(Math.abs(right - 100) < 0.01, `right=${right}`)
  assert.equal(segmentLeftPercent(shot[0], view.duration), 0)
})

test('切点：镜头分界 + 卡结构 cuts（A/B 切点 tc 为绝对秒）', () => {
  const view = buildTimelineView(CARD)
  assert.deepEqual(view.cuts.map((c) => [c.id, c.at]), [['hook|move', 1.95], ['move|AB', 2.9], ['move|dose', 3.58]])
  assert.equal(view.cuts[1].ab, true)
})

test('core 同步版（数组 + start/end）与只给时长的老形状仍然兼容', () => {
  const core = buildTimelineView({ totalSeconds: 4, scenes: [{ key: 'a', start: 0, end: 1.5 }, { key: 'b', start: 1.5, end: 4 }] })
  assert.deepEqual(core.tracks[1].segments.map((s) => [s.id, s.start, s.duration]), [['a', 0, 1.5], ['b', 1.5, 2.5]])
  const rows = normalizeTrackRows([{ key: 'x', duration: 2 }, { key: 'y', seconds: 3 }])
  assert.deepEqual(rows.map((r) => [r.key, r.start, r.end]), [['x', 0, 2], ['y', 2, 5]])
})
