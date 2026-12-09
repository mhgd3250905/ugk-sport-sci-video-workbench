/**
 * 配音（阶段 6）：把每句文案合成成 wav，并量出每句的真实时长。
 *
 * 实现口径照 HANDBOOK 0.1 固定规格：
 *  - 中文 `zh-CN-YunjianNeural` 语速 +6% 音调 −2Hz；英文 `en-US-AndrewNeural` +4% / +0Hz；
 *  - 命令统一 `python -m edge_tts`（本机没有 `edge-tts` 可执行文件，第 0 阶段实测）；
 *  - edge-tts 输出 mp3，这里再用 ffmpeg 转成 48 kHz 单声道 wav，方便后面混音与波形。
 *
 * 每句产物：`stages/voice/vNNN/voice/zh/<NN>-<key>.wav`，外加一份 `voice.json` 清单
 * （含每句时长、文本 hash、音色参数），时间线阶段直接读它，不再重复量。
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readJson, writeJson } from './atomic.js'
import { runProcess } from './exec.js'
import { readCopy } from './copy.js'
import { createVersion, currentVersionDir } from './versions.js'
import { formatShanghaiShort } from './time.js'

/** 词边界辅助脚本的绝对路径（随本模块一起分发）。 */
const WORDS_SCRIPT = fileURLToPath(new URL('../scripts/edge_words.py', import.meta.url))

/** 音色与语速（改默认值要同步 HANDBOOK 0.1）。 */
export const VOICE_PRESETS = Object.freeze({
  zh: { voice: 'zh-CN-YunjianNeural', rate: '+6%', pitch: '-2Hz', lang: 'zh' },
  en: { voice: 'en-US-AndrewNeural', rate: '+4%', pitch: '+0Hz', lang: 'en' },
})

/** 默认每句之间的自然停顿（秒）：HANDBOOK 是 0.35，tighten 之后压到 0.26。 */
export const DEFAULT_PAUSE = 0.35

/**
 * 造一个配音计划（不落盘、不跑网络）：谁要合成、合成到哪、文本 hash 是多少。
 * @param {import('./project.js').Project} project
 * @param {{lang?: string, voice?: string, rate?: string, pitch?: string}} [options]
 */
export function planVoice(project, options = {}) {
  const lang = options.lang ?? 'zh'
  const preset = VOICE_PRESETS[lang] ?? VOICE_PRESETS.zh
  const copy = readCopy(project, { lang })
  const existing = readVoice(project, { lang })

  /** 已合成的按 key 建索引，用于判断"要不要重配"。 */
  const done = new Map((existing?.lines ?? []).map((line) => [line.key, line]))

  const lines = copy.lines.map((line, index) => {
    const text = cleanSpokenText(line.text)
    // 逐句语速/音高（口径 A1）：lines.json 里给了就覆盖默认值，并且算进 hash —— 改了也要重配
    const lineRate = line.rate ?? options.rate ?? preset.rate
    const linePitch = line.pitch ?? options.pitch ?? preset.pitch
    const hash = textHash(`${text}|${lineRate}|${linePitch}`)
    const fileName = `${String(index + 1).padStart(2, '0')}-${line.key}.wav`
    const previous = done.get(line.key)
    const silent = typeof line.silent === 'number' && line.silent > 0
    // 按模板新建的骨架行：正文还没填 → 不配音、不进时间线（Hark 2026-12-08）
    const empty = !silent && text.trim() === ''
    // 旧清单可能只有 text 没有 hash：退化成按文本比较，别让老版本全部重配
    const sameText = previous
      ? previous.hash
        ? previous.hash === hash
        : String(previous.text ?? '') === text
      : false
    return {
      index: index + 1,
      key: line.key,
      silent: silent ? line.silent : null,
      text,
      hash,
      rate: lineRate,
      pitch: linePitch,
      fileName,
      needRender: !silent && !empty && (!sameText || !previous.fileExists),
      durationSeconds: silent ? line.silent : empty ? 0 : sameText ? previous.durationSeconds : null,
      status: silent ? 'silent' : empty ? 'empty' : sameText && previous.fileExists ? 'ready' : 'pending',
    }
  })

  return {
    lang,
    voice: options.voice ?? preset.voice,
    rate: options.rate ?? preset.rate,
    pitch: options.pitch ?? preset.pitch,
    lines,
    todo: lines.filter((line) => line.needRender && line.status !== 'empty'),
    totalSeconds: round3(lines.reduce((sum, line) => sum + (line.durationSeconds ?? 0), 0)),
  }
}

