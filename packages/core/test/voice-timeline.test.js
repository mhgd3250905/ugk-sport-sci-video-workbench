/** 配音 / 时间线 / 素材：不联网、不跑 ffmpeg 的部分全部单测。 */
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import { saveCopy } from '../src/copy.js'
import { saveStoryboard } from '../src/storyboard.js'
import { cleanSpokenText, computePeaks, planVoice, readVoice, voiceFileOf } from '../src/voice.js'
import { analyzeTimeline, attachPeaks, buildTimeline, normalizeScenes, readTimeline, saveTimeline } from '../src/timeline.js'
import { assetsReport, scanAssets } from '../src/assets.js'
import { createVersion } from '../src/versions.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const LINES = [
  { key: 'hook', text: '手腕一撑地|就咔咔响。', silent: null },
  { key: 'load', text: '它要扛住全身重量。', silent: null },
  { key: 'tag', text: '', silent: 2.6 },
]

/** 生成一个最小 16-bit PCM WAV（正弦波），给波形测试用。 */
function writeWav(file, { seconds = 1, sampleRate = 8000, freq = 440, amplitude = 0.5 } = {}) {
  const frames = Math.floor(seconds * sampleRate)
  const data = Buffer.alloc(frames * 2)
  for (let index = 0; index < frames; index += 1) {
    const value = Math.sin((2 * Math.PI * freq * index) / sampleRate) * amplitude
    data.writeInt16LE(Math.round(value * 32767), index * 2)
  }
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20) // PCM
  header.writeUInt16LE(1, 22) // mono
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(sampleRate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(data.length, 40)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, Buffer.concat([header, data]))
}

/** 造一个"已经配过音"的版本（不跑 edge-tts）。 */
async function seedVoice(project, durations = { hook: 2.5, load: 3.25, tag: 2.6 }) {
  await createVersion(project, 'voice', (dir) => {
    const voiceDir = join(dir, 'voice', 'zh')
    mkdirSync(voiceDir, { recursive: true })
    const lines = LINES.map((line, index) => {
      const fileName = `${String(index + 1).padStart(2, '0')}-${line.key}.wav`
      if (!line.silent) writeWav(join(voiceDir, fileName), { seconds: durations[line.key] ?? 1 })
      return {
        ...line,
        // 真实产物里存的是「去标记后的朗读文本」，测试也照这个来
        text: cleanSpokenText(line.text),
        index: index + 1,
        fileName,
        file: line.silent ? null : join('voice', 'zh', fileName),
        fileExists: !line.silent,
        durationSeconds: line.silent ? line.silent : durations[line.key],
        status: line.silent ? 'silent' : 'ready',
      }
    })
    writeFileSync(
      join(dir, 'voice.json'),
      JSON.stringify({ schema: 1, lang: 'zh', voice: 'zh-CN-YunjianNeural', lines, totalSeconds: 8.35 }, null, 2),
    )
  })
  project.completeStage('voice')
  project.save()
}

test('cleanSpokenText：去掉字幕切点/节拍标记，压缩空白', () => {
  assert.equal(cleanSpokenText('手腕一撑地|就咔咔响。'), '手腕一撑地就咔咔响。')
  assert.equal(cleanSpokenText(' A  ^ B \n C '), 'A B C')
  assert.equal(cleanSpokenText(null), '')
})

test('computePeaks：正弦波峰值接近振幅，桶数正确，坏文件返回空数组', () => {
  const root = makeTempDir('voice-peaks')
  try {
    const file = join(root, 'tone.wav')
    writeWav(file, { seconds: 1, amplitude: 0.5 })
    const peaks = computePeaks(file, 50)
    assert.equal(peaks.length, 50)
    assert.ok(peaks.every((value) => value >= 0 && value <= 1))
    assert.ok(Math.max(...peaks) > 0.4, `峰值太低：${Math.max(...peaks)}`)
    assert.deepEqual(computePeaks(join(root, 'missing.wav'), 10), [])
    writeFileSync(join(root, 'bad.wav'), 'not a wav')
    assert.deepEqual(computePeaks(join(root, 'bad.wav'), 10), [])
  } finally {
    cleanTempDir(root)
  }
})

