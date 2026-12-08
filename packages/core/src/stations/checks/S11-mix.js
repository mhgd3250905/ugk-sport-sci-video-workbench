/**
 * W9 工位检查器：S11-mix（混音合成）。
 *
 * 逐条实现 stations/S11-mix/STATION.md §9.1：
 *  scene-keys / same-source / voice-complete / av-length / duration / video-copied /
 *  loudness / true-peak / audio-format / tail-silence / faststart / title / name / m4a
 *
 * 口径（卡 §5.3 / §5.5 / §5.7）：
 *  - 响度 / 真峰量**成片 mp4**（不是 mix.wav）：ffmpeg ebur128=peak=true，取 Summary 的 I / Peak；
 *  - mux 视频必须 copy：mp4 视频包数 = out/video-<lang>.h264 包数 = round(duration×30)；
 *  - 成片 faststart（moov 在 mdat 前）、title、命名规则、audio/<lang>.m4a 都要核。
 */
import { createHash } from 'node:crypto'
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { readJson } from '../../atomic.js'
import { measureLoudness } from '../../audio.js'
import { runProcess } from '../../exec.js'
import { readTimeline } from '../../timeline.js'
import { readVoice } from '../../voice.js'
import { fail, pass, readOut, summarize, sceneList } from './_shared.js'

export const stationId = 'S11-mix'

const FPS = 30
const NAME_RE = /^breaking-sci-ep\d{2}-[a-z0-9-]+-(zh|en)-1080x1920-v[\d.]+[a-z-]*\.mp4$/
const TITLE_RE = /^(BREAKING 科普 EP\.|BREAKING SCIENCE EP\.)/
const VOICE_FILE_RE = /^(\d{2,3})-(.+)\.(wav|mp3|m4a)$/i
const jsonCache = new Map()

function json(file) {
  if (!file) return null
  if (jsonCache.has(file)) return jsonCache.get(file)
  let value = null
  try {
    value = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    value = null
  }
  jsonCache.set(file, value)
  return value
}

function round(value, digits = 3) {
  const factor = 10 ** digits
  return Math.round(Number(value) * factor) / factor
}

function safeReadDir(dir) {
  try {
    return readdirSync(dir)
  } catch {
    return []
  }
}

function outDirs(ctx) {
  return [join(ctx.versionDir, 'out'), join(ctx.project.dir, 'out')]
}

/** 找成片 mp4：优先 breaking-sci-*，其次最新 mp4。 */
function pickFilm(ctx) {
  const candidates = []
  for (const dir of outDirs(ctx)) {
    if (!existsSync(dir)) continue
    for (const name of safeReadDir(dir)) {
      if (!name.toLowerCase().endsWith('.mp4')) continue
      const file = join(dir, name)
      let mtime = 0
      try {
        mtime = statSync(file).mtimeMs
      } catch {
        continue
      }
      if (/^breaking-sci-/.test(name)) candidates.push({ file, name, mtime })
    }
  }
  if (candidates.length === 0) {
    for (const dir of outDirs(ctx)) {
      if (!existsSync(dir)) continue
      for (const name of safeReadDir(dir)) {
        if (!name.toLowerCase().endsWith('.mp4')) continue
        const file = join(dir, name)
        try {
          candidates.push({ file, name, mtime: statSync(file).mtimeMs })
        } catch {
          /* ignore */
        }
      }
    }
  }
  candidates.sort((a, b) => b.mtime - a.mtime)
  return candidates[0] ?? null
}

function langOfFilm(film, mixMeta) {
  const match = /-(zh|en)-1080x1920-/.exec(film?.name ?? '')
  if (match) return match[1]
  if (mixMeta?.lang === 'zh' || mixMeta?.lang === 'en') return mixMeta.lang
  return 'zh'
}

