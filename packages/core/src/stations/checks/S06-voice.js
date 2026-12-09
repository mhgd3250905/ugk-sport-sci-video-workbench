/**
 * W9 工位检查器：S06-voice（配音，自动站）。
 *
 * 逐条实现 `stations/S06-voice/STATION.md` §7.1 的机器检查：
 *  upstream-final / complete / raw-complete / voice-fixed / rate-rule /
 *  words-match / words-monotonic / tightened / cap / unchanged-md5 /
 *  changed-md5 / backup / tag。
 *
 * 口径：
 *  - 自动站：真实产物在项目 `src/voice/zh`、`src/voice/zh-raw`、`src/lines/zh.json`、
 *    `voice-report.json`；也兼容 core 老结构 `stages/voice/<v>/voice.json`（readVoice）。
 *  - md5/raw/backup 只在「有上一版」时比较；第一次配音直接通过并说明。
 *  - wav 时长/采样率从 WAV 头读（纯 Node，不依赖 ffprobe）；raw mp3 时长优先用
 *    voice-report 的 rawDur，缺了才 ffprobe。
 *  - words-match 卡里写明「警告，不拦」→ 用 warn（ok=true）。
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { readJson } from '../../atomic.js'
import { runProcess } from '../../exec.js'
import { readVoice } from '../../voice.js'
import { applyLevels, fail, pass, readOut, summarize, upstreamJson, warn } from './_shared.js'

export const stationId = 'S06-voice'

const VOICE_DEF = { name: 'zh-CN-YunjianNeural', rate: '+6%', pitch: '-2Hz' }
const DEFAULT_RATE = '+6%'
const SENTENCE_TOLERANCE = 0.051

function textOf(file) {
  try {
    return existsSync(file) ? readFileSync(file, 'utf8') : null
  } catch {
    return null
  }
}

function readFirstJson(files) {
  for (const file of files) {
    if (!file) continue
    const doc = readJson(file, null)
    if (doc) return doc
  }
  return null
}

function firstExisting(files) {
  return files.find((file) => file && existsSync(file)) ?? null
}

function listDir(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
}

function pad(index) {
  return String(index).padStart(2, '0')
}

/** 解析 WAV 头（PCM 16-bit，兼容 WAVE_FORMAT_EXTENSIBLE）。 */
function parseWav(file) {
  try {
    const buffer = readFileSync(file)
    if (buffer.length < 44 || buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
      return null
    }
    let offset = 12
    let format = null
    let data = null
    while (offset + 8 <= buffer.length) {
      const id = buffer.toString('ascii', offset, offset + 4)
      const size = buffer.readUInt32LE(offset + 4)
      const body = offset + 8
      if (id === 'fmt ') {
        const code = buffer.readUInt16LE(body)
        format = {
          code,
          channels: buffer.readUInt16LE(body + 2),
          sampleRate: buffer.readUInt32LE(body + 4),
          bitsPerSample: buffer.readUInt16LE(body + 14),
        }
      } else if (id === 'data') {
        data = buffer.subarray(body, Math.min(buffer.length, body + size))
      }
      offset = body + size + (size % 2)
    }
    if (!format || !data) return null
    const bytesPerFrame = Math.max(1, (format.bitsPerSample / 8) * format.channels)
    const frames = Math.floor(data.length / bytesPerFrame)
    return {
      ...format,
      data,
      duration: format.sampleRate > 0 ? frames / format.sampleRate : 0,
      frames,
      md5: createHash('md5').update(buffer).digest('hex'),
    }
  } catch {
    return null
  }
}

/** 句内静音段（−38 dBFS、≥0.1 s）的最大内部时长（秒）；非 PCM16 返回 null。 */
function maxInternalSilence(wav) {
  if (!wav || wav.bitsPerSample !== 16 || !Buffer.isBuffer(wav.data)) return null
  const channels = Math.max(1, wav.channels)
  const frameCount = Math.floor(wav.data.length / (2 * channels))
  if (frameCount === 0) return null
  const threshold = 32768 * Math.pow(10, -38 / 20)
  const minRun = Math.max(1, Math.ceil(0.1 * wav.sampleRate))
  const runs = []
  let runStart = -1
  for (let frame = 0; frame < frameCount; frame += 1) {
    let peak = 0
    for (let channel = 0; channel < channels; channel += 1) {
      const value = Math.abs(wav.data.readInt16LE((frame * channels + channel) * 2))
      if (value > peak) peak = value
    }
    const silent = peak < threshold
    if (silent && runStart === -1) runStart = frame
    if (!silent && runStart !== -1) {
      runs.push({ start: runStart, end: frame })
      runStart = -1
    }
  }
  if (runStart !== -1) runs.push({ start: runStart, end: frameCount })
  let maxInternal = 0
  for (const run of runs) {
    const isLeading = run.start === 0
    const isTrailing = run.end >= frameCount
    if (isLeading || isTrailing) continue
    const length = (run.end - run.start) / wav.sampleRate
    if (run.end - run.start >= minRun && length > maxInternal) maxInternal = length
  }
  return maxInternal
}