test('planVoice：文案 → 配音计划，第一遍全部待配', async () => {
  const root = makeTempDir('voice-plan')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveCopy(project, LINES)
    const plan = planVoice(project)
    assert.equal(plan.voice, 'zh-CN-YunjianNeural')
    assert.equal(plan.rate, '+6%')
    assert.equal(plan.pitch, '-2Hz')
    assert.equal(plan.lines.length, 3)
    assert.equal(plan.lines[0].text, '手腕一撑地就咔咔响。')
    assert.equal(plan.lines[1].fileName, '02-load.wav')
    assert.equal(plan.lines[2].status, 'silent')
    assert.equal(plan.todo.length, 2, '静音句不配')
  } finally {
    cleanTempDir(root)
  }
})

test('planVoice：文本没改就复用（不用重配），改了才重配', async () => {
  const root = makeTempDir('voice-reuse')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveCopy(project, LINES)
    await seedVoice(project)

    const same = planVoice(project)
    assert.equal(same.todo.length, 0, '文本未变应全部复用')
    assert.equal(same.lines[0].durationSeconds, 2.5, '时长沿用旧版本')
    const voice = readVoice(project)
    assert.equal(voice.complete, true)
    assert.ok(voiceFileOf(project, 'hook'))

    await saveCopy(project, [
      { key: 'hook', text: '改过的一句。', silent: null },
      { key: 'load', text: '它要扛住全身重量。', silent: null },
      { key: 'tag', text: '', silent: 2.6 },
    ])
    const changed = planVoice(project)
    assert.equal(changed.todo.length, 1, '只有改过的那句要重配')
    assert.equal(changed.todo[0].key, 'hook')
  } finally {
    cleanTempDir(root)
  }
})

test('buildTimeline：按配音时长首尾相接，静音句用自己的秒数', async () => {
  const root = makeTempDir('timeline-build')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveCopy(project, LINES)
    await seedVoice(project)
    await saveStoryboard(project, [
      { scene: 'hook', copy: '手腕一撑地就咔咔响。', picture: '倒立循环', asset: 'af-q34', seconds: 2.5 },
      { scene: 'load', copy: '它要扛住全身重量。', picture: '前臂特写', asset: '', seconds: 3.25 },
    ])

    // 口径（Hark 2026-12-08 定）：按 TEMPLATE timeline.py 的 LEAD/TAIL 排，不再用固定停顿
    // hook: lead 0.4 + 语音 2.5 + tail 0.15 = 3.05
    // load: lead 0.08 + 语音 3.25 + tail 0.2 = 3.53  → 3.05 ~ 6.58
    // tag（静音 2.6）→ 6.58 ~ 9.18
    const timeline = buildTimeline(project)
    assert.equal(timeline.scenes.length, 3)
    assert.deepEqual(
      timeline.scenes.map((scene) => [scene.key, scene.start, scene.end]),
      [
        ['hook', 0, 3.05],
        ['load', 3.05, 6.58],
        ['tag', 6.58, 9.18],
      ],
      '首尾相接（无空隙），每段开头留 LEAD、结尾留 TAIL；tag 用 silent 2.6s',
    )
    assert.equal(timeline.scenes[0].speechStart, 0.4, 'hook 的语音从 0.4s 开始')
    assert.equal(timeline.scenes[1].speechStart, 3.13, 'load 的语音从 start+0.08 开始')
    assert.equal(timeline.scenes[2].speechStart, null, '静音段没有 speechStart')
    assert.equal(timeline.scenes[0].asset, 'af-q34')
    assert.equal(timeline.scenes[1].asset, '')
    assert.equal(timeline.totalSeconds, 9.18)

    const analysis = analyzeTimeline(timeline.scenes)
    assert.equal(analysis.issues.some((issue) => issue.type === 'overlap'), false)
    assert.ok(analysis.issues.some((issue) => issue.type === 'missing-asset'), '缺素材要报出来')
  } finally {
    cleanTempDir(root)
  }
})

test('buildTimeline：没有配音时给中文错误', () => {
  const root = makeTempDir('timeline-novoice')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    assert.throws(() => buildTimeline(project), /还没有配音/)
  } finally {
    cleanTempDir(root)
  }
})

test('saveTimeline / readTimeline：版本化、排序、分析', async () => {
  const root = makeTempDir('timeline-save')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const saved = await saveTimeline(project, [
      { key: 'b', start: 3, end: 5, asset: 'x' },
      { key: 'a', start: 0, end: 3, asset: 'y' },
    ])
    assert.equal(saved.version, 'v001')
    assert.deepEqual(saved.scenes.map((scene) => scene.key), ['a', 'b'], '按 start 排序')
    assert.equal(project.stage('timeline').state, 'done')

    const read = readTimeline(project)
    assert.equal(read.version, 'v001')
    assert.equal(read.scenes.length, 2)
    assert.equal(read.ok, true)
  } finally {
    cleanTempDir(root)
  }
})

