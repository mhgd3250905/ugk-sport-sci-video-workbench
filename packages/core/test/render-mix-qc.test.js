/** 混音/渲染/质检里不依赖 ffmpeg 的部分。 */
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { assembleMix, extractLoudnormJson, readWav, silenceBuffer, writeWav } from '../src/audio.js'
import { assTime, buildAss, wrapCjk } from '../src/render.js'
import { renderQcMarkdown } from '../src/qc.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const SR = 48000

function writeSine(file, seconds, amplitude = 0.5) {
  const frames = Math.round(seconds * SR)
  const data = Buffer.alloc(frames * 2)
  for (let index = 0; index < frames; index += 1) {
    data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * index) / SR) * amplitude * 32767), index * 2)
  }
  writeWav(file, { data })
  return file
}

test('assTime：H:MM:SS.cc，进位正确', () => {
  assert.equal(assTime(0), '0:00:00.00')
  assert.equal(assTime(5.952), '0:00:05.95')
  assert.equal(assTime(77.151), '0:01:17.15')
  assert.equal(assTime(3661.4), '1:01:01.40')
})

test('wrapCjk：中文按字数硬折行，英文不在单词中间断', () => {
  const lines = wrapCjk('可手腕的专项训练总是最容易被忽略其实手腕的训练动作非常简单', 10)
  assert.ok(lines.length >= 3, `应折成 3+ 行，实际 ${lines.length}`)
  assert.ok(lines.every((line) => line.length <= 14), '每行不能太长')
  assert.equal(lines.join(''), '可手腕的专项训练总是最容易被忽略其实手腕的训练动作非常简单')

  const english = wrapCjk('Air Flare is a power move', 8)
  assert.ok(english.every((line) => !/[A-Za-z]$/.test(line) || line.includes(' ')), '不应在字母处切断')
})

test('buildAss：带 PlayRes、样式与逐段 Dialogue，正文用 \\N 折行', () => {
  const ass = buildAss(
    [
      { index: 1, key: 'hook', start: 0, end: 4.8, text: '倒立、定格、Flare，全身的重量最后都压在哪？手腕。' },
      { index: 2, key: 'tag', start: 4.8, end: 7.4, text: '', silent: true },
    ],
    { title: 'EP.05 · 手腕训练' },
  )
  assert.match(ass, /PlayResX: 1080/)
  assert.match(ass, /PlayResY: 1920/)
  assert.match(ass, /Style: Body,Microsoft YaHei/)
  assert.match(ass, /Dialogue: 0,0:00:00\.00,0:00:04\.80,Body/)
  assert.match(ass, /\\N/, '正文应该有硬折行')
  assert.ok(!ass.includes('\\\\N'), '不能出现二次转义的字面量 \\\\N')
  assert.match(ass, /01\/13|01\/2/, '段落标记')
  // 静音段不写标记
  const tagMarks = ass.split('\n').filter((line) => line.includes('02/2 · tag'))
  assert.equal(tagMarks.length, 0)
})

test('assembleMix：每句贴到自己的起点，其余是静音，长度对齐时间线', () => {
  const root = makeTempDir('mix-assemble')
  try {
    const a = writeSine(join(root, 'a.wav'), 1.0, 0.6)
    const b = writeSine(join(root, 'b.wav'), 0.5, 0.3)
    const scenes = [
      { key: 'a', start: 0.5, end: 1.5 },
      { key: 'b', start: 2.0, end: 2.5 },
      { key: 'tag', start: 2.5, end: 4.0, silent: true },
    ]
    const out = join(root, 'mix.wav')
    const result = assembleMix(
      { scenes, voiceFiles: new Map([['a', a], ['b', b]]), totalSeconds: 4, sampleRate: SR },
      out,
    )
    assert.equal(result.placed.length, 2)
    assert.equal(result.durationSeconds, 4)

    const wav = readWav(out)
    assert.equal(wav.sampleRate, SR)
    assert.equal(wav.channels, 1)
    assert.equal(wav.data.length, 4 * SR * 2)

    // 起点前是静音
    const at = (seconds) => wav.data.readInt16LE(Math.round(seconds * SR) * 2)
    assert.equal(at(0.1), 0, '0.1s 处应是静音')
    assert.ok(Math.abs(at(0.5 + 0.01)) > 100, 'a 段起点后应有声音')
    assert.equal(at(1.7), 0, 'a 结束后到 b 之前是静音')
    assert.ok(Math.abs(at(2.0 + 0.01)) > 50)
    assert.equal(at(3.5), 0, 'tag 段静音')
  } finally {
    cleanTempDir(root)
  }
})

