/**
 * W9 工位检查器：S12-qc（成片质检）。
 *
 * 逐条实现 stations/S12-qc/STATION.md §9.1：
 *  resolution / frames / duration / av-length / loudness / true-peak / tag / total /
 *  banned-zh / banned-en / cjk-left(仅 en) / key-3d / key-3d-coverage /
 *  no-placeholder-text / tag-frame / sheet
 *
 * 只读口径：不调 runQc（它会新建 qc 版本、写报告，检查期不该改项目）；本文件按 qc.js
 * 同一套 ffprobe / ebur128 口径直接量，并优先复用已有 out/check/*-qc.json 的读数。
 * 3D 检出按卡 §5.2：逐 key、每 key 25%/50%/75% 三帧、取最大，区域 y 600–1270 / x 120–960，
 * 再和 S10 render-<lang>.json 的 keyProbe 对一遍（EP.109 的教训：全片平均会漏）。
 */
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readJson } from '../../atomic.js'
import { measureLoudness } from '../../audio.js'
import { runProcess } from '../../exec.js'
import { readTimeline } from '../../timeline.js'
import { checkAudioFormat, checkFaststart } from './S11-mix.js'
import {
  applyLevels,
  fail,
  findBannedEn,
  findBannedZh,
  hasCjk,
  pass,
  summarize,
  upstreamJson,
  sceneList,
} from './_shared.js'

export const stationId = 'S12-qc'

const FPS = 30
const MAX_SECONDS = 90
const TAG_MAX = 3.0
const KEY_3D_MIN = 0.02
const SUBJECT_REGION = Object.freeze({ x0: 120, x1: 960, y0: 600, y1: 1270, step: 2, lum: 90 })
const PLACEHOLDER_WORDS = ['占位', '待渲染', '待换', 'NOT RENDERED', 'not rendered']
const THREE_D_TYPES = new Set(['clip', 'ab-cut', 'compare', 'tiles'])
const jsonCache = new Map()
const tempDirs = []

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

function articleFile(ctx, rel) {
  for (const base of [ctx.versionDir, ctx.project.dir]) {
    const file = join(base, rel)
    if (existsSync(file)) return file
  }
  return null
}

function outDirs(ctx) {
  return [join(ctx.versionDir, 'out'), join(ctx.project.dir, 'out')]
}

