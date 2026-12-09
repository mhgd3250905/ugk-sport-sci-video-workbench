/**
 * 音频处理（混音 / tighten / 响度）：WAV 用 Node 直接读写，格式转换与响度交给 ffmpeg。
 *
 * 为什么 WAV 在 Node 里拼：时间线给的是精确秒数，按采样点把每句音频贴到对应位置是
 * 纯字节拷贝，确定性最高，也不用写一长串 amix/delay 滤镜。
 *
 * 口径（HANDBOOK 0.1）：48 kHz、单声道、s16；响度目标 −14 LUFS（±1）、真峰 ≤ −1.0 dBTP
 * （mix.py 目标 −1.5）。
 */
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { runProcess } from './exec.js'

export const MIX_SAMPLE_RATE = 48000
export const MIX_CHANNELS = 1
export const LOUDNESS_TARGET = Object.freeze({ lufs: -14, truePeak: -1.0, mixTruePeak: -1.5 })
export const DEFAULT_TIGHTEN = Object.freeze({ targetPauseSec: 0.26, thresholdDb: -40 })

/**
 * @typedef {object} WavData
 * @property {number} sampleRate
 * @property {number} channels
 * @property {number} bitsPerSample
 * @property {Buffer} data
 */

/**
 * 读 WAV（只支持 PCM s16）。
 * @param {string} file
 * @returns {WavData}
 */
export function readWav(file) {
  const buffer = readFileSync(file)
  if (buffer.toString('ascii', 0, 4) !== 'RIFF') throw new Error(`不是 WAV 文件：${file}`)
  let offset = 12
  /** @type {{channels:number, sampleRate:number, bitsPerSample:number}|null} */
  let format = null
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4)
    const size = buffer.readUInt32LE(offset + 4)
    const body = offset + 8
    if (id === 'fmt ') {
      format = {
        channels: buffer.readUInt16LE(body + 2),
        sampleRate: buffer.readUInt32LE(body + 4),
        bitsPerSample: buffer.readUInt16LE(body + 14),
      }
    } else if (id === 'data') {
      if (!format) throw new Error(`WAV 缺少 fmt 块：${file}`)
      return { ...format, data: buffer.subarray(body, Math.min(buffer.length, body + size)) }
    }
    offset = body + size + (size % 2)
  }
  throw new Error(`WAV 缺少 data 块：${file}`)
}

/**
 * 写 WAV（PCM s16）。
 * @param {string} file
 * @param {{sampleRate?: number, channels?: number, data: Buffer}} wav
 */
export function writeWav(file, wav) {
  const sampleRate = wav.sampleRate ?? MIX_SAMPLE_RATE
  const channels = wav.channels ?? MIX_CHANNELS
  const data = wav.data
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(sampleRate * channels * 2, 28)
  header.writeUInt16LE(channels * 2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(data.length, 40)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, Buffer.concat([header, data]))
  return file
}

/** 造 silence（字节数按采样点算，保证与采样率对齐）。 */
export function silenceBuffer(seconds, sampleRate = MIX_SAMPLE_RATE, channels = MIX_CHANNELS) {
  const samples = Math.max(0, Math.round(seconds * sampleRate))
  return Buffer.alloc(samples * channels * 2)
}

/**
 * 读取任意音频并转成混音用的 48k mono s16（用 ffmpeg 转，缓存到同目录）。
 * @param {string} file
 * @param {{ffmpeg?: string, roots?: any, cacheDir?: string}} [options]
 */
