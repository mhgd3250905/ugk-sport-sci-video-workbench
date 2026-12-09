/**
 * P4-B 单测：轨道数据（段宽=时长、切点位置、refs 结构）、合成步骤与未改跳过、QC 问题卡。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildTimelineView, timelineRefs, segmentWidthPercent, cutLeftPercent } from '../client-src/lib/timeline.js'
import { planMixSteps, qcProblemCard, MIX_STEPS } from '../client-src/lib/mix.js'

const timeline = {
  duration: 10,
  timelineVersion: 'v008',
  voice: [{ key: 'hook', start: 0, end: 2.5 }, { key: 'load', start: 2.5, end: 6 }],
  scenes: [{ key: 'S03-1', start: 0, end: 4 }, { key: 'S03-2', start: 4, end: 7 }, { key: 'S03-3', start: 7, end: 10 }],
  subs: [{ id: 'sub-1', start: 0, end: 2.5 }],
  cuts: [4, 7],
}

test('轨道段宽 = 时长/总时长；切点位置 = 秒/总时长', () => {
  const view = buildTimelineView(timeline)
  const shot = view.tracks.find((track) => track.kind === 'shot')
  assert.equal(shot.segments.length, 3)
  assert.equal(segmentWidthPercent(shot.segments[0], view.duration), 40)
  assert.equal(segmentWidthPercent(shot.segments[1], view.duration), 30)
  assert.equal(cutLeftPercent(view.cuts[0].at, view.duration), 40)
  assert.equal(view.cuts[0].id, 'S03-1|S03-2')
  assert.equal(view.cuts[1].id, 'S03-2|S03-3')
})

test('refs：clip 带 track，cut 带秒数', () => {
  const refs = timelineRefs(buildTimelineView(timeline))
  const clips = refs.filter((item) => item.kind === 'clip')
  const cuts = refs.filter((item) => item.kind === 'cut')
  assert.ok(clips.some((item) => item.id === 'hook' && item.track === 'voice'))
  assert.ok(clips.some((item) => item.id === 'S03-1' && item.track === 'shot'))
  assert.deepEqual(cuts.map((item) => item.at), [4, 7])
  assert.equal(cuts[0].kind, 'cut')
})

test('合成步骤：顺序 混音→渲染→QC；未改复用、改了重跑', () => {
  assert.deepEqual(MIX_STEPS.map((step) => step.label), ['混音', '渲染', 'QC'])
  const same = planMixSteps({
    timeline,
    mix: { version: 'v003', timelineVersion: 'v008' },
    render: { mixVersion: 'v003', pictureVersion: 'pic-v2' },
    pictureVersion: 'pic-v2',
  })
  assert.deepEqual(same.map((step) => step.action), ['skip', 'skip', 'run'])

  const timelineChanged = planMixSteps({
    timeline,
    mix: { version: 'v003', timelineVersion: 'v007' },
    render: { mixVersion: 'v003', pictureVersion: 'pic-v2' },
    pictureVersion: 'pic-v2',
  })
  assert.deepEqual(timelineChanged.map((step) => step.action), ['run', 'skip', 'run'])

  const renderChanged = planMixSteps({
    timeline,
    mix: { version: 'v004', timelineVersion: 'v008' },
    render: { mixVersion: 'v003', pictureVersion: 'pic-v2' },
    pictureVersion: 'pic-v2',
  })
  assert.equal(renderChanged.find((step) => step.key === 'render').action, 'run')
})

test('QC 失败 → 问题卡带项目/实测/阈值/原始英文错误', () => {
  const card = qcProblemCard({
    project: 'ep05',
    error: 'ffprobe: loudness out of range',
    checks: [
      { id: 'lufs', passed: false, measured: '-9.2 LUFS', threshold: '-14 ±1 LUFS', error: 'loudnorm: measured -9.2' },
      { id: 'dur', passed: true, measured: '79.7 s', threshold: '≈79.7 s' },
    ],
  })
  assert.equal(card.ok, false)
  assert.equal(card.items.length, 1)
  assert.equal(card.items[0].kind, 'qc')
  assert.equal(card.items[0].id, 'lufs')
  assert.equal(card.items[0].project, 'ep05')
  assert.match(card.items[0].rawError, /loudnorm/)
})