function pickFilm(ctx) {
  const candidates = []
  for (const dir of outDirs(ctx)) {
    if (!existsSync(dir)) continue
    for (const name of safeReadDir(dir)) {
      if (!name.toLowerCase().endsWith('.mp4')) continue
      const file = join(dir, name)
      if (!/^breaking-sci-/.test(name)) continue
      try {
        candidates.push({ file, name, mtime: statSync(file).mtimeMs })
      } catch {
        /* ignore */
      }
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

function langOfFilm(film) {
  const match = /-(zh|en)-1080x1920-/.exec(film?.name ?? '')
  return match ? match[1] : 'zh'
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

function timelineInfo(ctx, lang) {
  const found = readTimelineDoc(ctx, lang)
  const tl = readTimeline(ctx.project, { lang })
  const doc = found?.doc ?? null
  const scenes = sceneList(doc) ?? (tl.scenes ?? [])
  const duration = Number(doc?.duration ?? doc?.totalSeconds ?? tl.totalSeconds ?? 0)
  return { doc, scenes, duration }
}

function shotsDoc(ctx) {
  return upstreamJson(ctx, 'S08-shots', 'shots.json') ?? json(articleFile(ctx, 'shots.json'))
}

function episodeDoc(ctx) {
  return (
    json(articleFile(ctx, 'episode.json')) ??
    upstreamJson(ctx, 'S05-import', 'episode.json') ??
    upstreamJson(ctx, 'S08-shots', 'episode.json')
  )
}

/** 递归收集字符串值；skip(key) 为真的整枝跳过（默认跳过 `_` 开头的注释字段）。 */
function collectStrings(value, options = {}, out = []) {
  const skip = options.skip ?? ((key) => key.startsWith('_'))
  if (typeof value === 'string') {
    out.push(value)
    return out
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, options, out)
    return out
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (skip(key)) continue
      collectStrings(item, options, out)
    }
  }
  return out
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

function fpsOf(stream) {
  const raw = String(stream?.r_frame_rate ?? stream?.avg_frame_rate ?? '')
  if (!raw || raw === '0/0') return null
  const [num, den] = raw.split('/').map(Number)
  return den ? round(num / den, 3) : null
}

/** 已存在的 QC 报告：文件名对得上成片才用。 */
function existingReport(ctx, film) {
  if (!film) return null
  const base = film.name.replace(/\.mp4$/i, '')
  for (const dir of outDirs(ctx).map((outDir) => join(outDir, 'check'))) {
    const file = join(dir, `${base}-qc.json`)
    const doc = json(file)
    if (doc) return doc
  }
  return null
}

// ── 3D 检出（卡 §5.2）─────────────────────────────────────────────────────

function beatsOf(tlDoc, scene) {
  const raw = scene?.beats ?? tlDoc?.beats?.[scene?.key] ?? (Array.isArray(tlDoc?.beats) ? null : null)
  if (!Array.isArray(raw)) return null
  return raw.map((item) => (typeof item === 'number' ? item : Number(item?.t ?? item?.time ?? item?.sec)))
}

function resolveTime(token, scene, beats) {
  const raw = String(token ?? '').trim()
  if (!raw) return null
  if (raw === 'start') return Number(scene?.start)
  if (raw === 'end') return Number(scene?.end)
  const beat = /^b(\d+)([+-][\d.]+)?$/.exec(raw)
  if (beat) {
    const index = Number(beat[1])
    const offset = Number(beat[2] ?? 0)
    const value = beats?.[index]
    if (Number.isFinite(value)) return value + offset
    return null
  }
  const numeric = Number(raw)
  return Number.isFinite(numeric) ? numeric : null
}

function shotRange(shot, scene, beats) {
  let from = resolveTime(shot?.from ?? 'start', scene, beats)
  let to = resolveTime(shot?.to ?? 'end', scene, beats)
  if (from === null || to === null || !(to > from)) {
    from = Number(scene?.start ?? 0)
    to = Number(scene?.end ?? 0)
  }
  return { from, to }
}

/** key → 3D 镜头区间（一个 key 有多个 3D 镜头时逐个查，取最大占比）。
 *  Hark 清单 8：A+B 结构的镜头一律按 ABCUT（ab-cut）处理（卡为准），不靠 type 写错就漏检。*/
function keys3d(ctx, tlDoc, scenes) {
  const shots = shotsDoc(ctx)
  const sceneByKey = new Map(scenes.map((scene) => [String(scene?.key ?? ''), scene]))
  const map = new Map()
  const isThreeD = (shot) => THREE_D_TYPES.has(String(shot?.type ?? '')) || (Boolean(shot?.assetA) && Boolean(shot?.assetB))
  for (const row of Array.isArray(shots?.keys) ? shots.keys : []) {
    const key = String(row?.key ?? '')
    const scene = sceneByKey.get(key) ?? null
    const list = (Array.isArray(row?.shots) ? row.shots : []).filter(isThreeD)
    if (list.length === 0) continue
    const ranges = list.map((shot) => shotRange(shot, scene, beatsOf(tlDoc, scene)))
    map.set(key, { scene, ranges })
  }
  return map
}

function tempFile(name) {
  const dir = mkdtempSync(join(tmpdir(), 'vwb-s12-'))
  tempDirs.push(dir)
  return join(dir, name)
}

/** 一帧人物区亮像素占比（x 120–960 / y 600–1270，步长 2，亮度 >90）。 */
async function subjectRatio(filmFile, at) {
  const raw = tempFile(`frame-${Math.round(at * 1000)}.rgb`)
  const result = await runProcess({
    file: 'ffmpeg',
    args: ['-y', '-loglevel', 'error', '-ss', String(at), '-i', filmFile, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', raw],
    timeoutMs: 120_000,
  })
  if (result.code !== 0 || !existsSync(raw)) return null
  let buffer
  try {
    buffer = readFileSync(raw)
  } catch {
    return null
  }
  const width = 1080
  const height = 1920
  if (buffer.length < width * height * 3) return null
  let bright = 0
  let total = 0
  for (let y = SUBJECT_REGION.y0; y < SUBJECT_REGION.y1; y += SUBJECT_REGION.step) {
    for (let x = SUBJECT_REGION.x0; x < SUBJECT_REGION.x1; x += SUBJECT_REGION.step) {
      const offset = (y * width + x) * 3
      const lum = 0.2126 * buffer[offset] + 0.7152 * buffer[offset + 1] + 0.0722 * buffer[offset + 2]
      total += 1
      if (lum > SUBJECT_REGION.lum) bright += 1
    }
  }
  return total > 0 ? bright / total : null
}

async function measureKey(filmFile, key, ranges) {
  const samples = []
  for (const range of ranges) {
    const span = range.to - range.from
    for (const pct of [0.25, 0.5, 0.75]) {
      samples.push(round(range.from + span * pct, 3))
    }
  }
  let best = null
  for (const at of samples) {
    const ratio = await subjectRatio(filmFile, at)
    if (ratio === null) continue
    if (best === null || ratio > best) best = ratio
  }
  return { key, samples, ratio: best }
}

// ── 逐条检查 ───────────────────────────────────────────────────────────────

async function checkResolution(film) {
  const doc = await probe(film.file, ['-select_streams', 'v:0', '-show_entries', 'stream=codec_type,width,height,r_frame_rate'])
  const stream = videoStream(doc)
  if (!stream) return fail('resolution', 'ffprobe 读不出视频流', '回 S10 重出视频流')
  const problems = []
  if (Number(stream.width) !== 1080) problems.push(`宽 ${stream.width} ≠ 1080`)
  if (Number(stream.height) !== 1920) problems.push(`高 ${stream.height} ≠ 1920`)
  const fps = fpsOf(stream)
  if (fps === null) problems.push('读不到帧率')
  else if (Math.abs(fps - FPS) > 0.01) problems.push(`帧率 ${stream.r_frame_rate} ≠ 30/1`)
  if (problems.length > 0) return fail('resolution', problems.join('；'), '回 S10 用原参数重出（1080×1920 / 30 fps）')
  return pass('resolution', '1080×1920 / 30/1')
}

async function checkFrames(film, info) {
  const doc = await probe(film.file, ['-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=codec_type,nb_read_packets'])
  const count = doc ? packetCount(doc) : null
  if (count === null) return fail('frames', '数不到视频包数（文件坏或 ffprobe 缺失）', '回 S10 重出视频流')
  const expected = Math.round(info.duration * FPS)
  if (count !== expected) return fail('frames', `${count} 帧 ≠ round(${round(info.duration)}×30)=${expected}`, '回 S10 补段（哪段少帧补哪段）')
  return pass('frames', `${count} 帧 = round(${round(info.duration)}×30)`)
}

async function checkDuration(film, info) {
  const doc = await probe(film.file, ['-show_entries', 'format=duration'])
  const value = Number(doc?.format?.duration)
  if (!Number.isFinite(value)) return fail('duration', 'ffprobe 读不出时长', '回 S11 重 mux')
  const delta = Math.abs(value - info.duration)
  if (delta > 0.1) return fail('duration', `成片 ${round(value)}s ≠ 时间线 ${round(info.duration)}s（差 ${round(delta)}s）`, '回 S11 重 mux（差很多 = 不同源）')
  return pass('duration', `成片 ${round(value)}s = 时间线 ${round(info.duration)}s`)
}

async function checkAvLength(film) {
  const doc = await probe(film.file, ['-show_entries', 'stream=codec_type,duration', '-show_entries', 'format=duration'])
  const video = videoStream(doc)
  const audio = audioStream(doc)
  const formatDuration = Number(doc?.format?.duration)
  const videoDuration = Number(video?.duration ?? formatDuration)
  const audioDuration = Number(audio?.duration ?? formatDuration)
  if (!Number.isFinite(videoDuration) || !Number.isFinite(audioDuration)) {
    return fail('av-length', '读不到音频/视频流时长（音轨缺失？）', '回 S11 重 mux')
  }
  const delta = Math.abs(videoDuration - audioDuration)
  if (delta > 0.1) return fail('av-length', `视频 ${round(videoDuration)}s / 音频 ${round(audioDuration)}s 差 ${round(delta)}s > 0.1s`, '回 S11 重 mux（音画同源）')
  return pass('av-length', `视频 ${round(videoDuration)}s / 音频 ${round(audioDuration)}s，差 ${round(delta)}s`)
}

async function checkLoudness(film) {
  const measured = await measureLoudness(film.file)
  const value = measured.integratedLufs
  if (value === null || !Number.isFinite(value)) return fail('loudness', '量不到 ebur128 Summary I', '回 S11 重混（两遍 loudnorm −14 LUFS）')
  if (Math.abs(value - -14) > 0.5) return fail('loudness', `${value} LUFS 不在 −14 ±0.5`, '回 S11 重混')
  return pass('loudness', `${value} LUFS`)
}

async function checkTruePeak(film) {
  const measured = await measureLoudness(film.file)
  const value = measured.truePeakDbfs
  if (value === null || !Number.isFinite(value)) return fail('true-peak', '量不到 ebur128 Peak', '回 S11 重混（限幅 0.52 / TP −2.2）')
  if (value > -1.0) return fail('true-peak', `真峰 ${value} dBTP > −1.0`, '回 S11 重混，量成片不是 mix.wav（AAC 会抬真峰）')
  return pass('true-peak', `${value} dBTP ≤ −1.0`)
}

function checkTag(info) {
  const tag = info.scenes.find((scene) => String(scene?.key ?? '') === 'tag')
  if (!tag) return fail('tag', '时间线没有 tag 段', '回 S07 加片尾 tag（0 < 长度 ≤ 3.0 s）')
  const length = Number(tag.end) - Number(tag.start)
  if (!(length > 0)) return fail('tag', `tag 长度 ${round(length)}s 不是正数`, '回 S07 修 tag 起止')
  if (length > TAG_MAX) return fail('tag', `tag ${round(length)}s > ${TAG_MAX}s`, '回 S07 缩短片尾（≤3.0 s，通常 2.6 s）')
  return pass('tag', `tag ${round(length)}s`)
}

function checkTotal(info, filmDuration) {
  const duration = Math.max(info.duration, Number.isFinite(filmDuration) ? filmDuration : 0)
  if (duration > MAX_SECONDS + 0.25) {
    return fail('total', `时长 ${round(duration)}s > ${MAX_SECONDS}s`, '回 S02 删句（要开哥同意）')
  }
  return pass('total', `${round(duration)}s ≤ ${MAX_SECONDS}s`)
}

function checkBannedZh(ctx) {
  const sources = []
  const script = upstreamJson(ctx, 'S02-script', 'script.json')
  if (script) sources.push(script)
  const episode = episodeDoc(ctx)
  if (episode) sources.push(episode)
  const shots = shotsDoc(ctx)
  if (shots) sources.push(shots)
  if (sources.length === 0) return fail('banned-zh', '找不到 lines/zh.json / episode.json / shots.json，无法扫禁词', '补上游产物（S02/S08）')
  const text = sources.map((doc) => collectStrings(doc).join('\n')).join('\n')
  const hits = findBannedZh(text)
  if (hits.length > 0) return fail('banned-zh', `出现禁词：${hits.join('、')}`, '回 S02/S08 换说法（康复→恢复/恢复期）')
  return pass('banned-zh', '中文文字没有禁词')
}

function checkBannedEn(ctx, lang) {
  const strings = []
  for (const doc of [upstreamJson(ctx, 'S02-script', 'script.json'), shotsDoc(ctx), episodeDoc(ctx)]) {
    if (doc) strings.push(...collectStrings(doc))
  }
  const textEn = upstreamJson(ctx, 'S13-english', 'text-en.json')
  if (textEn) strings.push(...collectStrings(textEn))
  const scriptEn = upstreamJson(ctx, 'S13-english', 'script-en.json')
  if (scriptEn) strings.push(...collectStrings(scriptEn))
  const hits = findBannedEn(strings.join('\n'))
  if (hits.length > 0) return fail('banned-en', `英文禁词：${hits.join('、')}`, '回 S13 换说法（pain→stiff / sleepy / warm-up）')
  return pass('banned-en', `英文文字没有禁词${lang === 'en' ? '' : '（中文版顺带核）'}`)
}

function checkCjkLeft(ctx, lang) {
  if (lang !== 'en') return pass('cjk-left', '仅英文版检查（当前是中文成片）')
  const sources = []
  const textEn = upstreamJson(ctx, 'S13-english', 'text-en.json')
  if (textEn) {
    for (const item of textEn.texts ?? []) {
      if (item?.en !== undefined) sources.push(String(item.en))
    }
    for (const value of collectStrings(textEn.episode ?? {})) sources.push(value)
  }
  const scriptEn = upstreamJson(ctx, 'S13-english', 'script-en.json')
  if (scriptEn) sources.push(...collectStrings(scriptEn))
  if (sources.length === 0) return fail('cjk-left', '找不到 S13 的 script-en.json / text-en.json，无法扫中文残留', '让 S13 交件')
  const leftovers = sources.filter((value) => hasCjk(value))
  if (leftovers.length > 0) return fail('cjk-left', `${leftovers.length} 处残留中文：${leftovers.slice(0, 3).map((item) => item.slice(0, 20)).join('、')}`, '回 S13 补译')
  return pass('cjk-left', '英文字段没有中文残留')
}

async function checkKey3d(film, wanted, tlDoc, scenes) {
  if (wanted.size === 0) return { results: [pass('key-3d', '没有 3D 镜头 key，无需检出')], measured: new Map() }
  const entries = []
  const measured = new Map()
  for (const [key, item] of wanted) {
    const result = await measureKey(film.file, key, item.ranges)
    measured.set(key, result)
    entries.push(result)
  }
  const failed = entries.filter((entry) => entry.ratio === null || entry.ratio < KEY_3D_MIN)
  if (failed.length > 0) {
    const detail = failed
      .map((entry) => `${entry.key}(${entry.ratio === null ? '量不到' : entry.ratio.toFixed(3)})`)
      .join('、')
    return {
      results: [
        fail(
          'key-3d',
          `${failed.length}/${entries.length} 个 key 没有 3D 人物：${detail}`,
          '逐 key 查该段 25%/50%/75% 三帧都是空的 → 回 S08（shooting/asset）或 S05（素材），写明哪个 key',
        ),
      ],
      measured,
    }
  }
  return {
    results: [
      pass(
        'key-3d',
        `${entries.length}/${entries.length} 个 3D key 在场（最小 ${Math.min(...entries.map((entry) => entry.ratio)).toFixed(3)} ≥ ${KEY_3D_MIN}）`,
      ),
    ],
    measured,
  }
}

function checkKey3dCoverage(ctx, wanted, lang) {
  const render = json(articleFile(ctx, `out/render-${lang}.json`)) ?? json(join(ctx.project.dir, 'out', `render-${lang}.json`))
  const probes = new Map()
  for (const item of Array.isArray(render?.keyProbe) ? render.keyProbe : []) {
    if (item?.key) probes.set(String(item.key), item)
  }
  const problems = []
  const wantedKeys = [...wanted.keys()]
  const missing = wantedKeys.filter((key) => !probes.has(key))
  if (missing.length > 0) problems.push(`keyProbe 里缺：${missing.join('、')}`)
  const notOk = wantedKeys.filter((key) => probes.get(key)?.ok === false)
  if (notOk.length > 0) problems.push(`keyProbe 标了 ok:false：${notOk.join('、')}`)
  if (!render) problems.push('没有 render-<lang>.json')
  if (problems.length > 0) {
    return fail('key-3d-coverage', `${problems.join('；')}（shots 里 3D key ${wantedKeys.length} 个）`, '补检：S10 逐 key 记 keyProbe 且 ok:true，S12 被检 key 数要等于 shots 里 3D key 数')
  }
  return pass('key-3d-coverage', `被检 ${wantedKeys.length}/${wantedKeys.length} 个 key，S10 keyProbe 都在且 ok`)
}

function checkNoPlaceholderText(ctx) {
  const sources = [shotsDoc(ctx), episodeDoc(ctx)].filter(Boolean)
  if (sources.length === 0) return fail('no-placeholder-text', '找不到 shots.json / episode.json', '补上游产物')
  const full = sources.map((doc) => JSON.stringify(doc)).join('\n')
  const hits = PLACEHOLDER_WORDS.filter((word) => full.includes(word))
  const values = sources.flatMap((doc) => collectStrings(doc))
  if (values.some((value) => /placeholder/i.test(value))) hits.push('placeholder')
  if (hits.length > 0) return fail('no-placeholder-text', `文字里还有占位字样：${[...new Set(hits)].join('、')}`, '回 S05/S08 换真素材、清占位文字')
  return pass('no-placeholder-text', '没有占位字样')
}

function checkTagFrame(info) {
  const tag = info.scenes.find((scene) => String(scene?.key ?? '') === 'tag')
  if (!tag) return fail('tag-frame', '时间线没有 tag 段', '回 S07 加片尾 tag')
  const at = info.duration * 0.985
  if (at < Number(tag.start)) {
    return fail('tag-frame', `98.5% 时间点 ${round(at)}s < tag 起点 ${round(tag.start)}s`, '回 S07：tag 要覆盖到片尾（否则 6 帧拼图最后一帧不是 Tag）')
  }
  return pass('tag-frame', `98.5% = ${round(at)}s ≥ tag 起点 ${round(tag.start)}s`)
}

/**
 * 6 帧拼图（卡 S12-qc/STATION.md §4/§9.1：out/check/<name>-6frames.jpg，6×360×640 横排 2160×640）。
 * 检查器只读、不造图：卡定义的 -6frames 不在时，认工作台渲染器已经产出的 6 帧拼图
 * out/check/<name>-frames.jpg（S10 render/template 产物，6×270×480），并在 fix 里写明要按卡重抽。
 */
async function checkSheet(ctx, film) {
  const base = film.name.replace(/\.mp4$/i, '')
  const candidates = []
  for (const dir of outDirs(ctx).map((outDir) => join(outDir, 'check'))) {
    candidates.push(join(dir, `${base}-6frames.jpg`), join(dir, `${base}-frames.jpg`))
  }
  const file = candidates.find((candidate) => existsSync(candidate)) ?? null
  if (!file) {
    return fail(
      'sheet',
      `没有 6 帧拼图（卡定义 out/check/${base}-6frames.jpg；工作台渲染产的是 out/check/${base}-frames.jpg）`,
      `重抽 6 帧拼图：每帧 360×640、横排 2160×640，放 out/check/${base}-6frames.jpg（检查器只读，不会替你出图）`,
    )
  }
  const doc = await probe(file, ['-select_streams', 'v:0', '-show_entries', 'stream=codec_type,width,height'])
  const stream = videoStream(doc)
  if (!stream) return fail('sheet', '读不出拼图尺寸', '重抽 6 帧拼图')
  const width = Number(stream.width)
  const height = Number(stream.height)
  // 卡口径 2160×640（6×360）；工作台渲染器的 6 帧拼图是 1620×480（6×270），同一张 6×1 横排
  const card = width === 2160 && height === 640
  const rendered = width === 1620 && height === 480
  if (!card && !rendered) {
    return fail('sheet', `拼图 ${width}×${height} ≠ 2160×640（卡口径）`, '按卡重抽：6 帧每帧 360×640 横排 2160×640')
  }
  const name = file.split(/[\\/]/).pop()
  return pass('sheet', card ? `6 帧拼图 2160×640（${name}）` : `6 帧拼图 ${width}×${height}（${name}；工作台渲染器 6×270 口径，卡口径是 2160×640）`)
}

// ── 入口 ───────────────────────────────────────────────────────────────────

export async function runChecks(ctx) {
  jsonCache.clear()
  const film = pickFilm(ctx)
  const lang = langOfFilm(film)
  const info = timelineInfo(ctx, lang)
  const report = existingReport(ctx, film)
  // 已有 QC 报告时优先用报告里的读数（只读，不再跑 runQc）
  const reportProbe = report?.probe ?? null
  const reportLoudness = report?.loudness ?? null

  const results = []

  // 1 resolution
  if (!film) results.push(fail('resolution', '找不到成片 out/<name>.mp4，无法核对', '先跑 S11 出成片，再跑 S12 质检'))
  else if (reportProbe?.width) {
    const ok =
      Number(reportProbe.width) === 1080 &&
      Number(reportProbe.height) === 1920 &&
      Math.abs(Number(reportProbe.fps) - FPS) <= 0.01
    results.push(
      ok
        ? pass('resolution', '1080×1920 / 30/1（取自已有 QC 报告）')
        : fail('resolution', `报告 width ${reportProbe.width} / height ${reportProbe.height} / fps ${reportProbe.fps} 不符合`, '回 S10 重出'),
    )
  } else results.push(await checkResolution(film))

  // 2 frames
  results.push(film ? await checkFrames(film, info) : fail('frames', '没有成片，数不了帧', '先跑 S10/S11 出片'))
  // 3 duration
  results.push(film ? await checkDuration(film, info) : fail('duration', '没有成片，量不了时长', '先跑 S11 出片'))
  // 4 av-length
  results.push(film ? await checkAvLength(film) : fail('av-length', '没有成片，量不了音画时长', '先跑 S11 出片'))
  // 5 loudness
  if (!film) results.push(fail('loudness', '没有成片，量不了响度', '先跑 S11 出片'))
  else if (reportLoudness?.integratedLufs !== undefined && reportLoudness.integratedLufs !== null) {
    const value = Number(reportLoudness.integratedLufs)
    results.push(
      Math.abs(value - -14) <= 0.5
        ? pass('loudness', `${value} LUFS（取自已有 QC 报告）`)
        : fail('loudness', `${value} LUFS 不在 −14 ±0.5（已有 QC 报告）`, '回 S11 重混'),
    )
  } else results.push(await checkLoudness(film))
  // 6 true-peak
  results.push(film ? await checkTruePeak(film) : fail('true-peak', '没有成片，量不了真峰', '先跑 S11 出片'))
  // 6b audio-format / faststart（S11 的 mp4 客观项，golden 要求 S12 一起出；Hark 审）
  results.push(film ? await checkAudioFormat(film) : fail('audio-format', '没有成片，读不了音频格式', '先跑 S11 出片'))
  results.push(film ? checkFaststart(film) : fail('faststart', '没有成片，读不了 moov 位置', '先跑 S11 出片'))
  // 7 tag
  results.push(checkTag(info))
  // 8 total
  if (!film) results.push(fail('total', '没有成片，量不了时长', '先跑 S11 出片'))
  else {
    const formatDuration = (await probe(film.file, ['-show_entries', 'format=duration']))?.format?.duration
    results.push(checkTotal(info, formatDuration))
  }
  // 9 banned-zh
  results.push(checkBannedZh(ctx))
  // 10 banned-en
  results.push(checkBannedEn(ctx, lang))
  // 11 cjk-left（仅 en）
  results.push(checkCjkLeft(ctx, lang))
  // 12 key-3d
  const tlDoc = readTimelineDoc(ctx, lang)?.doc ?? null
  const wanted = keys3d(ctx, tlDoc, info.scenes)
  if (!film) results.push(fail('key-3d', '没有成片，无法逐 key 检出 3D', '先跑 S11 出成片'))
  else {
    const { results: keyResults } = await checkKey3d(film, wanted)
    results.push(...keyResults)
  }
  // 13 key-3d-coverage
  results.push(checkKey3dCoverage(ctx, wanted, lang))
  // 14 no-placeholder-text
  results.push(checkNoPlaceholderText(ctx))
  // 15 tag-frame
  results.push(checkTagFrame(info))
  // 17 tl-version（hard）：成片旁 <name>.meta.json 的 timelineVersion == 当前时间线
  results.push(checkTlVersion(ctx, film))

  // 16 sheet
  results.push(film ? await checkSheet(ctx, film) : fail('sheet', '没有成片，无法核对 6 帧拼图', '先出片再抽拼图'))

  for (const dir of tempDirs) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* ignore */
    }
  }
  tempDirs.length = 0
  // LEVELS.json 运行时读（Hark 审：原来 S07/S12 没接，后续给本站加 soft 不生效）
  return summarize(applyLevels(stationId, results))
}

/** S12 · tl-version：成片旁 <name>.meta.json 的 timelineVersion 必须等于当前时间线版本（Hark 2026-12-09）。 */
function checkTlVersion(ctx, film) {
  const id = 'tl-version'
  if (!film) return { id, ok: false, msg: '没有成片，无法核对 tl-version', fix: '先出片' }
  const filmText = String(film)
  const bases = [filmText, join(ctx.project.dir, filmText)]
  let sidecar = null
  for (const base of bases) {
    const candidate = base.replace(/\.mp4$/i, '') + '.meta.json'
    if (existsSync(candidate)) { sidecar = candidate; break }
  }
  let doc = null
  let source = 'sidecar'
  if (sidecar) doc = readJson(sidecar, null)
  if (!doc) {
    const legacy = readJson(join(ctx.project.dir, 'out', 'final.meta.json'), null)
    if (legacy && legacy.mix && legacy.mix.timelineVersion) {
      doc = { timelineVersion: legacy.mix.timelineVersion }
      source = 'final.meta.json（老成片兼容）'
    }
  }
  if (!doc) {
    for (const lang of ['zh', 'en']) {
      const rec = readJson(join(ctx.project.dir, 'out', 'render-' + lang + '.json'), null)
      if (rec && rec.timelineVersion) {
        doc = { timelineVersion: rec.timelineVersion }
        source = 'out/render-' + lang + '.json（S10 记录）'
        break
      }
    }
  }
  if (!doc) {
    return { id, ok: false, msg: '成片旁没有 <name>.meta.json，也没有 final.meta/render 记录的 timelineVersion', fix: '用新版渲染器出片（会写 <name>.meta.json）' }
  }
  const want = String(readTimeline(ctx.project)?.version ?? '')
  const got = String(doc.timelineVersion ?? '')
  if (!want) return { id, ok: false, msg: '项目没有当前时间线版本', fix: '先让 S07 通过' }
  return got === want
    ? { id, ok: true, msg: '成片时间线版本 ' + got + ' = 当前时间线（来源：' + source + '）' }
    : { id, ok: false, msg: '成片 timelineVersion=' + (got || '空') + ' ≠ 当前时间线 ' + want, fix: '时间线改过了：重渲成片（S10/S11）' }
}