test('assembleMix：音频比可用空间长时被截断，不溢出缓冲区', () => {
  const root = makeTempDir('mix-clip')
  try {
    const a = writeSine(join(root, 'a.wav'), 3, 0.5)
    const out = join(root, 'mix.wav')
    const result = assembleMix(
      { scenes: [{ key: 'a', start: 0, end: 1 }], voiceFiles: new Map([['a', a]]), totalSeconds: 1, sampleRate: SR },
      out,
    )
    assert.ok(result.placed[0].copiedBytes <= 1 * SR * 2)
    assert.equal(readWav(out).data.length, 1 * SR * 2)
  } finally {
    cleanTempDir(root)
  }
})

test('silenceBuffer / readWav / writeWav 往返一致', () => {
  const root = makeTempDir('wav-roundtrip')
  try {
    const file = join(root, 'x.wav')
    writeWav(file, { data: silenceBuffer(0.5, SR, 1) })
    const wav = readWav(file)
    assert.equal(wav.sampleRate, SR)
    assert.equal(wav.bitsPerSample, 16)
    assert.equal(wav.data.length, Math.round(0.5 * SR) * 2)
  } finally {
    cleanTempDir(root)
  }
})

test('extractLoudnormJson：从 ffmpeg 输出里抠出测量 JSON', () => {
  const stderr = `
  [Parsed_loudnorm_0 @ 0000] 
  {
    "input_i" : "-15.50",
    "input_tp" : "-1.20",
    "input_lra" : "3.10",
    "input_thresh" : "-25.60",
    "output_i" : "-14.00",
    "target_offset" : "0.50"
  }`
  const parsed = extractLoudnormJson(stderr)
  assert.equal(parsed.input_i, '-15.50')
  assert.equal(parsed.target_offset, '0.50')
  assert.equal(extractLoudnormJson('没有 JSON'), null)
})

test('renderQcMarkdown：逐项表格 + 结论 + 不合格清单', () => {
  const report = {
    createdAt: '2026-12-08 08:22:00 +08:00',
    file: 'out/x.mp4',
    ok: false,
    passed: 1,
    total: 2,
    errors: ['loudness'],
    warnings: ['contact-sheet'],
    checks: [
      { id: 'video-width', label: '画面宽度', group: 'video', ok: true, expected: '1080', actual: '1080', level: 'error' },
      { id: 'loudness', label: '整体响度', group: 'audio', ok: false, expected: '−14 ±1 LUFS', actual: '-18 LUFS', level: 'error' },
    ],
  }
  const md = renderQcMarkdown(report)
  assert.match(md, /# 成片质检报告/)
  assert.match(md, /结论：\*\*不合格\*\*（1\/2 项通过）/)
  assert.match(md, /\| 画面宽度 \| 1080 \| 1080 \| ✅ \|/)
  assert.match(md, /\| 整体响度 \| −14 ±1 LUFS \| -18 LUFS \| ❌ \|/)
  assert.match(md, /❌ 不合格：loudness/)
  assert.match(md, /⚠️ 提醒：contact-sheet/)
})

test('renderQcMarkdown：全绿时不列不合格项', () => {
  const md = renderQcMarkdown({
    createdAt: 'x',
    file: 'f',
    ok: true,
    passed: 1,
    total: 1,
    errors: [],
    warnings: [],
    checks: [{ id: 'a', label: 'A', group: 'file', ok: true, expected: 'x', actual: 'x', level: 'error' }],
  })
  assert.match(md, /结论：\*\*通过\*\*/)
  assert.ok(!md.includes('不合格：'))
})

void mkdirSync
void writeFileSync
