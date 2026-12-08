/**
 * 成片质检（W5）：逐项对比 HANDBOOK 0.1 的固定规格，输出绿/红清单。
 *
 * 检查分三类：
 *  1. **规格**（容器/视频/音频）：分辨率、帧率、编码、profile/level、像素格式、B 帧、
 *     色彩空间/范围、音频编码/采样率/码率、时长上限；
 *  2. **响度**：−14 LUFS ±1、真峰 ≤ −1.0 dBTP；
 *  3. **完整性**：文件存在、帧数与时长匹配、抽帧图存在、时间线 issues 是否清零。
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir as osTmpdir } from 'node:os'
import { join } from 'node:path'
import { writeJson, writeText } from './atomic.js'
import { measureLoudness } from './audio.js'
import { runProcess } from './exec.js'
import { readTimeline } from './timeline.js'
import { readFinal, SPEC } from './render.js'
import { createVersion } from './versions.js'
import { formatShanghaiFull } from './time.js'
const nodeFsCache = { mkdtempSync, readFileSync, rmSync }
const nodeOsCache = { tmpdir: osTmpdir }

/**
 * @typedef {object} QcCheck
 * @property {string} id
 * @property {string} label
 * @property {'video'|'audio'|'file'|'timeline'} group
 * @property {boolean} ok
 * @property {string} expected
 * @property {string} actual
 * @property {'error'|'warn'} level
 */

/**
 * 跑质检。
 * @param {import('./project.js').Project} project
 * @param {{ffmpeg?: string, ffprobe?: string, roots?: any}} [options]
 */
