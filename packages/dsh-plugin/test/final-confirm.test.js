/**
 * P4-C 单测：placeholder 不出播放器、QC error 关卡置灰、时间点→镜头映射（68.08s 真字段）、AI 关卡动作被忽略。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { playerState, qcSummary, filmGateState, timeToShot, changeTag, stageAdviceFromReply } from '../client-src/lib/final-confirm.js'

test('placeholder / 无成片 → 不出播放器并给回⑤提示', () => {
  const placeholder = playerState({ exists: true, file: 'out/x.mp4', url: '/media/x', picture: { source: 'placeholder' }, mode: 'placeholder-subtitles' })
  assert.equal(placeholder.hasPlayer, false)
  assert.match(placeholder.reason, /占位/)
  const none = playerState({ exists: false })
  assert.equal(none.hasPlayer, false)
  assert.match(none.reason, /还没有成片/)
  const real = playerState({ exists: true, file: 'out/x.mp4', url: '/media/x', picture: { source: 'imported-run', version: 'run:1' }, mix: { version: 'v020@2026' } })
  assert.equal(real.hasPlayer, true)
  assert.equal(real.pictureVersion, 'run:1')
  assert.equal(real.mixVersion, 'v020@2026')
})

test('QC error → 成片通过置灰；无报告/已通过也不可点', () => {
  const checks = [
    { id: 'loudness', label: '响度', ok: false, level: 'error', expected: '−14 ±0.5 LUFS', actual: '-9.2 LUFS' },
    { id: 'true-peak', label: '真峰', ok: true, level: 'error', expected: '≤ −1.0 dBTP', actual: '-4.2 dBTP' },
  ]
  const errorState = filmGateState({ qc: { exists: true, checks } })
  assert.equal(errorState.canApprove, false)
  assert.equal(errorState.state, 'qc-error')
  assert.match(errorState.reason, /1 项 error/)
  assert.equal(filmGateState({ qc: { exists: false } }).state, 'no-qc')
  assert.equal(filmGateState({ qc: { exists: true, checks: [{ id: 'duration', ok: true }] }, approved: true }).state, 'approved')
  const summary = qcSummary({ exists: true, checks })
  assert.equal(summary.rows.find((row) => row.key === 'loudness').tone, 'error')
  assert.equal(summary.rows.find((row) => row.key === 'subtitles').tone, 'missing')
})

test('时间点 → 镜头 key（68.08s 真字段）', () => {
  const view = {
    duration: 68.08,
    tracks: [
      {
        kind: 'shot',
        segments: [
          { id: 'hook', track: 'shot', start: 0, duration: 5.1 },
          { id: 'load', track: 'shot', start: 5.1, duration: 8.1 },
          { id: 'kit', track: 'shot', start: 34.2, duration: 10.4 },
        ],
      },
    ],
  }
  assert.equal(timeToShot(view, 4.0).key, 'hook')
  assert.equal(timeToShot(view, 9.0).key, 'load')
  assert.equal(timeToShot(view, 40.0).key, 'kit')
  assert.equal(timeToShot(view, 68.9), null)
  const tag = changeTag(9.0, timeToShot(view, 9.0))
  assert.equal(tag.text, '@[00:09.00] 镜 @load')
})

test('AI 回复的关卡动作被忽略，只留建议阶段', () => {
  const advice = stageAdviceFromReply({ text: '建议回分镜重做这一镜', suggestStage: 'storyboard', approve: true, gateAction: 'film-pass' })
  assert.equal(advice.suggestion, '建议回分镜重做这一镜')
  assert.equal(advice.stage, 'storyboard')
  assert.equal(advice.didApplyGateAction, false)
  assert.ok(advice.ignoredActions.includes('approve'))
  assert.ok(advice.ignoredActions.includes('gateAction'))
})