/**
 * 合成所有待配的句子，写成一个新版本。
 *
 * @param {import('./project.js').Project} project
 * @param {object} options
 * @param {string} [options.lang]
 * @param {string} [options.python]  python 可执行文件（设置页可配）
 * @param {string} [options.ffmpeg]  ffmpeg 可执行文件
 * @param {ReturnType<import('./env.js').resolveRoots>} [options.roots]
 * @param {(line: {key: string, index: number}, progress: {done: number, total: number}) => void} [options.onProgress]
 * @param {AbortSignal} [options.signal]
 * @param {number} [options.timeoutMs] 每句的超时
 * @param {string[]} [options.keys]     只处理这几句（其余复用旧音频；没有旧音频的仍会补配）
 * @param {boolean} [options.force]     强制重配（即使文本没变）
 */
export async function synthesizeVoice(project, options = {}) {
  const lang = options.lang ?? 'zh'
  const plan = planVoice(project, { ...options, lang })
  const python = options.python ?? 'python'
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const timeoutMs = options.timeoutMs ?? 120_000
  const force = Boolean(options.force)
  const keyFilter = Array.isArray(options.keys) && options.keys.length > 0 ? new Set(options.keys) : null

  /** 本版要真正跑 TTS 的句子：key 过滤 / 强制重配；没旧音频的无论怎样都补配。 */
  const targets = new Set(
    plan.lines
      .filter((line) => {
        if (line.silent) return false
        const selected = keyFilter ? keyFilter.has(line.key) : true
        return selected && (force || line.needRender)
      })
      .map((line) => line.key),
  )
  // 兜底：key 过滤时，若某句根本没有旧音频，也要补上，否则这一版会缺句
  for (const line of plan.lines) {
    if (line.silent) continue
    if (line.status === 'empty') continue
    if (keyFilter && !keyFilter.has(line.key)) continue
    if (line.durationSeconds === null || line.status === 'pending') targets.add(line.key)
  }
  // 文本已改但没被选中的句子不能「复用旧音频」：那样清单写新文字、音频却是旧的，之后 hash 对上就再也不会重配
  // （开哥 2026-12-09 22:52：单句重配后听着还是旧文字）。一律一起重配。
  for (const line of plan.lines) {
    if (line.silent || line.status === 'empty') continue
    if (line.needRender) targets.add(line.key)
  }
  const total = targets.size

  /** 每句的产物先写到临时目录，全部成功后再一次性落成版本，避免半成品。 */
  const created = await createVersion(
    project,
    'voice',
    async (dir) => {
      const voiceDir = join(dir, 'voice', plan.lang)
      mkdirSync(voiceDir, { recursive: true })

      /** @type {Record<string, any>[]} */
      const manifestLines = []
      let done = 0
      for (const line of plan.lines) {
        if (line.status === 'empty') {
          // 空骨架行（正文未填）：不配音、不进时间线
          manifestLines.push({ ...line, file: null, fileExists: false, status: 'empty' })
          continue
        }
        if (line.silent) {
          manifestLines.push({ ...line, file: null, fileExists: false, status: 'silent' })
          continue
        }
        // 已经合成过且文本没变：直接复用旧文件（跨版本复制，保证新版本自包含）
        const previous = findPreviousFile(project, lang, line.fileName)
        const reuse = Boolean(previous) && !targets.has(line.key)
        if (reuse) {
          copyFileSync(previous, join(voiceDir, line.fileName))
          manifestLines.push({
            ...line,
            file: join('voice', plan.lang, line.fileName),
            fileExists: true,
            status: 'ready',
            durationSeconds: line.durationSeconds ?? (await probeDuration(ffmpeg, previous)),
          })
          done += 1
          options.onProgress?.(line, { done, total })
          continue
        }

        // 开始合成这一句（界面据此让这一条走 loading，开哥 2026-12-09 21:53）
        options.onStart?.(line, { done, total })
        const mp3 = join(voiceDir, `${line.index}-${line.key}.mp3`)
        const wav = join(voiceDir, line.fileName)
        const wordsFile = join(voiceDir, `${line.index}-${line.key}.words.json`)
        // 一次调用同时拿音频 + 时间边界（见 scripts/edge_words.py 里的精度说明）
        const tts = await runProcess({
          file: python,
          args: [
            WORDS_SCRIPT,
            '--text',
            line.text,
            '--voice',
            plan.voice,
            '--rate',
            line.rate ?? plan.rate,
            '--pitch',
            line.pitch ?? plan.pitch,
            '--media',
            mp3,
            '--words',
            wordsFile,
          ],
          cwd: project.dir,
          roots: options.roots,
          timeoutMs,
          signal: options.signal,
        })
        if (tts.code !== 0 || !existsSync(mp3)) {
          throw new Error(`第 ${line.index} 句配音失败（${line.key}）：${tail(tts.stderr || tts.stdout, 300)}`)
        }
        const convert = await runProcess({
          file: ffmpeg,
          args: ['-y', '-loglevel', 'error', '-i', mp3, '-ar', '48000', '-ac', '1', wav],
          cwd: project.dir,
          roots: options.roots,
          timeoutMs,
          signal: options.signal,
        })
        if (convert.code !== 0 || !existsSync(wav)) {
          throw new Error(`第 ${line.index} 句转 wav 失败（${line.key}）：${tail(convert.stderr, 300)}`)
        }
        try {
          rmSync(mp3)
        } catch {
          /* 留着也无妨 */
        }
        const durationSeconds = await probeDuration(ffmpeg, wav)
        manifestLines.push({
          ...line,
          file: join('voice', plan.lang, line.fileName),
          words: existsSync(wordsFile) ? join('voice', plan.lang, `${line.index}-${line.key}.words.json`) : null,
          fileExists: true,
          status: 'ready',
          durationSeconds,
        })
        done += 1
        options.onProgress?.(line, { done, total })
      }

      writeJson(join(dir, 'voice.json'), {
        schema: 1,
        lang: plan.lang,
        voice: plan.voice,
        rate: plan.rate,
        pitch: plan.pitch,
        createdAt: formatShanghaiShort(),
        lines: manifestLines,
        totalSeconds: round3(
          manifestLines.reduce((sum, line) => sum + (line.durationSeconds ?? 0), 0),
        ),
      })
    },
    { note: `配音 ${total} 句（${plan.voice}）` },
  )

  project.completeStage('voice')
  project.recordHistory({
    action: 'run',
    stage: 'voice',
    version: created.id,
    note: `合成 ${total} 句 / 复用 ${plan.lines.length - total} 句`,
  })
  project.save()

  return { version: created.id, ...readVoice(project, { lang }) }
}

