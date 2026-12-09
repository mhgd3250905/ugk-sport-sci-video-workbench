/**
 * QC 新增两项（⑥ 成片确认摘要固定列）：subtitles（字幕覆盖口播句，warn）、banned-words（口播/字幕禁词，error）。
 * 需要本机 ffmpeg；没有则跳过。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runQc } from '../src/qc.js'

let hasFfmpeg = true
try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }) } catch { hasFfmpeg = false }

function makeProject({ texts, assLines, picture }) {
  const dir = mkdtempSync(join(tmpdir(), 'vwb-qc-subs-'))
  mkdirSync(join(dir, 'out'), { recursive: true })
  mkdirSync(join(dir, 'stages', 'timeline', 'v001'), { recursive: true })
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=1080x1920:r=30:d=2', '-f', 'lavfi', '-i', 'sine=f=440:d=2:sample_rate=48000', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-bf', '0', '-c:a', 'aac', '-b:a', '192k', '-shortest', join(dir, 'out', 'f.mp4')])
  const scenes = texts.map((text, index) => ({ key: `s${index}`, start: index, end: index + 1, text }))
  writeFileSync(join(dir, 'stages', 'timeline', 'v001', 'tl-zh.json'), JSON.stringify({ scenes }))
  writeFileSync(join(dir, 'out', 'subs-zh.ass'), '[Events]\n' + assLines.map((text) => `Dialogue: 0,0:00:00.00,0:00:01.00,Default,,0,0,0,,${text}`).join('\n') + '\n')
  writeFileSync(join(dir, 'out', 'final.meta.json'), JSON.stringify({ file: 'out/f.mp4', name: 'f.mp4', picture, subtitles: 'out/subs-zh.ass' }))
  return {
    dir,
    slug: 'qc-subs',
    data: { stages: { timeline: { version: 'v001' } } },
    stage: (id) => ({ version: id === 'timeline' ? 'v001' : null }),
    setStage() {}, completeStage() {}, recordHistory() {}, save() {},
  }
}

const pick = (report, id) => report.checks.find((check) => check.id === id)

test('QC：字幕句数不足 → subtitles warn；口播含禁词 → banned-words error', { skip: !hasFfmpeg }, async () => {
  const project = makeProject({ texts: ['这个动作能治愈手腕', '稳住'], assLines: ['这个动作能治愈手腕'], picture: { source: 'template' } })
  let report
  try { report = await runQc(project) } catch (error) { report = error.report }
  assert.ok(report, '应拿到 QC 报告')
  assert.equal(pick(report, 'subtitles').ok, false)
  assert.equal(pick(report, 'subtitles').level, 'warn')
  assert.equal(pick(report, 'banned-words').ok, false)
  assert.equal(pick(report, 'banned-words').level, 'error')
  assert.match(pick(report, 'banned-words').actual, /治愈/)
})

test('QC：导入 run 画面自带字幕 → subtitles 通过；无禁词 → banned-words 通过', { skip: !hasFfmpeg }, async () => {
  const project = makeProject({ texts: ['手腕稳住', '慢慢放下'], assLines: [], picture: { source: 'imported-run', subtitlesBurned: false } })
  let report
  try { report = await runQc(project) } catch (error) { report = error.report }
  assert.equal(pick(report, 'subtitles').ok, true)
  assert.match(pick(report, 'subtitles').actual, /画面自带字幕/)
  assert.equal(pick(report, 'banned-words').ok, true)
})