export async function runQc(project, options = {}) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const ffprobe = options.ffprobe ?? ffmpeg.replace(/ffmpeg(\.exe)?$/i, 'ffprobe$1')
  const final = readFinal(project)
  if (!final.exists) throw new Error('还没有成片：先跑「渲染」。')

  const file = join(project.dir, final.file)
  const probe = await probeFile(ffprobe, file, options.roots)
  const loudness = await measureLoudness(file, { ffmpeg, roots: options.roots })
  const timeline = readTimeline(project)

  /** @type {QcCheck[]} */
  const checks = []
  const add = (id, label, group, ok, expected, actual, level = 'error') =>
    checks.push({ id, label, group, ok: Boolean(ok), expected: String(expected), actual: String(actual), level })

  // ── 视频规格 ─────────────────────────────────────────────────────────
  const video = probe?.streams?.find((stream) => stream.codec_type === 'video')
  const audio = probe?.streams?.find((stream) => stream.codec_type === 'audio')

  add('video-width', '画面宽度', 'video', video?.width === SPEC.width, SPEC.width, video?.width ?? '缺失')
  add('video-height', '画面高度', 'video', video?.height === SPEC.height, SPEC.height, video?.height ?? '缺失')
  add('video-fps', '帧率', 'video', fpsOf(video) === SPEC.fps, `${SPEC.fps} fps`, fpsOf(video) ?? '缺失')
  add('video-codec', '视频编码', 'video', video?.codec_name === 'h264', 'h264', video?.codec_name ?? '缺失')
  add('video-profile', 'H.264 profile', 'video', (video?.profile ?? '').includes('High'), 'High', video?.profile ?? '缺失')
  add(
    'video-level',
    'H.264 level',
    'video',
    String(video?.level ?? '') === '41' || String(video?.level ?? '').includes('4.1'),
    '4.1',
    video?.level ?? '缺失',
  )
  add('video-pixfmt', '像素格式', 'video', video?.pix_fmt === SPEC.pixFmt, SPEC.pixFmt, video?.pix_fmt ?? '缺失')
  add('video-bframes', 'B 帧', 'video', Number(video?.has_b_frames ?? 0) === 0, '0', video?.has_b_frames ?? '缺失')
  add(
    'video-colorspace',
    '色彩空间',
    'video',
    (video?.color_space ?? '') === 'bt709',
    'bt709',
    video?.color_space ?? '缺失',
    'warn',
  )
  add(
    'video-colorrange',
    '色彩范围',
    'video',
    (video?.color_range ?? '') === 'tv',
    'tv',
    video?.color_range ?? '缺失',
    'warn',
  )

  // ── 音频规格 ─────────────────────────────────────────────────────────
  add('audio-codec', '音频编码', 'audio', audio?.codec_name === 'aac', 'aac', audio?.codec_name ?? '缺失')
  add(
    'audio-samplerate',
    '音频采样率',
    'audio',
    Number(audio?.sample_rate) === SPEC.audioSampleRate,
    `${SPEC.audioSampleRate} Hz`,
    audio?.sample_rate ?? '缺失',
  )
  const bitRate = Number(audio?.bit_rate ?? 0)
  add(
    'audio-bitrate',
    '音频码率',
    'audio',
    bitRate >= 160_000,
    '≥ 160 kbps（目标 192）',
    bitRate ? `${Math.round(bitRate / 1000)} kbps` : '缺失',
    'warn',
  )

  // ── 时长 ─────────────────────────────────────────────────────────────
  const duration = Number(probe?.format?.duration ?? 0)
  add('duration-max', '总时长 ≤ 90 s', 'file', duration > 0 && duration <= SPEC.maxSeconds + 0.25, `≤ ${SPEC.maxSeconds}s`, `${round2(duration)}s`)
  const expected = timeline.totalSeconds
  add(
    'duration-timeline',
    '时长与时间线一致（±0.35s）',
    'file',
    Math.abs(duration - expected) <= 0.35,
    `${round2(expected)}s`,
    `${round2(duration)}s`,
  )
  const frames = Number(video?.nb_frames ?? 0)
  add(
    'frames-fps',
    '帧数 ≈ 时长 × 帧率',
    'file',
    frames === 0 || Math.abs(frames - duration * SPEC.fps) <= SPEC.fps * 0.5,
    `${Math.round(duration * SPEC.fps)} 帧`,
    frames ? `${frames} 帧` : '未知',
    'warn',
  )

  // ── 响度 ─────────────────────────────────────────────────────────────
  const lufs = loudness.integratedLufs
  add(
    'loudness',
    '整体响度 −14 LUFS（±0.5）',
    'audio',
    lufs !== null && Math.abs(lufs - (-14)) <= 0.5,
    '−14 ±0.5 LUFS',
    lufs === null ? '测不到' : `${lufs} LUFS`,
  )
  const tp = loudness.truePeakDbfs
  add(
    'true-peak',
    '真峰 ≤ −1.0 dBTP',
    'audio',
    tp !== null && tp <= -1.0,
    '≤ −1.0 dBTP',
    tp === null ? '测不到' : `${tp} dBTP`,
  )

  // ── 完整性 ───────────────────────────────────────────────────────────
  const size = existsSync(file) ? statSync(file).size : 0
  add('file-exists', '成片文件存在', 'file', size > 0, '> 0 字节', `${size} 字节`)
  add(
    'contact-sheet',
    '抽帧图存在',
    'file',
    Boolean(final.contactSheet) && existsSync(join(project.dir, final.contactSheet)),
    'out/check/…-frames.jpg',
    final.contactSheet ?? '缺失',
    'warn',
  )
  const issues = timeline.issues ?? []
  add(
    'timeline-clean',
    '时间线无遗留问题',
    'timeline',
    issues.length === 0,
    '0 个问题',
    `${issues.length} 个${issues.length ? `（${issues.map((item) => item.message).slice(0, 3).join('；')}）` : ''}`,
    'warn',
  )

  const errors = checks.filter((check) => !check.ok && check.level === 'error')
  const warnings = checks.filter((check) => !check.ok && check.level === 'warn')
  const report = {
    createdAt: formatShanghaiFull(),
    file: final.file,
    ok: errors.length === 0,
    passed: checks.filter((check) => check.ok).length,
    total: checks.length,
    errors: errors.map((check) => check.id),
    warnings: warnings.map((check) => check.id),
    checks,
    probe: {
      width: video?.width,
      height: video?.height,
      fps: fpsOf(video),
      codec: video?.codec_name,
      profile: video?.profile,
      level: video?.level,
      pixFmt: video?.pix_fmt,
      hasBFrames: video?.has_b_frames,
      colorSpace: video?.color_space,
      colorRange: video?.color_range,
      audioCodec: audio?.codec_name,
      audioSampleRate: audio?.sample_rate,
      audioBitRate: bitRate || null,
      duration: round2(duration),
      frames: frames || null,
    },
    loudness: { integratedLufs: lufs, truePeakDbfs: tp },
  }

  const checkDir = join(project.dir, 'out', 'check')
  const jsonFile = join(checkDir, `${baseName(final.name)}-qc.json`)
  const mdFile = join(checkDir, `${baseName(final.name)}-qc.md`)
  writeJson(jsonFile, report)
  writeText(mdFile, renderQcMarkdown(report))

  const version = await createVersion(project, 'qc', (dir) => writeJson(join(dir, 'qc.json'), report), {
    note: report.ok ? '质检通过' : `质检 ${errors.length} 项不合格`,
  })
  project.completeStage('qc')
  project.recordHistory({
    action: 'run',
    stage: 'qc',
    version: version.id,
    note: report.ok ? `通过 ${report.passed}/${report.total}` : `不合格 ${errors.length} 项`,
  })
  project.save()

  return { version: version.id, ...report, files: { json: jsonFile, md: mdFile } }
}