export async function toMixFormat(file, options = {}) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  // 缓存名带源文件大小+修改时间（开哥 2026-12-09 22:31：重配后合成仍是旧配音）：
  // 以前只按文件名缓存，hook.wav 重配后仍命中旧的 hook.48k.wav，新配音永远进不了混音
  let stamp = ''
  try {
    const info = statSync(file)
    stamp = `-${info.size}-${Math.round(info.mtimeMs)}`
  } catch {
    stamp = ''
  }
  const target = options.cacheDir ? join(options.cacheDir, `${basenameNoExt(file)}${stamp}.48k.wav`) : `${file}.48k.wav`
  if (existsSync(target)) {
    try {
      const wav = readWav(target)
      if (wav.sampleRate === MIX_SAMPLE_RATE && wav.channels === MIX_CHANNELS) return target
    } catch {
      rmSync(target, { force: true })
    }
  }
  const result = await runProcess({
    file: ffmpeg,
    args: ['-y', '-loglevel', 'error', '-i', file, '-ar', String(MIX_SAMPLE_RATE), '-ac', String(MIX_CHANNELS), target],
    roots: options.roots,
    timeoutMs: 120_000,
  })
  if (result.code !== 0 || !existsSync(target)) {
    throw new Error(`转 48k/单声道失败：${tail(result.stderr, 200)}`)
  }
  return target
}

/**
 * tighten：把句内超过 targetPauseSec 的停顿压到 targetPauseSec（HANDBOOK：0.26 s）。
 * @param {string} file
 * @param {{ffmpeg?: string, roots?: any, targetPauseSec?: number, thresholdDb?: number, outFile?: string}} [options]
 */
export async function tightenWav(file, options = {}) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const target = options.targetPauseSec ?? DEFAULT_TIGHTEN.targetPauseSec
  const threshold = options.thresholdDb ?? DEFAULT_TIGHTEN.thresholdDb
  const outFile = options.outFile ?? `${file}.tightened.wav`
  const filter = `silenceremove=stop_periods=-1:stop_duration=${target}:stop_threshold=${threshold}dB`
  const result = await runProcess({
    file: ffmpeg,
    args: ['-y', '-loglevel', 'error', '-i', file, '-af', filter, '-ar', String(MIX_SAMPLE_RATE), '-ac', String(MIX_CHANNELS), outFile],
    roots: options.roots,
    timeoutMs: 120_000,
  })
  if (result.code !== 0 || !existsSync(outFile)) {
    // tighten 失败不该让整条流水线挂掉：退回原文件并如实上报
    return { file, tightened: false, error: tail(result.stderr, 200) }
  }
  return { file: outFile, tightened: true }
}

/**
 * 按时间线把每句音频贴到 start 位置，其余为静音。
 *
 * @param {{scenes: {start: number, end: number, key: string, silent?: boolean}[], voiceFiles: Map<string,string>, totalSeconds: number, sampleRate?: number}} input
 * @param {string} outFile
 */
export function assembleMix(input, outFile) {
  const sampleRate = input.sampleRate ?? MIX_SAMPLE_RATE
  const total = Math.max(0, input.totalSeconds)
  const totalSamples = Math.round(total * sampleRate)
  const buffer = Buffer.alloc(totalSamples * 2)

  /** @type {{key: string, start: number, bytes: number, copiedBytes: number}[]} */
  const placed = []
  for (const scene of input.scenes) {
    if (scene.silent) continue
    const file = input.voiceFiles.get(scene.key)
    if (!file) continue
    const wav = readWav(file)
    // 语音从 speechStart 开始（场景开头有 LEAD 留白）；没有就用 start
    const at = Number.isFinite(scene.speechStart) ? scene.speechStart : scene.start
    const offsetSamples = Math.round(at * sampleRate)
    const offsetBytes = offsetSamples * 2
    const available = Math.max(0, buffer.length - offsetBytes)
    const bytes = Math.min(wav.data.length, available)
    wav.data.copy(buffer, offsetBytes, 0, bytes)
    placed.push({ key: scene.key, start: at, bytes: wav.data.length, copiedBytes: bytes })
  }

  writeWav(outFile, { sampleRate, channels: MIX_CHANNELS, data: buffer })
  return { file: outFile, sampleRate, durationSeconds: totalSamples / sampleRate, placed }
}

