/**
 * W9 工位检查器：S10-render（渲染编码）。
 *
 * 逐条实现 stations/S10-render/STATION.md §9.1 的机器检查：
 *  - gate-final-copy / gate-assets / gate-no-placeholder / gate-keys / gate-review / gate-fresh
 *  - parts / frames / spec / timeline-version / key-3d-probe / cleanup
 *
 * 产物位置（按 Hark 卡与工作台约定）：
 *  - 自动站产物在项目 `out/`：out/render-<lang>.json、out/video-<lang>.h264；
 *  - 上游（S07 时间线、S08 shots.json、S09 review.json）从 stations/<站>/<版本>/ 读；
 *  - 本工位 versionDir 里若也快照了 out/ 产物，优先读 versionDir。
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { readJson } from '../../atomic.js'
import { runProcess } from '../../exec.js'
import { readTimeline } from '../../timeline.js'
import {
  fail,
  pass,
  readOut,
  summarize,
  upstreamJson,
  warn,
  sceneList,
} from './_shared.js'

export const stationId = 'S10-render'

const VIDEO_W = 1080
const VIDEO_H = 1920
const FPS = 30
const PART_SIZE = 300
const KEY_3D_MIN = 0.02
const PLACEHOLDER_ZH = ['占位', '待渲染', '待换', 'NOT RENDERED', 'not rendered']
const THREE_D_TYPES = new Set(['clip', 'ab-cut', 'compare', 'tiles'])

const jsonCache = new Map()

/** 带缓存的 JSON 读取（不崩：坏 JSON 返回 null）。 */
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