/**
 * 读当前配音版本。
 * @param {import('./project.js').Project} project
 * @param {{lang?: string}} [options]
 */
export function readVoice(project, options = {}) {
  const lang = options.lang ?? 'zh'
  const dir = currentVersionDir(project, 'voice')
  if (!dir) return { version: null, lang, voice: null, lines: [], totalSeconds: 0, complete: false }
  const manifest = readJson(join(dir, 'voice.json'), null)
  if (!manifest) return { version: null, lang, voice: null, lines: [], totalSeconds: 0, complete: false }

  const lines = (manifest.lines ?? []).map((line) => ({
    ...line,
    fileExists: typeof line.file === 'string' && existsSync(join(dir, line.file)),
  }))
  const spoken = lines.filter((line) => !line.silent)
  return {
    version: project.stage('voice').version,
    lang,
    voice: manifest.voice ?? null,
    rate: manifest.rate ?? null,
    pitch: manifest.pitch ?? null,
    lines,
    totalSeconds: round3(lines.reduce((sum, line) => sum + (line.durationSeconds ?? 0), 0)),
    complete: spoken.every((line) => line.fileExists),
    dir,
  }
}

/**
 * 取某句音频的绝对路径（给预览/波形用）。
 * @param {import('./project.js').Project} project
 * @param {string} key
 * @param {{lang?: string}} [options]
 */