/** QC 报告（人读版）。 */
export function renderQcMarkdown(report) {
  const lines = [
    '# 成片质检报告',
    '',
    `- 文件：${report.file}`,
    `- 时间：${report.createdAt}`,
    `- 结论：**${report.ok ? '通过' : '不合格'}**（${report.passed}/${report.total} 项通过）`,
    '',
    '| 项 | 期望 | 实际 | 结果 |',
    '|---|---|---|---|',
  ]
  for (const check of report.checks) {
    const mark = check.ok ? '✅' : check.level === 'warn' ? '⚠️' : '❌'
    lines.push(`| ${check.label} | ${check.expected} | ${check.actual} | ${mark} |`)
  }
  lines.push('')
  if (report.errors.length) lines.push(`- ❌ 不合格：${report.errors.join('、')}`)
  if (report.warnings.length) lines.push(`- ⚠️ 提醒：${report.warnings.join('、')}`)
  lines.push('')
  return lines.join('\n')
}

// ── 内部 ──────────────────────────────────────────────────────────────────

async function probeFile(ffprobe, file, roots) {
  const result = await runProcess({
    file: ffprobe,
    args: ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file],
    roots,
    timeoutMs: 60_000,
  })
  if (result.code !== 0) throw new Error(`ffprobe 失败：${String(result.stderr).slice(0, 200)}`)
  try {
    return JSON.parse(String(result.stdout))
  } catch {
    throw new Error('ffprobe 输出不是 JSON')
  }
}

function fpsOf(video) {
  const raw = video?.avg_frame_rate ?? video?.r_frame_rate
  if (!raw || raw === '0/0') return null
  const [num, den] = String(raw).split('/').map(Number)
  if (!den) return null
  return Math.round((num / den) * 1000) / 1000
}

function baseName(name) {
  return String(name ?? 'film').replace(/\.[^.]+$/, '')
}

function round2(value) {
  return Math.round(value * 100) / 100
}

/**
 * 用 ffmpeg silencedetect 找静音段（-50dB / ≥0.3s）。
 * 返回 [{start, end}]；末尾静音 end 可能缺省（用 duration 补）。
 *
 * @param {string} file
 * @param {{roots?: any}} options
 * @param {string} ffmpeg
 */
async function detectSilences(file, options, ffmpeg) {
  const result = await runProcess({
    file: ffmpeg,
    args: ['-hide_banner', '-nostats', '-i', file, '-af', 'silencedetect=noise=-50dB:d=0.3', '-f', 'null', '-'],
    roots: options.roots,
    timeoutMs: 10 * 60 * 1000,
  })
  const text = String(result.stderr ?? '')
  /** @type {{start: number, end: number}[]} */
  const segments = []
  let current = null
  for (const line of text.split(/\r?\n/)) {
    const startMatch = /silence_start:\s*(-?[\d.]+)/.exec(line)
    if (startMatch) {
      current = { start: Number(startMatch[1]), end: Number.NaN }
      continue
    }
    const endMatch = /silence_end:\s*(-?[\d.]+)/.exec(line)
    if (endMatch && current) {
      current.end = Number(endMatch[1])
      segments.push(current)
      current = null
    }
  }
  if (current) segments.push(current)
  return segments
}

/**
 * 量一帧「主体区」的亮像素占比（0..1）：y 450–1300 / x 120–960，亮度 >90 记为亮。
 * 阈值来自 EP.05 原片实测（每段中点 0.10–0.20）；字幕-only 画面实测 ≈ 0。
 *
 * @param {string} file
 * @param {number} at
 * @param {{roots?: any, ffmpeg: string}} options
 * @returns {Promise<number|null>}
 */
async function measureSubjectRatio(file, at, options) {
  const { mkdtempSync, readFileSync, rmSync } = requireNodeFs()
  const { tmpdir } = requireNodeOs()
  const dir = mkdtempSync(join(tmpdir(), 'vwb-qc-'))
  const raw = join(dir, 'frame.rgb')
  try {
    await runProcess({
      file: options.ffmpeg,
      args: ['-y', '-loglevel', 'error', '-ss', String(at), '-i', file, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', raw],
      roots: options.roots,
      timeoutMs: 2 * 60 * 1000,
    })
    if (!existsSync(raw)) return null
    const buffer = readFileSync(raw)
    const W = 1080
    let bright = 0
    let total = 0
    for (let y = 450; y < 1300; y += 2) {
      for (let x = 120; x < 960; x += 2) {
        const i = (y * W + x) * 3
        const lum = 0.2126 * buffer[i] + 0.7152 * buffer[i + 1] + 0.0722 * buffer[i + 2]
        total += 1
        if (lum > 90) bright += 1
      }
    }
    return total > 0 ? bright / total : null
  } finally {
    try { rmSync(dir, { recursive: true, force: true }) } catch { /* ignore */ }
  }
}

function requireNodeFs() {
  return nodeFsCache
}

function requireNodeOs() {
  return nodeOsCache
}