/**
 * 两遍 loudnorm 到目标响度（默认 −14 LUFS / TP −1.5）。
 * @param {string} file
 * @param {{ffmpeg?: string, roots?: any, lufs?: number, truePeak?: number, outFile?: string}} [options]
 */
export async function normalizeLoudness(file, options = {}) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const lufs = options.lufs ?? LOUDNESS_TARGET.lufs
  const tp = options.truePeak ?? LOUDNESS_TARGET.mixTruePeak
  const outFile = options.outFile ?? `${file}.norm.wav`

  let current = file
  let measured = null
  let produced = null
  // 两遍 loudnorm 偶尔仍偏 1 dB 上下（线性模式受真实峰值限制），所以最多迭代 3 次：
  // 每次拿最新测量值再归一，直到落在 ±0.5 LU 以内。
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const measure = await runProcess({
      file: ffmpeg,
      args: ['-hide_banner', '-i', current, '-af', `loudnorm=I=${lufs}:TP=${tp}:print_format=json`, '-f', 'null', '-'],
      roots: options.roots,
      timeoutMs: 300_000,
    })
    measured = extractLoudnormJson(`${measure.stderr}`)
    if (!measured) return { file: current, normalized: false, error: '读不到 loudnorm 测量结果' }
    const delta = Math.abs(Number(measured.input_i) - lufs)
    if (attempt > 0 && delta <= 0.5) break

    const filter =
      `loudnorm=I=${lufs}:TP=${tp}:LRA=11` +
      `:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}` +
      `:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}` +
      `:offset=${measured.target_offset}:linear=true:print_format=json`
    const target = `${outFile}.pass${attempt}.wav`
    const apply = await runProcess({
      file: ffmpeg,
      args: ['-y', '-loglevel', 'error', '-i', current, '-af', filter, '-ar', String(MIX_SAMPLE_RATE), '-ac', String(MIX_CHANNELS), target],
      roots: options.roots,
      timeoutMs: 300_000,
    })
    if (apply.code !== 0 || !existsSync(target)) {
      if (produced) rmSync(produced, { force: true })
      return { file: current, normalized: false, error: tail(apply.stderr, 300) }
    }
    if (produced) rmSync(produced, { force: true })
    produced = target
    current = target
  }

  if (!produced) return { file, normalized: false, error: '没有产出归一结果' }
  renameSync(produced, outFile)
  return { file: outFile, normalized: true, measured }
}

/**
 * 用 ebur128 量成片响度与真峰（QC 用）。
 * @param {string} file
 * @param {{ffmpeg?: string, roots?: any}} [options]
 */
export async function measureLoudness(file, options = {}) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const result = await runProcess({
    file: ffmpeg,
    args: ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
    roots: options.roots,
    timeoutMs: 300_000,
  })
  const text = `${result.stderr}`
  // ebur128 会逐帧打印 I/Peak，最后才是总结；必须取**最后一个**，
  // 否则开头那段静音会读出 −70 LUFS（W5 首次实测踩到这个坑）。
  const integrated = [...text.matchAll(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g)].at(-1)
  const peak = [...text.matchAll(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/g)].at(-1)
  return {
    integratedLufs: integrated ? Number(integrated[1]) : null,
    truePeakDbfs: peak ? Number(peak[1]) : null,
  }
}

/** 从 loudnorm 的输出里抠 JSON。 */
export function extractLoudnormJson(stderr) {
  const match = /\{[^{}]*"input_i"[^{}]*\}/.exec(String(stderr ?? ''))
  if (!match) return null
  try {
    return JSON.parse(match[0])
  } catch {
    return null
  }
}

function basenameNoExt(file) {
  const name = file.split(/[\\/]/).pop() ?? 'audio'
  return name.replace(/\.[^.]+$/, '')
}

function tail(text, length) {
  const value = String(text ?? '')
  return value.length <= length ? value : value.slice(value.length - length)
}