export function voiceFileOf(project, key, options = {}) {
  const voice = readVoice(project, options)
  const line = voice.lines.find((item) => item.key === key)
  if (!line || !line.file || !voice.dir) return null
  const file = join(voice.dir, line.file)
  return existsSync(file) ? file : null
}

// ── WAV 波形 ──────────────────────────────────────────────────────────────

/**
 * 把 wav 压成 N 个峰值的数组（0..1），给时间线画波形。
 * 只支持 PCM 16-bit（我们自己的产物就是 48k mono s16）。
 * @param {string} file
 * @param {number} [buckets]
 */
export function computePeaks(file, buckets = 240) {
  const buffer = readFileSyncBinary(file)
  if (!buffer) return []
  const parsed = parseWav(buffer)
  if (!parsed) return []
  const { data, sampleRate, channels, bitsPerSample } = parsed
  if (bitsPerSample !== 16) return []
  const frameCount = Math.floor(data.length / (2 * channels))
  if (frameCount === 0) return []
  const perBucket = Math.max(1, Math.floor(frameCount / buckets))
  /** @type {number[]} */
  const peaks = []
  for (let bucket = 0; bucket < buckets; bucket += 1) {
    const start = bucket * perBucket
    if (start >= frameCount) break
    const end = Math.min(frameCount, start + perBucket)
    let peak = 0
    for (let frame = start; frame < end; frame += 1) {
      for (let channel = 0; channel < channels; channel += 1) {
        const offset = (frame * channels + channel) * 2
        const value = data.readInt16LE(offset) / 32768
        const abs = Math.abs(value)
        if (abs > peak) peak = abs
      }
    }
    peaks.push(Math.round(peak * 1000) / 1000)
  }
  void sampleRate
  return peaks
}

/** @param {Buffer} buffer */
function parseWav(buffer) {
  if (buffer.length < 44 || buffer.toString('ascii', 0, 4) !== 'RIFF') return null
  let offset = 12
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
      if (!format) return null
      return { ...format, data: buffer.subarray(body, Math.min(buffer.length, body + size)) }
    }
    offset = body + size + (size % 2)
  }
  return null
}

// ── 内部 ──────────────────────────────────────────────────────────────────

/** 去掉字幕切点/画面节拍标记，得到真正要读的文本。 */
export function cleanSpokenText(text) {
  return String(text ?? '')
    .replace(/[|^]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function textHash(text) {
  return createHash('sha1').update(String(text)).digest('hex').slice(0, 12)
}

/** 在历史版本里找同名音频（文本没变就复用，避免重复花 TTS 时间）。 */
function findPreviousFile(project, lang, fileName) {
  const root = join(project.dir, 'stages', 'voice')
  if (!existsSync(root)) return null
  const versions = readdirSync(root)
    .filter((name) => /^v\d{3}$/.test(name) && statSync(join(root, name)).isDirectory())
    .sort()
    .reverse()
  for (const version of versions) {
    const candidate = join(root, version, 'voice', lang, fileName)
    if (existsSync(candidate)) return candidate
  }
  return null
}

/** 用 ffprobe 量时长（ffmpeg 同目录）。 */
async function probeDuration(ffmpeg, file) {
  const probe = ffmpeg.replace(/ffmpeg(\.exe)?$/i, 'ffprobe$1')
  const result = await runProcess({
    file: probe,
    args: ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file],
    timeoutMs: 30000,
  })
  const value = Number(String(result.stdout).trim())
  return Number.isFinite(value) ? Math.round(value * 1000) / 1000 : 0
}

function readFileSyncBinary(file) {
  try {
    return readFileSync(file)
  } catch {
    return null
  }
}

function round3(value) {
  return Math.round(value * 1000) / 1000
}

function tail(text, length) {
  const value = String(text ?? '')
  return value.length <= length ? value : value.slice(value.length - length)
}