function stripForCompare(text) {
  return String(text ?? '')
    .replace(/[|^]/g, '')
    .replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '')
    .toLowerCase()
}

function readWords(file) {
  const doc = readJson(file, null)
  const list = Array.isArray(doc) ? doc : Array.isArray(doc?.words) ? doc.words : null
  if (!list) return null
  return list
    .map((item) => ({
      text: String(item?.text ?? item?.word ?? ''),
      t0: Number(item?.t0),
      t1: Number(item?.t1),
    }))
    .filter((item) => item.text.length > 0)
}

async function probeMp3Duration(file) {
  try {
    const result = await runProcess({
      file: 'ffprobe',
      args: ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file],
      timeoutMs: 5000,
    })
    const value = Number(String(result.stdout).trim())
    return Number.isFinite(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

export async function runChecks(ctx) {
  const results = []
  let coreVoice = { version: null, voice: null, rate: null, pitch: null, lines: [], dir: null }
  try {
    coreVoice = readVoice(ctx.project)
  } catch {
    /* 没有 core voice 阶段：按卡结构读 */
  }

  const srcRoot = join(ctx.project.dir, 'src')
  const report = readFirstJson([
    join(ctx.versionDir, 'voice-report.json'),
    join(srcRoot, 'voice-report.json'),
    join(ctx.project.dir, 'voice-report.json'),
  ])
  const cardVoiceDir = firstExisting([join(srcRoot, 'voice', 'zh'), join(ctx.project.dir, 'voice', 'zh')])
  const cardLayout = Boolean(cardVoiceDir || report)
  const voiceRoot = cardLayout ? dirname(cardVoiceDir ?? join(srcRoot, 'voice', 'zh')) : (coreVoice.dir ? join(coreVoice.dir, 'voice') : null)
  const voiceDir = cardLayout ? cardVoiceDir : (coreVoice.dir ? join(coreVoice.dir, 'voice', 'zh') : null)
  const rawDir = cardLayout ? firstExisting([join(srcRoot, 'voice', 'zh-raw'), join(ctx.project.dir, 'voice', 'zh-raw')]) : null

  const linesDoc = readFirstJson([join(srcRoot, 'lines', 'zh.json'), join(ctx.project.dir, 'lines', 'zh.json')])
  const lines = Array.isArray(linesDoc) ? linesDoc : Array.isArray(linesDoc?.lines) ? linesDoc.lines : null
  const timing = readFirstJson([
    join(ctx.versionDir, 'timing.json'),
    join(ctx.project.dir, 'timing.json'),
    join(srcRoot, 'timing.json'),
  ])

  // ── upstream-final（S02 已定稿才许配音）─────────────────────────────────
  const s02 = ctx.state?.stations?.['S02-script']
  if (!s02) {
    results.push(fail('upstream-final', 'state 里没有 S02-script 记录，无法确认口播已定稿', '先让 S02-script 定稿通过再配音'))
  } else if (String(s02.status ?? '') !== 'passed') {
    results.push(
      fail(
        'upstream-final',
        `S02 状态是「${s02.status}」不是「通过」，口播没定稿，不许配音`,
        '等开哥在界面点「定稿」后再跑 S06',
      ),
    )
  } else {
    results.push(pass('upstream-final', 'S02 口播已定稿'))
  }

  // ── 期望的句子表（lines/zh.json > voice-report.lines > core voice.json）──
  const layout = cardLayout ? 'card' : 'core'
  let entries = []
  let entrySource = ''
  if (lines) {
    entrySource = 'lines/zh.json'
    entries = lines.map((line, index) => ({
      index,
      key: String(line?.key ?? ''),
      text: String(line?.text ?? ''),
      silent: Number(line?.silent) > 0,
      silentSeconds: Number(line?.silent) || 0,
      rate: line?.rate ?? null,
    }))
  } else if (Array.isArray(report?.lines)) {
    entrySource = 'voice-report.json'
    entries = report.lines.map((line, index) => ({
      index: Number.isFinite(Number(line?.index)) ? Number(line.index) : index,
      key: String(line?.key ?? ''),
      text: '',
      silent: Number(line?.silent) > 0,
      silentSeconds: Number(line?.silent) || 0,
      rate: line?.rate ?? null,
      file: typeof line?.file === 'string' ? basename(line.file) : null,
      dur: Number(line?.dur),
      rawDur: Number(line?.rawDur),
      md5: typeof line?.md5 === 'string' ? line.md5 : null,
      prevMd5: typeof line?.prevMd5 === 'string' ? line.prevMd5 : null,
      changed: Boolean(line?.changed),
    }))
  } else if (coreVoice.lines.length) {
    entrySource = 'stages/voice/voice.json'
    entries = coreVoice.lines.map((line, index) => ({
      index: Number.isFinite(Number(line?.index)) ? Number(line.index) - 1 : index,
      key: String(line?.key ?? ''),
      text: String(line?.text ?? ''),
      silent: Number(line?.silent) > 0,
      silentSeconds: Number(line?.silent) || 0,
      rate: line?.rate ?? null,
      file: typeof line?.file === 'string' ? basename(line.file) : null,
      words: typeof line?.words === 'string' ? basename(line.words) : null,
      dur: Number(line?.durationSeconds),
      md5: null,
    }))
  }

  // report 里的 dur/md5/rawDur 补全（lines 优先但对账用 report）
  if (Array.isArray(report?.lines)) {
    const byKey = new Map(report.lines.map((line) => [String(line?.key ?? ''), line]))
    entries = entries.map((entry) => {
      const line = byKey.get(entry.key)
      if (!line) return entry
      return {
        ...entry,
        rate: entry.rate ?? line.rate ?? null,
        file: entry.file ?? (typeof line.file === 'string' ? basename(line.file) : null),
        dur: Number.isFinite(entry.dur) ? entry.dur : Number(line.dur),
        rawDur: Number.isFinite(entry.rawDur) ? entry.rawDur : Number(line.rawDur),
        md5: entry.md5 ?? (typeof line.md5 === 'string' ? line.md5 : null),
        prevMd5: entry.prevMd5 ?? (typeof line.prevMd5 === 'string' ? line.prevMd5 : null),
        changed: entry.changed ?? Boolean(line.changed),
      }
    })
  }

  const fileNameOf = (entry) => {
    if (entry.file) return entry.file
    const number = layout === 'core' ? pad(entry.index + 1) : pad(entry.index)
    return `${number}-${entry.key}.wav`
  }
  const wordsNameOf = (entry) => {
    if (entry.words && entry.words.endsWith('.words.json')) return entry.words
    return `${fileNameOf(entry).replace(/\.wav$/i, '')}.words.json`
  }

  const wavNames = voiceDir ? new Set(listDir(voiceDir).filter((item) => item.isFile() && item.name.endsWith('.wav')).map((item) => item.name)) : new Set()
  const wordsNames = voiceDir
    ? new Set(listDir(voiceDir).filter((item) => item.isFile() && item.name.endsWith('.words.json')).map((item) => item.name))
    : new Set()
  const wavPathOf = (entry) => (voiceDir ? join(voiceDir, fileNameOf(entry)) : null)
  const wordsPathOf = (entry) => (voiceDir ? join(voiceDir, wordsNameOf(entry)) : null)
  const spokenEntries = entries.filter((entry) => !entry.silent)

  // ── complete ────────────────────────────────────────────────────────────
  if (entries.length === 0) {
    results.push(
      fail(
        'complete',
        '没有可核对的配音句（lines/zh.json、voice-report.json、stages/voice 都没有）',
        '先跑配音（vwb voice / voice.py zh + tighten.py zh 0.26）再交件',
      ),
    )
  } else {
    const problems = []
    for (const entry of entries) {
      if (entry.silent) {
        const name = fileNameOf(entry)
        if (wavNames.has(name)) problems.push(`${entry.key}(silent 句不该有 ${name})`)
        continue
      }
      const wavName = fileNameOf(entry)
      const wordsName = wordsNameOf(entry)
      if (!wavNames.has(wavName)) problems.push(`缺 ${wavName}`)
      if (wordsNames.size > 0 || cardLayout) {
        if (!wordsNames.has(wordsName)) problems.push(`缺 ${wordsName}`)
      }
    }
    const expectedWav = new Set(spokenEntries.map((entry) => fileNameOf(entry)))
    const expectedWords = new Set(spokenEntries.map((entry) => wordsNameOf(entry)))
    for (const name of wavNames) if (!expectedWav.has(name)) problems.push(`多出 ${name}`)
    for (const name of wordsNames) if (!expectedWords.has(name)) problems.push(`多出 ${name}`)
    const wordsWarnOnly = !cardLayout && wordsNames.size === 0
    if (wordsWarnOnly) {
      results.push(
        warn(
          'complete',
          `wav 都在，但没有 .words.json（工作台 voice.js 现在不写词边界；S07 会退回按字数平分）`,
          '补词边界（scripts/edge_words.py）或先接受 S07 的退化为 warn',
        ),
      )
      results.push(warn('raw-complete', 'core 老结构没有 voice/zh-raw（原始 mp3），跳过 raw 核对'))
    } else if (problems.length === 0) {
      results.push(pass('complete', `${spokenEntries.length} 句 wav + words 一一对应（${entrySource}）`))
    } else {
      results.push(
        fail('complete', `配音文件对不上：${problems.slice(0, 6).join('、')}`, '缺/多 <NN-key>：按 lines/zh.json 序号补跑配音'),
      )
    }
  }

  // ── raw-complete ────────────────────────────────────────────────────────
  if (entries.length > 0 && cardLayout) {
    if (!rawDir) {
      results.push(fail('raw-complete', '没有 src/voice/zh-raw（tighten 的源 mp3）', '跑 voice.py zh 生成 raw，再 tighten.py zh 0.26'))
    } else {
      const dirEntries = listDir(rawDir)
      const subdirs = dirEntries.filter((item) => item.isDirectory()).map((item) => item.name)
      const mp3s = new Set(dirEntries.filter((item) => item.isFile() && item.name.endsWith('.mp3')).map((item) => item.name))
      const rawsWords = new Set(dirEntries.filter((item) => item.isFile() && item.name.endsWith('.words.json')).map((item) => item.name))
      const problems = []
      if (subdirs.length) problems.push(`raw 里有子目录 ${subdirs.slice(0, 3).join('/')}（备份放错位置）`)
      for (const entry of spokenEntries) {
        const base = fileNameOf(entry).replace(/\.wav$/i, '')
        const mp3 = `${base}.mp3`
        if (!mp3s.has(mp3)) problems.push(`缺 ${mp3}`)
        const words = `${base}.words.json`
        if (!rawsWords.has(words)) problems.push(`缺 ${words}`)
      }
      const expected = new Set(spokenEntries.map((entry) => `${fileNameOf(entry).replace(/\.wav$/i, '')}.mp3`))
      for (const name of mp3s) if (!expected.has(name)) problems.push(`多出 ${name}（备份不能放 raw 顶层）`)
      results.push(
        problems.length === 0
          ? pass('raw-complete', `raw ${spokenEntries.length} 句 mp3 + words 一一对应，没有多余文件`)
          : fail('raw-complete', `raw 不对：${problems.slice(0, 6).join('、')}`, 'raw 里每个非 silent 句恰好一个 NN-key.mp3 + .words.json；备份放 zh-vN/ 不许放 raw'),
      )
    }
  } else if (entries.length > 0 && !cardLayout) {
    if (!results.some((item) => item.id === 'raw-complete')) {
      results.push(warn('raw-complete', 'core 老结构没有 voice/zh-raw（原始 mp3），跳过 raw 核对'))
    }
  }

  // ── voice-fixed ─────────────────────────────────────────────────────────
  const voicePyPath = firstExisting([join(srcRoot, 'voice.py'), join(ctx.project.dir, 'voice.py')])
  let defVoice = null
  if (voicePyPath) {
    try {
      const code = fsReadFileSync(voicePyPath, 'utf8')
      const m = /DEF\s*=\s*\{[\s\S]*?'zh'\s*:\s*\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]/.exec(code)
      if (m) defVoice = { name: m[1], rate: m[2], pitch: m[3] }
    } catch {
      defVoice = null
    }
  }
  const voice = defVoice ?? report?.voice ??
    (coreVoice.voice ? { name: coreVoice.voice, rate: coreVoice.rate, pitch: coreVoice.pitch } : null)
  if (!voice) {
    results.push(warn('voice-fixed', '找不到声线参数（voice-report.voice / voice.json 都没有），跳过'))
  } else {
    const mismatched = []
    if (String(voice.name ?? '') !== VOICE_DEF.name) mismatched.push(`声线 ${voice.name}`)
    if (String(voice.rate ?? '') !== VOICE_DEF.rate) mismatched.push(`语速 ${voice.rate}`)
    if (String(voice.pitch ?? '') !== VOICE_DEF.pitch) mismatched.push(`音调 ${voice.pitch}`)
    results.push(
      mismatched.length === 0
        ? pass('voice-fixed', `声线 ${VOICE_DEF.name} / ${VOICE_DEF.rate} / ${VOICE_DEF.pitch}`)
        : fail('voice-fixed', `声线参数被改：${mismatched.join('、')}`, '声线/语速/音调不许改（zh-CN-YunjianNeural +6% -2Hz）'),
    )
  }

  // ── rate-rule ───────────────────────────────────────────────────────────
  const style = String(
    upstreamJson(ctx, 'S01-brief', 'brief.json')?.style ??
      readOut(ctx, 'brief.json')?.style ??
      '',
  )
  const bargainStyle = style.includes('甩卖')
  // 只有 lines/zh.json 里显式写的逐句 rate 才算逐句违规；voice-report 回显的默认 +6% 不算
  const explicitRateKeys = new Set()
  for (const line of linesDoc?.lines ?? []) {
    if (line && line.key && line.rate !== undefined && line.rate !== null && String(line.rate).trim() !== '') explicitRateKeys.add(line.key)
  }
  const defRate = String(defVoice?.rate ?? DEFAULT_RATE)
  const reportRate = String(report?.voice?.rate ?? DEFAULT_RATE)
  const rateProblems = []
  if (defRate !== DEFAULT_RATE) rateProblems.push(`voice.py DEF 语速 ${defRate}`)
  else if (reportRate !== DEFAULT_RATE) rateProblems.push(`voice-report 语速 ${reportRate}`)
  for (const entry of entries) {
    if (entry.silent) continue
    if (!explicitRateKeys.has(entry.key)) continue
    const explicitRate = entry.rate == null ? null : String(entry.rate)
    if (!explicitRate) continue
    if (entry.key === 'tag' && explicitRate === '+22%') continue
    if (bargainStyle && ['+12%', '+22%'].includes(explicitRate)) continue
    rateProblems.push(`${entry.key}(${explicitRate})`)
  }
  results.push(
    rateProblems.length === 0
      ? pass('rate-rule', bargainStyle ? '逐句 rate 符合甩卖腔规则' : '没有默认以外的逐句 rate')
      : fail(
          'rate-rule',
          `逐句 rate 违规：${rateProblems.slice(0, 6).join('、')}`,
          bargainStyle ? '甩卖腔只允许 +12%/+22%，tag +22%' : '去掉逐句 rate（只有 tag +22% 例外）',
        ),
  )

  // ── words-match / words-monotonic ───────────────────────────────────────
  const wavCache = new Map()
  const readWavOf = (file) => {
    if (!file) return null
    if (wavCache.has(file)) return wavCache.get(file)
    const parsed = parseWav(file)
    wavCache.set(file, parsed)
    return parsed
  }
  const wordsMismatch = []
  const wordsProblems = []
  let wordsChecked = 0
  for (const entry of spokenEntries) {
    const wordsFile = wordsPathOf(entry)
    if (!wordsFile || !existsSync(wordsFile)) continue
    const words = readWords(wordsFile)
    if (!words) {
      wordsProblems.push(`${entry.key}(${wordsNameOf(entry)} 不是 words 数组)`)
      continue
    }
    wordsChecked += 1
    const wav = readWavOf(wavPathOf(entry))
    const expectedText = entry.text ? stripForCompare(entry.text) : ''
    const actualText = stripForCompare(words.map((item) => item.text).join(''))
    if (expectedText && expectedText !== actualText) {
      wordsMismatch.push(`${entry.key}`)
    }
    let previous = -Infinity
    let bad = false
    for (const word of words) {
      if (!(Number.isFinite(word.t0) && Number.isFinite(word.t1))) bad = true
      else if (!(word.t0 > previous)) bad = true
      else if (!(word.t0 < word.t1)) bad = true
      if (bad) break
      previous = word.t0
    }
    const last = words[words.length - 1]
    const wavDuration = wav?.duration ?? entry.dur ?? null
    if (!bad && last && Number.isFinite(wavDuration) && !(last.t1 <= wavDuration + SENTENCE_TOLERANCE)) {
      bad = true
    }
    if (bad) wordsProblems.push(`${entry.key}`)
  }
  results.push(
    wordsChecked === 0
      ? warn('words-match', '没有 words.json（词边界），跳过逐字核对')
      : wordsMismatch.length === 0
        ? pass('words-match', `${wordsChecked} 句逐字拼接与 spoken 一致`)
        : warn(
            'words-match',
            `${wordsMismatch.length} 句逐字时间对不上：${wordsMismatch.slice(0, 5).join('、')}（S07 会退回按字数平分）`,
            '重配该句并重跑 tighten（此条只警告，不拦）',
          ),
  )
  results.push(
    wordsProblems.length === 0
      ? pass('words-monotonic', wordsChecked ? 't0 递增、t0<t1、末字 t1 ≤ wav 时长+0.05' : '没有 words.json（跳过）')
      : fail('words-monotonic', `词边界时间不对：${wordsProblems.slice(0, 6).join('、')}`, '重配该句（words.json 的 t0 必须递增且 t0<t1）'),
  )

  // ── tightened / cap ─────────────────────────────────────────────────────
  const tightenProblems = []
  const capProblems = []
  let tightenChecked = 0
  let capChecked = 0
  for (const entry of spokenEntries) {
    const wavFile = wavPathOf(entry)
    const wav = readWavOf(wavFile)
    if (!wav) {
      if (wavFile && !existsSync(wavFile)) continue // complete 已经报缺
      if (wavFile) tightenProblems.push(`${entry.key}(wav 头解析不了)`)
      continue
    }
    tightenChecked += 1
    const rawBase = `${fileNameOf(entry).replace(/\.wav$/i, '')}.mp3`
    const rawFile = rawDir ? join(rawDir, rawBase) : null
    let rawDur = Number(entry.rawDur)
    if (!Number.isFinite(rawDur) && rawFile && existsSync(rawFile)) {
      rawDur = await probeMp3Duration(rawFile)
    }
    if (Number.isFinite(rawDur) && rawDur > 0) {
      if (wav.duration > rawDur + 0.02 + 1e-6) {
        tightenProblems.push(`${entry.key}(wav ${wav.duration.toFixed(2)}s > raw ${rawDur.toFixed(2)}s)`)
      }
    } else if (cardLayout && rawFile) {
      tightenProblems.push(`${entry.key}(量不到 raw mp3 时长)`)
    }
    if (cardLayout) {
      if (wav.sampleRate !== 24000) tightenProblems.push(`${entry.key}(${wav.sampleRate}Hz ≠ 24000Hz)`)
      if (wav.channels !== 1) tightenProblems.push(`${entry.key}(${wav.channels} 声道 ≠ 单声道)`)
      if (wav.bitsPerSample !== 16) tightenProblems.push(`${entry.key}(${wav.bitsPerSample}bit ≠ 16bit)`)
    } else if (wav.channels !== 1) {
      tightenProblems.push(`${entry.key}(${wav.channels} 声道 ≠ 单声道)`)
    }
    const internal = maxInternalSilence(wav)
    if (internal !== null) {
      capChecked += 1
      if (internal > 0.3 + 1e-6) capProblems.push(`${entry.key}(句内静音 ${internal.toFixed(2)}s > 0.30s)`)
    }
  }
  let tightenResult
  if (tightenProblems.length === 0) {
    tightenResult = pass(
      'tightened',
      cardLayout
        ? `${tightenChecked} 句 wav ≤ raw + 0.02，24 kHz 单声道 16-bit`
        : `${tightenChecked} 句 wav 为单声道（core 老结构是 48 kHz，卡要求 24 kHz，工具待改）`,
    )
  } else {
    tightenResult = fail('tightened', `tighten 没生效：${tightenProblems.slice(0, 6).join('、')}`, '重跑 tighten.py zh 0.26')
  }
  results.push(tightenResult)
  results.push(
    capProblems.length === 0
      ? pass('cap', capChecked ? `${capChecked} 句句内静音都 ≤ 0.30 s` : '没有可量的 wav（跳过）')
      : fail('cap', `句内静音超标：${capProblems.slice(0, 6).join('、')}`, '重跑 tighten.py zh 0.26（句内静音压到 0.26 s）'),
  )

  // ── unchanged-md5 / changed-md5 / backup（有上一版才比）───────────────
  const prevVersionRaw = String(report?.prevVersion ?? '')
  let prevVersion = prevVersionRaw ? (/^v/i.test(prevVersionRaw) ? prevVersionRaw : `v${prevVersionRaw}`) : ''
  const backupRoots = [
    voiceRoot,
    join(srcRoot, 'voice'),
    join(ctx.project.dir, 'voice'),
    srcRoot,
    ctx.project.dir,
  ].filter(Boolean)
  const findBackup = (name) => backupRoots.find((root) => existsSync(join(root, name))) ?? null
  if (!prevVersion) {
    // voice-report 没写 prevVersion：按留档目录名反推（zh-v11 → v11）
    let max = 0
    for (const root of backupRoots) {
      for (const item of listDir(root)) {
        const match = item.isDirectory() ? item.name.match(/^zh-v(\d+)$/i) : null
        if (match) max = Math.max(max, Number(match[1]))
      }
    }
    if (max > 0) prevVersion = `v${max}`
  }
  const hasReportPrev = Boolean(prevVersion || (Array.isArray(report?.lines) && report.lines.some((line) => line?.prevMd5)))
  let prevStageDir = null
  if (!cardLayout) {
    const versions = Array.isArray(ctx.project.stage('voice')?.versions) ? ctx.project.stage('voice').versions : []
    const ids = versions.map((item) => item.id).filter(Boolean)
    const current = coreVoice.version
    const index = ids.indexOf(current)
    if (index > 0) prevStageDir = join(ctx.project.dir, 'stages', 'voice', ids[index - 1])
  }
  const hasPrevious = Boolean(hasReportPrev || prevStageDir)

  if (!hasPrevious) {
    results.push(pass('unchanged-md5', '第一次配音，没有上一版可对比'))
    results.push(pass('changed-md5', '第一次配音，没有上一版可对比'))
    results.push(pass('backup', '第一次配音，不需要留档备份'))
  } else {
    const unchangedProblems = []
    const changedProblems = []
    let compared = 0
    const reportLines = Array.isArray(report?.lines) ? report.lines : []
    const hasChangedMarks = reportLines.some((line) => line?.prevMd5)
    if (hasChangedMarks) {
      for (const line of reportLines) {
        if (Number(line?.silent) > 0) continue
        const key = String(line?.key ?? '')
        const md5 = typeof line?.md5 === 'string' ? line.md5 : ''
        const prevMd5 = typeof line?.prevMd5 === 'string' ? line.prevMd5 : ''
        if (!md5 || !prevMd5) continue
        compared += 1
        if (line.changed) {
          if (md5 === prevMd5) changedProblems.push(`${key}(标记改了但 md5 没变)`)
        } else if (md5 !== prevMd5) {
          unchangedProblems.push(`${key}(未改句 md5 变了)`)
        }
      }
    } else if (prevStageDir) {
      // 没有 voice-report 的 changed 标记：只能逐句比 md5，无法判断「该不该变」
      const prevVoiceDir = join(prevStageDir, 'voice', 'zh')
      for (const entry of spokenEntries) {
        const currentWav = wavPathOf(entry)
        const prevWav = join(prevVoiceDir, fileNameOf(entry))
        if (!currentWav || !existsSync(currentWav) || !existsSync(prevWav)) continue
        compared += 1
        const parsedCurrent = readWavOf(currentWav)
        const parsedPrev = parseWav(prevWav)
        if (parsedCurrent && parsedPrev && parsedCurrent.md5 !== parsedPrev.md5) {
          unchangedProblems.push(`${entry.key}(与上一版不同)`)
        }
      }
    }
    const md5Note = compared === 0 ? '（没有可对比的 md5 记录）' : ''
    if (!hasChangedMarks) {
      results.push(
        warn(
          'unchanged-md5',
          `没有 voice-report.json 的 changed 标记，无法判断哪些句「该变」${unchangedProblems.length ? `；${unchangedProblems.length} 句与上一版不同：${unchangedProblems.slice(0, 4).join('、')}` : ''}`,
          '写 voice-report.json（含每句 md5/prevMd5/changed）才能按卡核对',
        ),
      )
      results.push(warn('changed-md5', '没有 voice-report.json 的 changed 标记，跳过「改动句必须变」核对'))
    } else {
      results.push(
        unchangedProblems.length === 0
          ? pass('unchanged-md5', `未改句 md5 与上一版一致${md5Note}`)
          : fail(
              'unchanged-md5',
              `未改句被误重配：${unchangedProblems.slice(0, 6).join('、')}${md5Note}`,
              '从 voice/zh-raw-vN 恢复该句 mp3 后重跑 tighten，不要跑 voice.py 全配',
            ),
      )
      results.push(
        changedProblems.length === 0
          ? pass('changed-md5', `改动句 md5 确实变了${md5Note}`)
          : fail('changed-md5', `改动句没重配：${changedProblems.slice(0, 6).join('、')}`, '用 voice_some.py 只重配改动句'),
      )
    }

    // backup：voice/zh-vN/、voice/zh-raw-vN/、lines/zh-vN.json 存在且不在 voice/zh、voice/zh-raw 里
    const backupProblems = []
    const suffix = prevVersion || 'v?'
    if (cardLayout) {
      if (!prevVersion) {
        backupProblems.push('有上一版但 voice-report.prevVersion 没写、也找不到 zh-vN 目录，无法核对留档')
      } else {
        if (!findBackup(`zh-${suffix}`)) backupProblems.push(`缺 voice/zh-${suffix}/`)
        if (!findBackup(`zh-raw-${suffix}`)) backupProblems.push(`缺 voice/zh-raw-${suffix}/`)
        if (!findBackup(join('lines', `zh-${suffix}.json`))) backupProblems.push(`缺 lines/zh-${suffix}.json`)
        const nested = []
        for (const [dir, label] of [[voiceDir, 'voice/zh'], [rawDir, 'voice/zh-raw']]) {
          if (!dir) continue
          for (const item of listDir(dir)) {
            if (item.isDirectory() && /-v\d+$/i.test(item.name)) nested.push(`${label}/${item.name}`)
          }
        }
        if (nested.length) backupProblems.push(`备份放错位置（在 ${nested.join('、')} 里）`)
      }
    }
    results.push(
      cardLayout
        ? backupProblems.length === 0
          ? pass('backup', `留档齐（zh-${suffix}/、zh-raw-${suffix}/、lines/zh-${suffix}.json）`)
          : fail('backup', `留档不对：${backupProblems.slice(0, 6).join('、')}`, '先备份到同级目录：voice/zh-vN、voice/zh-raw-vN、lines/zh-vN.json')
        : warn('backup', 'core 老结构没有 voice/zh-vN 留档（卡要求的备份工具还没做），跳过', '工具补备份能力后按卡核对'),
    )
  }

  // ── tag ─────────────────────────────────────────────────────────────────
  const tagEntry = entries.find((entry) => entry.key === 'tag')
  if (!tagEntry) {
    results.push(warn('tag', 'lines 里没有 tag 段（片尾），跳过'))
  } else if (tagEntry.silent) {
    results.push(pass('tag', `tag 无口播（silent ${tagEntry.silentSeconds || 2.6}），不占配音时长`))
  } else {
    const wav = readWavOf(wavPathOf(tagEntry))
    const wordsDoc = readFirstJson([wordsPathOf(tagEntry)]) ?? null
    const words = Array.isArray(wordsDoc?.words) ? wordsDoc.words.filter((w) => Number.isFinite(w.t0) && Number.isFinite(w.t1)) : []
    const speech = words.length ? Number(words[words.length - 1].t1) - Number(words[0].t0) : null
    const duration = Number.isFinite(speech) && speech > 0 ? speech : wav?.duration ?? (Number.isFinite(tagEntry.dur) ? tagEntry.dur : null)
    const lead = Number(timing?.LEAD?.tag ?? 0.08)
    const tail = Number(timing?.TAIL?.tag ?? 0.15)
    if (!Number.isFinite(duration) || duration <= 0) {
      results.push(fail('tag', 'tag 有口播但量不到 wav 时长', '重配 tag 句（+22%）或改成 silent 2.6'))
    } else {
      const total = duration + lead + tail
      results.push(
        total <= 3.0 + 1e-6
          ? pass('tag', `tag ${duration.toFixed(2)}s + LEAD ${lead} + TAIL ${tail} = ${total.toFixed(2)}s ≤ 3.0s`)
          : fail('tag', `tag 太长：${duration.toFixed(2)}s + ${lead} + ${tail} = ${total.toFixed(2)}s > 3.0s`, 'tag 太长：用 silent 2.6 或 +22%'),
      )
    }
  }

  // LEVELS.json 运行时读：后段 S06–S14 的 hard id 即使检查器给 WARN 也按 FAIL（Hark 审）
  return summarize(applyLevels(stationId, results))
}