function readTimelineDoc(ctx, lang) {
  const candidates = []
  const version = ctx.project.stage('timeline')?.version
  if (version) candidates.push(join(ctx.project.dir, 'stages', 'timeline', version, `tl-${lang}.json`))
  const upVersion = ctx.state?.stations?.['S07-timeline']?.version
  if (upVersion) candidates.push(join(ctx.project.dir, 'stations', 'S07-timeline', upVersion, `tl-${lang}.json`))
  // Hark 审：S07 的输出是 assets/tl-zh.json，交件快照在 <v>/assets/ 下（原来只找 <v>/tl-zh.json，永远找不到）
  if (upVersion) candidates.push(join(ctx.project.dir, 'stations', 'S07-timeline', upVersion, 'assets', `tl-${lang}.json`))
  candidates.push(join(ctx.project.dir, 'assets', `tl-${lang}.json`))
  for (const file of candidates) {
    const doc = json(file)
    if (doc) return { file, doc }
  }
  return null
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

function timelineInfo(ctx, lang) {
  const found = readTimelineDoc(ctx, lang)
  const tl = readTimeline(ctx.project, { lang })
  const doc = found?.doc ?? null
  const scenes = sceneList(doc) ?? (tl.scenes ?? [])
  const duration = Number(doc?.duration ?? doc?.totalSeconds ?? tl.totalSeconds ?? 0)
  const versions = [ctx.project.stage('timeline')?.version, tl.version, doc?.timelineVersion, doc?.version]
    .filter(Boolean)
    .map(String)
  // S07 若按 README §5 用 tl 指纹当 timelineVersion，这里也认
  if (doc) versions.push(canonicalFingerprint(doc))
  return { doc, scenes, duration, versions: [...new Set(versions.filter(Boolean))] }
}

function canonicalFingerprint(doc) {
  const subset = {}
  for (const key of ['duration', 'totalSeconds', 'scenes', 'voice', 'subs', 'beats']) {
    if (doc[key] !== undefined) subset[key] = doc[key]
  }
  return createHash('sha256').update(canonical(subset)).digest('hex').slice(0, 16)
}

function articleFile(ctx, rel) {
  for (const base of [ctx.versionDir, ctx.project.dir]) {
    const file = join(base, rel)
    if (existsSync(file)) return file
  }
  return null
}

async function probe(file, args) {
  if (!file || !existsSync(file)) return null
  const result = await runProcess({
    file: 'ffprobe',
    args: ['-v', 'error', ...args, '-of', 'json', file],
    timeoutMs: 120_000,
  })
  if (result.code !== 0) return null
  try {
    return JSON.parse(String(result.stdout))
  } catch {
    return null
  }
}

function videoStream(doc) {
  return (doc?.streams ?? []).find((stream) => stream.codec_type === 'video') ?? null
}

function audioStream(doc) {
  return (doc?.streams ?? []).find((stream) => stream.codec_type === 'audio') ?? null
}

function packetCount(doc) {
  const value = Number(videoStream(doc)?.nb_read_packets)
  return Number.isFinite(value) ? value : null
}

function durationOf(doc) {
  const value = Number(doc?.format?.duration)
  return Number.isFinite(value) ? value : null
}

async function probeDuration(file) {
  const doc = await probe(file, ['-show_entries', 'format=duration'])
  const value = Number(doc?.format?.duration)
  return Number.isFinite(value) ? value : null
}

function readBinaryHead(file, bytes = 65536) {
  // Hark 审：只读文件头，不把整部成片读进内存
  let fd = null
  try {
    fd = openSync(file, 'r')
    const buffer = Buffer.alloc(bytes)
    const n = readSync(fd, buffer, 0, bytes, 0)
    return buffer.subarray(0, n)
  } catch {
    return null
  } finally {
    if (fd !== null) closeSync(fd)
  }
}

/** 设计静音：末尾连续 silent 场景的时长和。 */
function designedTailSilence(scenes) {
  let total = 0
  for (let index = scenes.length - 1; index >= 0; index -= 1) {
    const scene = scenes[index]
    if (!scene?.silent) break
    total += Math.max(0, Number(scene.end) - Number(scene.start))
  }
  return total
}

/** 末尾无声段（silencedetect，-50 dB / ≥0.3 s）。 */
async function trailingSilence(file, duration) {
  const result = await runProcess({
    file: 'ffmpeg',
    args: ['-hide_banner', '-nostats', '-i', file, '-af', 'silencedetect=noise=-50dB:d=0.3', '-f', 'null', '-'],
    timeoutMs: 5 * 60 * 1000,
  })
  const stderr = String(result.stderr ?? '')
  let last = null
  let current = null
  for (const line of stderr.split(/\r?\n/)) {
    const start = /silence_start:\s*(-?[\d.]+)/.exec(line)
    if (start) {
      current = { start: Number(start[1]), end: Number.NaN }
      continue
    }
    const end = /silence_end:\s*(-?[\d.]+)/.exec(line)
    if (end && current) {
      current.end = Number(end[1])
      last = current
      current = null
    }
  }
  if (current) last = current
  if (!last) return 0
  const end = Number.isFinite(last.end) ? last.end : duration
  if (end < duration - 0.2) return 0
  return Math.max(0, end - last.start)
}

/** tl 里每句配音（Hark tl.voice）或工作台 voice.json 的 spoken 行。 */
function voiceEntries(ctx, lang) {
  const doc = readTimelineDoc(ctx, lang)?.doc
  if (Array.isArray(doc?.voice) && doc.voice.length > 0) {
    return doc.voice.map((entry) => ({
      key: String(entry?.key ?? '').trim(),
      file: typeof entry?.file === 'string' ? entry.file : null,
      silent: Boolean(entry?.silent),
    }))
  }
  const voice = readVoice(ctx.project, { lang })
  return (voice.lines ?? []).map((line) => ({
    key: String(line?.key ?? '').trim(),
    file: line?.file ?? null,
    silent: Boolean(line?.silent) || line?.status === 'empty',
    exists: Boolean(line?.fileExists),
    dir: voice.dir,
  }))
}

/** voice/<lang>/ 目录候选。 */
function voiceDirs(ctx, lang, voice) {
  const dirs = []
  if (voice.dir) dirs.push(join(voice.dir, 'voice', lang))
  const s06 = ctx.state?.stations?.['S06-voice']?.version
  if (s06) dirs.push(join(ctx.project.dir, 'stations', 'S06-voice', s06, 'voice', lang))
  dirs.push(join(ctx.project.dir, 'voice', lang))
  return [...new Set(dirs)]
}

// ── 逐条检查 ───────────────────────────────────────────────────────────────

function checkSceneKeys(ctx, info, mixMeta) {
  if (info.scenes.length === 0) return fail('scene-keys', '找不到当前时间线（tl-<lang>.json）', '先让 S07 交件时间线')
  if (mixMeta?.music === 'none') return pass('scene-keys', 'voice-only 变体（music:"none"），没有底乐场景键')
  const episode = readOut(ctx, 'episode.json', null)
  const music = mixMeta?.musicKeys ?? episode?.music?.musicKeys ?? episode?.music ?? null
  const firstKey = music?.firstKey ?? episode?.music?.firstKey ?? null
  const dropKey = music?.dropKey ?? episode?.music?.dropKey ?? null
  const tagKey = music?.tag ?? episode?.music?.tag ?? 'tag'
  if (!firstKey || !dropKey) {
    return fail(
      'scene-keys',
      'mix-<lang>.meta.json 没写 musicKeys（firstKey / dropKey）',
      '在 mix meta 写 musicKeys={firstKey,dropKey,tag}（或没有底乐时写 music:"none"）',
    )
  }
  const keys = new Set(info.scenes.map((scene) => String(scene?.key ?? '')).filter(Boolean))
  const missing = [firstKey, dropKey, tagKey].filter((key) => !keys.has(String(key)))
  if (missing.length > 0) {
    return fail('scene-keys', `底乐场景键不在本期时间线：${missing.join('、')}`, '改成本期 key（EP.03 的 S[\'ex1\'] KeyError 就是这么踩的）')
  }
  return pass('scene-keys', `firstKey=${firstKey} / dropKey=${dropKey} / tag=${tagKey} 都在时间线`)
}

function checkSameSource(render, mixMeta, info) {
  const renderVersion = render?.timelineVersion ?? null
  const mixVersion = mixMeta?.timelineVersion ?? null
  if (info.versions.length === 0) {
    return fail('same-source', '找不到当前时间线版本（tl-<lang>.json / S07 版本）', '先让 S07 交件时间线，再重混/重渲')
  }
  if (!renderVersion || !mixVersion) {
    const missing = [renderVersion ? null : 'render-<lang>.json', mixVersion ? null : 'mix-<lang>.meta.json'].filter(Boolean)
    return fail('same-source', `${missing.join('、')} 没写 timelineVersion`, '混音与画面必须同源：都写当前时间线的 timelineVersion')
  }
  const versions = info.versions
  const bad = []
  if (String(renderVersion) !== String(mixVersion)) bad.push(`画面 ${renderVersion} ≠ 混音 ${mixVersion}`)
  for (const [label, value] of [['画面', renderVersion], ['混音', mixVersion]]) {
    if (!versions.includes(String(value))) bad.push(`${label}版本 ${value} ≠ 当前时间线 ${versions[0]}`)
  }
  if (bad.length > 0) {
    return fail('same-source', bad.join('；'), '时间线变过：回 S10 重渲（画面旧）或重混（混音旧），再 mux')
  }
  return pass('same-source', `画面 / 混音 / 当前时间线都是 ${renderVersion}`)
}

function checkVoiceComplete(ctx, lang) {
  const entries = voiceEntries(ctx, lang).filter((entry) => entry.key && !entry.silent)
  if (entries.length === 0) return fail('voice-complete', '没有配音清单（tl.voice 或 voice.json 都为空）', '回 S06 补配，让每句都有 voice/<lang>/NN-<key>.wav')
  const voice = readVoice(ctx.project, { lang })
  const dirs = voiceDirs(ctx, lang, voice)
  const problems = []
  for (const entry of entries) {
    const matches = []
    for (const dir of dirs) {
      if (!existsSync(dir)) continue
      for (const name of safeReadDir(dir)) {
        const match = VOICE_FILE_RE.exec(name)
        if (match && match[2] === entry.key) matches.push(join(dir, name))
      }
    }
    if (entry.file) {
      const direct = articleFile(ctx, String(entry.file).replace(/^\.\//, ''))
      if (direct) matches.push(direct)
    }
    const unique = [...new Set(matches)]
    if (unique.length === 0) problems.push(`${entry.key} 缺配音文件`)
    else if (unique.length > 1) problems.push(`${entry.key} 有 ${unique.length} 个同名文件`)
  }
  if (problems.length > 0) {
    return fail('voice-complete', problems.slice(0, 6).join('；'), '回 S06 补配；每句在 voice/<lang>/ 只留一个文件')
  }
  return pass('voice-complete', `${entries.length} 句配音文件各一份`)
}

async function checkAvLength(film) {
  const doc = await probe(film.file, ['-show_entries', 'stream=codec_type,duration', '-show_entries', 'format=duration'])
  if (!doc) return fail('av-length', 'ffprobe 读不出成片', '重 mux；文件坏就重做')
  const video = videoStream(doc)
  const audio = audioStream(doc)
  const formatDuration = durationOf(doc)
  const videoDuration = Number(video?.duration ?? formatDuration ?? 0)
  const audioDuration = Number(audio?.duration ?? formatDuration ?? 0)
  if (!(videoDuration > 0) || !(audioDuration > 0)) {
    return fail('av-length', '读不到视频/音频流时长', '重 mux（音轨缺失或流没写 duration）')
  }
  const delta = Math.abs(videoDuration - audioDuration)
  if (delta > 0.1) {
    return fail('av-length', `视频 ${round(videoDuration)}s / 音频 ${round(audioDuration)}s 差 ${round(delta)}s > 0.1s`, '重 mux；差很多 = 画面/混音不同源（EP.103 的教训）')
  }
  return pass('av-length', `视频 ${round(videoDuration)}s / 音频 ${round(audioDuration)}s，差 ${round(delta)}s`)
}

async function checkDuration(film, info) {
  const doc = await probe(film.file, ['-show_entries', 'format=duration'])
  const value = durationOf(doc)
  if (value === null) return fail('duration', 'ffprobe 读不出成片时长', '检查 mp4 是否完整（重 mux）')
  const delta = Math.abs(value - info.duration)
  if (delta > 0.1) return fail('duration', `成片 ${round(value)}s ≠ 时间线 ${round(info.duration)}s（差 ${round(delta)}s）`, '重 mux，让成片时长 = tl.duration（差很多 = 不同源）')
  return pass('duration', `成片 ${round(value)}s = 时间线 ${round(info.duration)}s`)
}

async function checkVideoCopied(ctx, film, lang, info) {
  const file = articleFile(ctx, `out/video-${lang}.h264`)
  if (!file) return fail('video-copied', `缺 out/video-${lang}.h264，无法核对视频有没有被重编码`, 'S10 的裸 h264 要留在 out/；mux 必须 -c:v copy')
  const [mp4Doc, h264Doc] = await Promise.all([
    probe(film.file, ['-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=codec_type,nb_read_packets']),
    probe(file, ['-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=codec_type,nb_read_packets']),
  ])
  const mp4Count = mp4Doc ? packetCount(mp4Doc) : null
  const h264Count = h264Doc ? packetCount(h264Doc) : null
  const expected = Math.round(info.duration * FPS)
  if (mp4Count === null || h264Count === null) {
    return fail('video-copied', 'ffprobe 数不到包数（mkv/坏流）', 'mux 必须输出 mp4 且 -c:v copy')
  }
  if (mp4Count !== h264Count) return fail('video-copied', `mp4 ${mp4Count} 包 ≠ h264 ${h264Count} 包`, 'mux 必须 -c:v copy，不要重编码')
  if (mp4Count !== expected) return fail('video-copied', `mp4 ${mp4Count} 包 ≠ round(${round(info.duration)}×30)=${expected}`, '查哪段少帧；S10 的 h264 包数要等于 round(duration×30)')
  return pass('video-copied', `${mp4Count} 包 = h264 = round(duration×30)`)
}

async function checkLoudness(film) {
  const measured = await measureLoudness(film.file)
  const value = measured.integratedLufs
  if (value === null || !Number.isFinite(value)) return fail('loudness', '量不到 Summary I（ebur128 无输出）', '用原参数重混（两遍 loudnorm 到 −14 LUFS）')
  if (Math.abs(value - -14) > 0.5) return fail('loudness', `${value} LUFS 不在 −14 ±0.5`, '用原参数重混（loudnorm I=-14 TP=-2.2 两遍，不要改参数）')
  return pass('loudness', `${value} LUFS`)
}

async function checkTruePeak(film) {
  const measured = await measureLoudness(film.file)
  const value = measured.truePeakDbfs
  if (value === null || !Number.isFinite(value)) return fail('true-peak', '量不到 ebur128 Peak', '用原参数重混（限幅 0.52，TP −2.2）')
  if (value > -1.0) return fail('true-peak', `真峰 ${value} dBTP > −1.0`, '重混；检查限幅 0.52 / TP −2.2 是否被改（AAC 会抬真峰）')
  return pass('true-peak', `${value} dBTP ≤ −1.0`)
}

export async function checkAudioFormat(film) {
  const doc = await probe(film.file, ['-select_streams', 'a:0', '-show_entries', 'stream=codec_type,codec_name,profile,sample_rate,channels,bit_rate'])
  const stream = audioStream(doc)
  if (!stream) return fail('audio-format', '成片没有音频流', '重 mux（-map 1:a -c:a aac -b:a 192k -ar 48000）')
  const problems = []
  if (stream.codec_name !== 'aac') problems.push(`codec ${stream.codec_name} ≠ aac`)
  if (!String(stream.profile ?? '').toUpperCase().includes('LC')) problems.push(`profile ${stream.profile} ≠ LC`)
  if (Number(stream.sample_rate) !== 48000) problems.push(`采样率 ${stream.sample_rate} ≠ 48000`)
  if (Number(stream.channels) !== 2) problems.push(`声道 ${stream.channels} ≠ 2`)
  const bitRate = Number(stream.bit_rate)
  if (!(bitRate >= 180_000 && bitRate <= 200_000)) problems.push(`码率 ${bitRate ? Math.round(bitRate / 1000) + 'k' : '未知'} 不在 180–200 kb/s`)
  if (problems.length > 0) return fail('audio-format', problems.join('；'), '重 mux：AAC LC / 48000 Hz / 2 声道 / 192k')
  return pass('audio-format', `AAC LC 48 kHz 2 声道 ${Math.round(bitRate / 1000)} kb/s`)
}

async function checkTailSilence(film, info) {
  const duration = (await probeDuration(film.file)) ?? info.duration
  let trailing
  try {
    trailing = await trailingSilence(film.file, duration)
  } catch (error) {
    return fail('tail-silence', `silencedetect 跑不了：${String(error?.message ?? error).slice(0, 80)}`, '检查 ffmpeg 是否可用')
  }
  const allowed = designedTailSilence(info.scenes) + 0.9
  if (trailing > allowed) {
    return fail('tail-silence', `末尾无声 ${round(trailing)}s > 设计静音 + 0.9 = ${round(allowed)}s`, '查底乐是否按 duration 生成（music.py DUR 没对齐时间线）')
  }
  return pass('tail-silence', `末尾无声 ${round(trailing)}s ≤ ${round(allowed)}s`)
}

export function checkFaststart(film) {
  const head = readBinaryHead(film.file)
  if (!head) return fail('faststart', '读不了 mp4 文件头', '重 mux（-movflags +faststart）')
  const moov = head.indexOf('moov')
  const mdat = head.indexOf('mdat')
  if (moov < 0) return fail('faststart', '前 64 KB 里没有 moov（不是 faststart）', 'mux 加 -movflags +faststart')
  if (mdat >= 0 && moov > mdat) return fail('faststart', `moov 在 mdat 之后（${moov} > ${mdat}）`, 'mux 加 -movflags +faststart')
  return pass('faststart', 'moov 在 mdat 之前（faststart）')
}

async function checkTitle(film) {
  const doc = await probe(film.file, ['-show_entries', 'format_tags=title', '-show_entries', 'format=duration'])
  const title = String(doc?.format?.tags?.title ?? '').trim()
  if (!title) return fail('title', '成片没有 title 元数据', '补 -metadata title="BREAKING 科普 EP.NN · <标题>"')
  if (!TITLE_RE.test(title)) return fail('title', `title「${title.slice(0, 40)}」不以 BREAKING 科普 EP. / BREAKING SCIENCE EP. 开头`, '补 -metadata title=（中文「BREAKING 科普 EP.」/ 英文「BREAKING SCIENCE EP.」）')
  return pass('title', title.slice(0, 60))
}

function checkName(film) {
  if (!NAME_RE.test(film.name)) {
    return fail('name', `文件名「${film.name}」不符合命名规则`, '改成 breaking-sci-epNN-<slug>-<zh|en>-1080x1920-v<版本>.mp4（同名已存在就升版本号）')
  }
  return pass('name', film.name)
}

async function checkM4a(ctx, lang, mixWav) {
  const file = articleFile(ctx, `audio/${lang}.m4a`)
  if (!file) return fail('m4a', `缺 audio/${lang}.m4a（S14 归档、渲染机 copy 要用）`, '用 S11 的 m4a：ffmpeg -i out/mix-<lang>.wav -c:a aac -b:a 192k -ar 48000 audio/<lang>.m4a')
  const wavFile = mixWav ?? articleFile(ctx, `out/mix-${lang}.wav`)
  if (!wavFile) return fail('m4a', `缺 out/mix-${lang}.wav，无法核对 m4a 时长`, '先跑混音出 mix-<lang>.wav')
  const [m4aDuration, wavDuration] = await Promise.all([probeDuration(file), probeDuration(wavFile)])
  if (m4aDuration === null || wavDuration === null) return fail('m4a', 'ffprobe 读不出时长', '重转 m4a（文件坏）')
  const delta = Math.abs(m4aDuration - wavDuration)
  if (delta > 0.05) return fail('m4a', `m4a ${round(m4aDuration)}s / mix ${round(wavDuration)}s 差 ${round(delta)}s > 0.05s`, '重转 m4a（要用当前版 mix-<lang>.wav）')
  return pass('m4a', `audio/${lang}.m4a ${round(m4aDuration)}s = mix.wav`)
}

// ── 入口 ───────────────────────────────────────────────────────────────────

export async function runChecks(ctx) {
  jsonCache.clear()
  const film = pickFilm(ctx)
  const metaFile = (() => {
    for (const dir of outDirs(ctx)) {
      for (const name of safeReadDir(dir)) {
        if (/^mix-[a-z]+\.meta\.json$/.test(name)) return join(dir, name)
      }
    }
    return null
  })()
  const mixMeta = json(metaFile)
  const lang = langOfFilm(film, mixMeta)
  const info = timelineInfo(ctx, lang)
  const render = articleFile(ctx, `out/render-${lang}.json`)
    ? json(articleFile(ctx, `out/render-${lang}.json`))
    : json(join(ctx.project.dir, 'out', `render-${lang}.json`))
  const mixWav = articleFile(ctx, `out/mix-${lang}.wav`)

  const results = []
  results.push(checkSceneKeys(ctx, info, mixMeta))
  results.push(checkSameSource(render, mixMeta, info))
  results.push(checkVoiceComplete(ctx, lang))

  if (!film) {
    for (const id of [
      'av-length',
      'duration',
      'video-copied',
      'loudness',
      'true-peak',
      'audio-format',
      'tail-silence',
      'faststart',
      'title',
      'name',
    ]) {
      results.push(fail(id, '找不到成片 out/<name>.mp4，无法核对', '先跑 S11 mux（视频 copy + AAC 192k 48k + faststart）'))
    }
  } else {
    results.push(await checkAvLength(film))
    results.push(await checkDuration(film, info))
    results.push(await checkVideoCopied(ctx, film, lang, info))
    results.push(await checkLoudness(film))
    results.push(await checkTruePeak(film))
    results.push(await checkAudioFormat(film))
    results.push(await checkTailSilence(film, info))
    results.push(checkFaststart(film))
    results.push(await checkTitle(film))
    results.push(checkName(film))
  }
  results.push(await checkM4a(ctx, lang, mixWav))
  return summarize(results)
}