test('normalizeScenes：负时长被压平，缺 key 自动编号', () => {
  const scenes = normalizeScenes([
    { key: 'x', start: 5, end: 3 },
    { start: 0, end: 1 },
  ])
  assert.equal(scenes[0].key, 'scene-1')
  assert.equal(scenes[0].duration, 1)
  assert.equal(scenes[1].key, 'x')
  assert.equal(scenes[1].end, 5, 'end 不能小于 start')
})

test('attachPeaks：每个场景带上波形与音频路径', async () => {
  const root = makeTempDir('timeline-peaks')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveCopy(project, LINES)
    await seedVoice(project)
    const peaks = attachPeaks(project, [{ key: 'hook' }, { key: 'tag' }], { buckets: 20 })
    assert.equal(peaks[0].peaks.length, 20)
    assert.ok(peaks[0].audioPath)
    assert.deepEqual(peaks[1].peaks, [], '静音句没有音频')
    assert.equal(peaks[1].audioPath, null)
  } finally {
    cleanTempDir(root)
  }
})

test('scanAssets / assetsReport：扫媒体文件并与分镜对账', async () => {
  const root = makeTempDir('assets-scan')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveStoryboard(project, [
      { scene: 'hook', copy: 'a', picture: 'p', asset: 'af-q34', seconds: 2 },
      { scene: 'load', copy: 'b', picture: 'p', asset: 'missing-clip', seconds: 2 },
    ])
    mkdirSync(join(project.dir, 'assets'), { recursive: true })
    writeFileSync(join(project.dir, 'assets', 'af-q34.mp4'), 'fake')
    writeFileSync(join(project.dir, 'assets', 'cover.png'), 'fake')
    writeFileSync(join(project.dir, 'assets', 'note.txt'), 'ignore me')

    const scan = scanAssets(project)
    assert.equal(scan.items.length, 2, '只收媒体文件')
    assert.ok(scan.items.some((item) => item.id === 'af-q34' && item.kind === 'video'))
    assert.ok(scan.items.some((item) => item.id === 'cover' && item.kind === 'image'))

    const report = assetsReport(project)
    assert.equal(report.counts.video, 1)
    assert.equal(report.counts.image, 1)
    assert.deepEqual(report.missing, ['missing-clip'])
    assert.equal(report.ok, false)
  } finally {
    cleanTempDir(root)
  }
})

test('planVoice：逐句 rate/pitch 覆盖默认值，且改了要重配（口径 A1）', async () => {
  const root = makeTempDir('voice-per-line')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveCopy(project, [
      { key: 'hook', text: '第一句。', silent: null, rate: '+12%' },
      { key: 'load', text: '第二句。', silent: null },
      { key: 'pitchy', text: '第三句。', silent: null, pitch: '+5Hz' },
    ])
    const plan = planVoice(project)
    assert.equal(plan.rate, '+6%', '默认预设不变')
    assert.equal(plan.lines[0].rate, '+12%', '逐句 rate 覆盖')
    assert.equal(plan.lines[0].pitch, '-2Hz', '没给 pitch 用默认')
    assert.equal(plan.lines[1].rate, '+6%')
    assert.equal(plan.lines[2].pitch, '+5Hz')

    // 只改 rate、不改文本 → 也要重配（hash 把 rate 算进去了）
    await saveCopy(project, [
      { key: 'hook', text: '第一句。', silent: null, rate: '+20%' },
      { key: 'load', text: '第二句。', silent: null },
      { key: 'pitchy', text: '第三句。', silent: null, pitch: '+5Hz' },
    ])
    const again = planVoice(project)
    assert.equal(again.todo.length, 3, '没有已配版本时三句都要配')
    assert.equal(again.lines[0].rate, '+20%')
  } finally {
    cleanTempDir(root)
  }
})

test('normalizeLines：保留逐句 rate/pitch，非法值丢弃', async () => {
  const { normalizeLines } = await import('../src/copy.js')
  const lines = normalizeLines([
    { key: 'a', text: 'x', rate: '+12%', pitch: '+2Hz' },
    { key: 'b', text: 'y', rate: '  ', pitch: 5 },
  ])
  assert.equal(lines[0].rate, '+12%')
  assert.equal(lines[0].pitch, '+2Hz')
  assert.equal(lines[1].rate, undefined)
  assert.equal(lines[1].pitch, undefined)
})