function text(file) {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

function round(value, digits = 3) {
  const factor = 10 ** digits
  return Math.round(Number(value) * factor) / factor
}

function tail(value, length = 160) {
  const textValue = String(value ?? '').replace(/\s+/g, ' ').trim()
  return textValue.length <= length ? textValue : `…${textValue.slice(-length)}`
}

/** 动画产物目录：先 versionDir/out，后 project/out。 */
function outDir(ctx) {
  const inVersion = join(ctx.versionDir, 'out')
  if (existsSync(inVersion)) return inVersion
  return join(ctx.project.dir, 'out')
}

/** 某 lang 的渲染记录：versionDir/out 优先，项目 out 兜底。 */
function readRender(ctx, lang) {
  return json(join(ctx.versionDir, 'out', `render-${lang}.json`)) ?? json(join(ctx.project.dir, 'out', `render-${lang}.json`))
}

/** 某 lang 的视频流文件：versionDir 优先，项目 out 兜底。 */
function videoFile(ctx, lang) {
  for (const file of [join(ctx.versionDir, 'out', `video-${lang}.h264`), join(ctx.project.dir, 'out', `video-${lang}.h264`)]) {
    if (existsSync(file)) return file
  }
  return null
}

/** out/ 下出现过的 lang（按 render-<lang>.json / video-<lang>.h264 扫）。 */
function renderLangs(ctx) {
  const langs = new Set()
  for (const dir of [join(ctx.versionDir, 'out'), join(ctx.project.dir, 'out')]) {
    if (!existsSync(dir)) continue
    for (const name of safeReadDir(dir)) {
      const match = /^render-([a-z]{2})\.json$/.exec(name) ?? /^video-([a-z]{2})\.h264$/.exec(name)
      if (match) langs.add(match[1])
    }
  }
  return [...langs].sort((a, b) => (a === 'zh' ? -1 : b === 'zh' ? 1 : a.localeCompare(b)))
}

function safeReadDir(dir) {
  try {
    return readdirSync(dir)
  } catch {
    return []
  }
}

/** 读当前时间线（tl-<lang>.json）：项目时间线版本目录 / S07 版本目录 / assets/ 兜底。 */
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

/** timelineVersion 口径：S07 版本号 / 时间线指纹前 16 位 / 时间线自带版本字段，任一相等即算同源。 */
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

function timelineFingerprint(doc) {
  if (!doc || typeof doc !== 'object') return null
  const subset = {}
  for (const key of ['duration', 'totalSeconds', 'scenes', 'voice', 'subs', 'beats']) {
    if (doc[key] !== undefined) subset[key] = doc[key]
  }
  return createHash('sha256').update(canonical(subset)).digest('hex').slice(0, 16)
}

/** 当前时间线的综合信息（scenes / duration / 版本号集合）。 */
function currentTimeline(ctx, lang = 'zh') {
  const found = readTimelineDoc(ctx, lang)
  const tl = readTimeline(ctx.project, { lang })
  const doc = found?.doc ?? null
  const scenes = sceneList(doc) ?? (tl.scenes ?? [])
  const duration = Number(doc?.duration ?? doc?.totalSeconds ?? tl.totalSeconds ?? 0)
  const versions = [ctx.project.stage('timeline')?.version, tl.version, doc?.timelineVersion, doc?.version]
    .filter(Boolean)
    .map(String)
  const fingerprint = timelineFingerprint(doc)
  if (fingerprint) versions.push(fingerprint)
  return { found, doc, scenes, duration, versions: [...new Set(versions)] }
}

function shotsDoc(ctx) {
  return upstreamJson(ctx, 'S08-shots', 'shots.json') ?? readOut(ctx, 'shots.json')
}

function episodeDoc(ctx) {
  return (
    readOut(ctx, 'episode.json') ??
    upstreamJson(ctx, 'S05-import', 'episode.json') ??
    upstreamJson(ctx, 'S08-shots', 'episode.json')
  )
}

/** shots.json 里引用的素材 id（asset/assetA/assetB/wrong/right/items[].asset/appClip）。 */
function assetIds(shots) {
  const ids = new Set()
  const rows = Array.isArray(shots?.keys) ? shots.keys : []
  for (const row of rows) {
    for (const shot of Array.isArray(row?.shots) ? row.shots : []) {
      for (const field of ['asset', 'assetA', 'assetB', 'wrong', 'right', 'appClip']) {
        const value = shot?.[field]
        if (typeof value === 'string' && value.trim()) ids.add(value.trim())
      }
      for (const item of Array.isArray(shot?.items) ? shot.items : []) {
        if (typeof item?.asset === 'string' && item.asset.trim()) ids.add(item.asset.trim())
      }
    }
  }
  return [...ids]
}

/** 含 3D 镜头（clip/ab-cut/compare/tiles）的 key。 */
function keys3d(shots) {
  const keys = []
  for (const row of Array.isArray(shots?.keys) ? shots.keys : []) {
    const shotsList = Array.isArray(row?.shots) ? row.shots : []
    if (shotsList.some((shot) => THREE_D_TYPES.has(String(shot?.type ?? '')))) keys.push(String(row?.key ?? ''))
  }
  return keys.filter(Boolean)
}

/** 递归收集 JSON 里的字符串值（key 命中 skip(key) 的整枝跳过）。 */
function collectStrings(value, options = {}, out = []) {
  const skip = options.skip ?? (() => false)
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

/** ffprobe 一段：返回 stream/format JSON，失败给 null。 */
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

function packetCount(doc) {
  const stream = videoStream(doc)
  const value = Number(stream?.nb_read_packets)
  return Number.isFinite(value) ? value : null
}

function fpsOf(stream) {
  const raw = String(stream?.r_frame_rate ?? stream?.avg_frame_rate ?? '')
  if (!raw || raw === '0/0') return null
  const [num, den] = raw.split('/').map(Number)
  if (!den) return null
  return round(num / den, 3)
}

function framesDirOf(ctx, render) {
  const candidates = []
  for (const key of ['framesDir', 'frames_dir', 'frameDir']) {
    const value = render?.[key]
    if (typeof value !== 'string' || !value.trim()) continue
    candidates.push(isAbsolute(value) ? value : join(ctx.project.dir, value))
  }
  candidates.push(
    join(ctx.versionDir, 'frames'),
    join(ctx.project.dir, 'frames'),
    join(ctx.project.dir, 'out', 'frames'),
  )
  return candidates
}

function countJpgs(dir) {
  let count = 0
  const stack = [dir]
  while (stack.length > 0) {
    const base = stack.pop()
    for (const name of safeReadDir(base)) {
      const full = join(base, name)
      let stat
      try {
        stat = statSync(full)
      } catch {
        continue
      }
      if (stat.isDirectory()) stack.push(full)
      else if (/\.jpe?g$/i.test(name)) count += 1
    }
  }
  return count
}

/** 组装本次检查的上下文（只读）。 */
function buildContext(ctx) {
  const langs = renderLangs(ctx)
  const preferred = langs.length > 0 ? langs : ['zh']
  const renders = new Map()
  const videos = new Map()
  for (const lang of preferred) {
    renders.set(lang, readRender(ctx, lang))
    videos.set(lang, videoFile(ctx, lang))
  }
  const timeline = currentTimeline(ctx, 'zh')
  return { langs: preferred, renders, videos, timeline }
}

// ── 逐条检查 ───────────────────────────────────────────────────────────────

function checkGateFinalCopy(ctx) {
  const record = ctx.state?.stations?.['S02-script']
  if (!record?.version) {
    return fail('gate-final-copy', 'S02 还没交件，无法确认口播已定稿', '等 S02 口播定稿（开哥确认通过）再渲染')
  }
  if (record.status === 'expired') {
    return fail('gate-final-copy', 'S02 已被标「过期」，口播不是当前定稿', '先把 S02 重做到通过，再渲染')
  }
  if (record.status !== 'passed') {
    return fail('gate-final-copy', `S02 状态是「${record.status}」，不是「通过（已定稿）」`, '等开哥定稿口播再渲')
  }
  return pass('gate-final-copy', `S02 ${record.version} 已定稿`)
}

function checkGateAssets(ctx) {
  const shots = shotsDoc(ctx)
  if (!shots) {
    return fail('gate-assets', '找不到 S08 通过的 shots.json，无法核对素材', '先让 S08 通过并交件（shots.json）')
  }
  const ids = assetIds(shots)
  if (ids.length === 0) return pass('gate-assets', 'shots.json 没有引用素材（无需核对）')
  const pose = readOut(ctx, 'assets/pose.json', null)
  const actions = pose?.actions ?? pose?.clips ?? {}
  const problems = []
  for (const id of ids) {
    const dir = join(ctx.project.dir, 'assets', 'pose', id)
    let frameCount = 0
    if (existsSync(dir)) {
      try {
        frameCount = readdirSync(dir).filter((name) => /\.(webp|png|jpe?g)$/i.test(name)).length
      } catch {
        frameCount = 0
      }
    }
    if (frameCount === 0) problems.push(`${id}（assets/pose/${id}/ 没有帧）`)
    else if (!actions?.[id]?.box) problems.push(`${id}（pose.json 没有 box）`)
  }
  if (problems.length > 0) {
    return fail('gate-assets', `缺 ${problems.length} 个素材：${problems.slice(0, 6).join('、')}`, '回 S05 导入缺的素材（帧 + pose.json box）')
  }
  return pass('gate-assets', `${ids.length} 个素材都有帧且 pose.json 有 box`)
}

function checkGateNoPlaceholder(ctx) {
  const episode = episodeDoc(ctx)
  const shots = shotsDoc(ctx)
  if (!episode) {
    return fail('gate-no-placeholder', '找不到 episode.json，无法核对占位开关', '交件 episode.json（所有 *Placeholder 为 false）')
  }
  const truthyKeys = []
  const walk = (value) => {
    if (Array.isArray(value)) {
      value.forEach(walk)
      return
    }
    if (!value || typeof value !== 'object') return
    for (const [key, item] of Object.entries(value)) {
      if (/placeholder/i.test(key) && item !== false) truthyKeys.push(key)
      walk(item)
    }
  }
  walk(episode)
  const shotText = shots ? JSON.stringify(shots) : ''
  const episodeText = JSON.stringify(episode)
  const full = `${shotText}\n${episodeText}`
  const hits = PLACEHOLDER_ZH.filter((word) => full.includes(word))
  // 键名本身含 Placeholder，所以英文 placeholder 只看值
  const values = collectStrings(shots).concat(collectStrings(episode))
  if (values.some((value) => /placeholder/i.test(value))) hits.push('placeholder')
  const problems = []
  if (truthyKeys.length > 0) problems.push(`占位开关没关：${[...new Set(truthyKeys)].slice(0, 6).join('、')}`)
  if (hits.length > 0) problems.push(`文本含占位字样：${[...new Set(hits)].join('、')}`)
  if (problems.length > 0) {
    return fail('gate-no-placeholder', problems.join('；'), '换上真素材、把 *Placeholder 开关改成 false，再重渲')
  }
  return pass('gate-no-placeholder', '没有占位开关和占位字样')
}

function checkGateKeys(ctx, timeline) {
  const shots = shotsDoc(ctx)
  if (!shots) return fail('gate-keys', '找不到 shots.json，无法核对段落键', '先让 S08 交件（shots.json）')
  if (timeline.scenes.length === 0) return fail('gate-keys', '找不到当前时间线，无法核对段落键', '先让 S07 交件（tl-zh.json）')
  const shotKeys = new Set((Array.isArray(shots.keys) ? shots.keys : []).map((row) => String(row?.key ?? '')).filter(Boolean))
  const tlKeys = new Set(timeline.scenes.map((scene) => String(scene?.key ?? '')).filter((key) => key && key !== 'tag'))
  const missing = [...tlKeys].filter((key) => !shotKeys.has(key))
  const extra = [...shotKeys].filter((key) => !tlKeys.has(key))
  if (missing.length > 0 || extra.length > 0) {
    const parts = []
    if (missing.length > 0) parts.push(`少 ${missing.join('、')}`)
    if (extra.length > 0) parts.push(`多 ${extra.join('、')}`)
    return fail('gate-keys', `shots 的 key 与时间线不一致：${parts.join('；')}`, '回 S08 按 S02 的 key 补/改 shots.json')
  }
  return pass('gate-keys', `${shotKeys.size} 个 key 与时间线完全一致（tag 除外）`)
}

function checkGateReview(ctx) {
  const record = ctx.state?.stations?.['S09-review']
  if (!record?.version) return fail('gate-review', 'S09 还没交件（没有关键帧自查），不能渲染', '重跑 S09（关键帧拼图自查）')
  if (record.status !== 'passed') {
    return fail('gate-review', `S09 状态是「${record.status}」，不是「通过」`, '重跑 S09 直到通过')
  }
  const review = upstreamJson(ctx, 'S09-review', 'review.json')
  if (!review) return fail('gate-review', 'S09 版本目录里没有 review.json', '重跑 S09 并交件 review.json')
  if (review.pass === false) return fail('gate-review', 'S09 的 review.json 判的是不通过（pass:false）', '按 review 的 fix 回对应站改，重跑 S09')
  const recorded = review.shotsVersion ?? review.meta?.shotsVersion ?? review.inputs?.shotsVersion ?? null
  const currentShots = ctx.state?.stations?.['S08-shots']?.version ?? null
  if (recorded && currentShots && String(recorded) !== String(currentShots)) {
    return fail(
      'gate-review',
      `S09 审的是 shots ${recorded}，现在是 ${currentShots}`,
      'shots 改过：重跑 S09（用当前 shots.json 重新拼图自查）',
    )
  }
  if (!recorded) {
    return warn('gate-review', `S09 ${record.version} 已通过；review.json 没记 shotsVersion，无法核对版本`, '建议 S09 交件时在 review.json 写 shotsVersion')
  }
  return pass('gate-review', `S09 ${record.version} 通过，审的是 shots ${recorded}（= 当前）`)
}

function checkGateFresh(ctx) {
  const records = ctx.state?.stations ?? {}
  const expired = Object.entries(records)
    .filter(([id, record]) => /^S0[1-9]-/.test(id) && record?.status === 'expired')
    .map(([id]) => id)
  if (expired.length > 0) {
    return fail('gate-fresh', `上游过期：${expired.join('、')}`, '先重做过期的上游工位，再渲染')
  }
  return pass('gate-fresh', '上游没有过期工位')
}

function checkParts(ctx, info) {
  const lang = info.langs[0] ?? 'zh'
  const render = info.renders.get(lang)
  if (!render) return fail('parts', `缺少 out/render-${lang}.json，无法核对分段`, '按卡写 render-<lang>.json（parts 每段帧数/起止）')
  const frames = Number(render.frames ?? 0)
  const n = frames > 0 ? frames : Math.round(info.timeline.duration * FPS)
  if (!(n > 0)) return fail('parts', 'render.json 没有 frames，时间线也没有 duration', '写清总帧数 N = round(duration×30)')
  const partSize = Number(render.partSize ?? PART_SIZE)
  const parts = Array.isArray(render.parts) ? render.parts : []
  if (parts.length === 0) return fail('parts', 'render.json 的 parts 为空', '按 segment = 300 帧补齐 parts')
  const expectCount = Math.ceil(n / partSize)
  const problems = []
  if (parts.length !== expectCount) problems.push(`段数 ${parts.length} ≠ ceil(${n}/${partSize})=${expectCount}`)
  const sorted = [...parts].sort((a, b) => Number(a.p ?? 0) - Number(b.p ?? 0))
  let cursor = 0
  for (const part of sorted) {
    const a = Number(part.a)
    const b = Number(part.b)
    const recorded = Number(part.frames)
    if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) {
      problems.push(`段${part.p} 起止不合法（${part.a}–${part.b}）`)
      continue
    }
    const expectedA = cursor
    const expectedB = Math.min(cursor + partSize, n)
    if (a !== expectedA || b !== expectedB) problems.push(`段${part.p} 应为 ${expectedA}–${expectedB}，实际 ${a}–${b}`)
    if (b - a > partSize) problems.push(`段${part.p} ${b - a} 帧 > ${partSize}`)
    if (Number.isFinite(recorded) && recorded !== b - a) problems.push(`段${part.p} frames=${recorded} ≠ b−a=${b - a}`)
    cursor = b
  }
  if (cursor !== n) problems.push(`最后一段结束于 ${cursor}，不是总帧数 ${n}`)
  if (problems.length > 0) {
    return fail('parts', problems.slice(0, 6).join('；'), '重渲出错的那段，parts 每段 ≤300 帧且 nb_read_packets = b−a')
  }
  return pass('parts', `${parts.length} 段 / ${n} 帧，每段 ≤${partSize}`)
}

async function checkFrames(ctx, info) {
  const problems = []
  for (const lang of info.langs) {
    const file = info.videos.get(lang)
    if (!file) {
      problems.push(`${lang} 缺 out/video-${lang}.h264`)
      continue
    }
    const probeDoc = await probe(file, [
      '-select_streams', 'v:0', '-count_packets',
      '-show_entries', 'stream=codec_type,nb_read_packets', '-show_entries', 'format=duration',
    ])
    const count = probeDoc ? packetCount(probeDoc) : null
    const timeline = currentTimeline(ctx, lang)
    const expected = Math.round(Number(timeline.duration) * FPS)
    const render = info.renders.get(lang)
    const recorded = Number(render?.frames ?? 0)
    if (!probeDoc) problems.push(`${lang} ffprobe 读不出视频流（文件坏或 ffprobe 缺失）`)
    else if (count === null) problems.push(`${lang} 数不到视频包数`)
    else if (count !== expected) problems.push(`${lang} ${count} 帧 ≠ round(${round(timeline.duration, 3)}×30)=${expected}`)
    if (recorded > 0 && count !== null && recorded !== count) problems.push(`${lang} render.json frames=${recorded} ≠ 视频包数 ${count}`)
  }
  if (problems.length > 0) return fail('frames', problems.join('；'), '查哪段少帧，补渲那一段；render.json 的 frames 要与包数一致')
  return pass('frames', `${info.langs.map((lang) => `${lang} ${round(info.timeline.duration, 3)}s`).join(' / ')} 帧数对得上`)
}

async function checkSpec(ctx, info) {
  const problems = []
  let checked = 0
  for (const lang of info.langs) {
    const file = info.videos.get(lang)
    if (!file) continue
    const probeDoc = await probe(file, [
      '-select_streams', 'v:0',
      '-show_entries',
      'stream=codec_type,codec_name,profile,level,width,height,r_frame_rate,has_b_frames,pix_fmt,color_range,color_space',
    ])
    const stream = videoStream(probeDoc)
    if (!stream) {
      problems.push(`${lang} ffprobe 读不出视频流`)
      continue
    }
    checked += 1
    if (Number(stream.width) !== VIDEO_W) problems.push(`${lang} 宽 ${stream.width} ≠ ${VIDEO_W}`)
    if (Number(stream.height) !== VIDEO_H) problems.push(`${lang} 高 ${stream.height} ≠ ${VIDEO_H}`)
    const fps = fpsOf(stream)
    // 裸 h264（Annex-B）没有容器级帧率：ffmpeg 的 raw demuxer 常把 30 fps 报成 60/1（field rate 口径）。
    // 所以 .h264 允许 30/1 或 60/1；真正的 30 fps 由 S12 量成片 mp4 再确认。
    const rawH264 = /\.h264$/i.test(file)
    if (fps === null) problems.push(`${lang} 读不到帧率`)
    else if (Math.abs(fps - FPS) > 0.01 && !(rawH264 && Math.abs(fps - FPS * 2) <= 0.01)) {
      problems.push(`${lang} 帧率 ${stream.r_frame_rate} ≠ 30/1`)
    }
    if (stream.codec_name !== 'h264') problems.push(`${lang} 编码 ${stream.codec_name} ≠ h264`)
    if (!String(stream.profile ?? '').toLowerCase().includes('high')) problems.push(`${lang} profile ${stream.profile} ≠ High`)
    const level = String(stream.level ?? '')
    if (level !== '41' && level !== '4.1') problems.push(`${lang} level ${level} ≠ 41`)
    if (Number(stream.has_b_frames ?? 0) !== 0) problems.push(`${lang} has_b_frames=${stream.has_b_frames} ≠ 0`)
    if (stream.pix_fmt !== 'yuv420p') problems.push(`${lang} pix_fmt ${stream.pix_fmt} ≠ yuv420p`)
    if (String(stream.color_range ?? '') !== 'tv') problems.push(`${lang} color_range ${stream.color_range} ≠ tv`)
    if (String(stream.color_space ?? '') !== 'bt709') problems.push(`${lang} color_space ${stream.color_space} ≠ bt709`)
  }
  if (checked === 0) return fail('spec', '没有可检的视频流文件', '先跑 S10 渲染出 out/video-<lang>.h264')
  if (problems.length > 0) return fail('spec', problems.slice(0, 8).join('；'), '用卡 §5.3 ② 的原参数重编（1080×1920/30 fps/x264 High 4.1/bf 0/yuv420p/bt709/tv）')
  return pass('spec', '1080×1920 30 fps h264 High 4.1 / bf 0 / yuv420p / bt709 / tv 全对')
}

function checkTimelineVersion(info) {
  const problems = []
  for (const lang of info.renders.keys()) {
    const render = info.renders.get(lang)
    if (!render) continue
    const timeline = info.timeline
    const value = render.timelineVersion
    if (!value) {
      problems.push(`${lang} render.json 没写 timelineVersion`)
      continue
    }
    if (!timeline.versions.includes(String(value))) {
      problems.push(`${lang} timelineVersion=${value} ≠ 当前 ${timeline.versions[0] ?? '未知'}`)
    }
  }
  if (problems.length > 0) return fail('timeline-version', problems.join('；'), '时间线变了 → 整片重渲，并在 render.json 写当前 timelineVersion')
  if (info.renders.size === 0) return fail('timeline-version', '缺少 render-<lang>.json', '写渲染记录（含 timelineVersion）')
  return pass('timeline-version', `render.json 的 timelineVersion = 当前时间线（${info.timeline.versions[0] ?? 'v001'}）`)
}

function checkKey3dProbe(ctx, info) {
  const shots = shotsDoc(ctx)
  if (!shots) return fail('key-3d-probe', '找不到 shots.json，无法列出要检的 3D key', '先让 S08 交件（shots.json）')
  const wanted = keys3d(shots)
  if (wanted.length === 0) return pass('key-3d-probe', 'shots.json 没有 3D 镜头，无需探测')
  const lang = info.langs[0] ?? 'zh'
  const render = info.renders.get(lang)
  if (!render) return fail('key-3d-probe', `缺少 out/render-${lang}.json 的 keyProbe`, '渲染时逐 key 记 3D 探测值（subjectRatio）')
  const probes = new Map()
  for (const item of Array.isArray(render.keyProbe) ? render.keyProbe : []) {
    if (item?.key) probes.set(String(item.key), item)
  }
  const problems = []
  const low = []
  for (const key of wanted) {
    const entry = probes.get(key)
    if (!entry) {
      problems.push(`${key} 没有 keyProbe`)
      continue
    }
    if (entry.ok === false) problems.push(`${key} keyProbe 标了 ok:false`)
    const ratio = Number(entry.subjectRatio)
    if (!Number.isFinite(ratio)) problems.push(`${key} keyProbe 没有 subjectRatio`)
    else if (ratio < KEY_3D_MIN) low.push(`${key}(${ratio.toFixed(3)})`)
  }
  if (low.length > 0) problems.push(`subjectRatio < ${KEY_3D_MIN}：${low.join('、')}`)
  if (problems.length > 0) {
    return fail(
      'key-3d-probe',
      problems.slice(0, 6).join('；'),
      '这一 key 没画出 3D：查 asset id、键名，停下不再往下渲（EP.109 教训）',
    )
  }
  return pass('key-3d-probe', `${wanted.length}/${wanted.length} 个 3D key 探测值都 ≥ ${KEY_3D_MIN}`)
}

function checkCleanup(ctx, info) {
  const remains = []
  const seen = new Set()
  for (const lang of info.langs) {
    const render = info.renders.get(lang)
    for (const dir of framesDirOf(ctx, render)) {
      if (seen.has(dir) || !existsSync(dir)) continue
      seen.add(dir)
      const count = countJpgs(dir)
      if (count > 0) remains.push(`${dir} 里还有 ${count} 张 jpg`)
    }
  }
  if (remains.length > 0) return fail('cleanup', remains.join('；'), '每段编完、数包对了就删 jpg；全片完成后删掉整个帧目录')
  return pass('cleanup', '没有残留的帧 jpg')
}

// ── 入口 ───────────────────────────────────────────────────────────────────

export async function runChecks(ctx) {
  jsonCache.clear()
  const info = buildContext(ctx)
  const results = [
    checkGateFinalCopy(ctx),
    checkGateAssets(ctx),
    checkGateNoPlaceholder(ctx),
    checkGateKeys(ctx, info.timeline),
    checkGateReview(ctx),
    checkGateFresh(ctx),
  ]
  results.push(checkParts(ctx, info))
  results.push(await checkFrames(ctx, info))
  results.push(await checkSpec(ctx, info))
  results.push(checkTimelineVersion(info))
  results.push(checkKey3dProbe(ctx, info))
  results.push(checkCleanup(ctx, info))
  return summarize(results)
}

