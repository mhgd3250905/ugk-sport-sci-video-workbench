// W9 工位检查器：S08-shots（按 stations/S08-shots/STATION.md §6.1 的机器检查逐条实现）
//
// 口径以 Hark 经验卡为准；examples/ref_check_shots.py 是参考实现（正例 EP.05/04/03/EP.01-fixed 0 FAIL、
// EP.05 v2.1 ex3 反例 7 FAIL）。参考实现「未覆盖」的 5 项在这里补上：
//   讲解帧对 sections、camera A/B、方向一致（path 轨迹）、events 落地、tiles 格数。
//
// 输入：
//  - shots.json：只从 ctx.versionDir 读（模型工位产物快照）
//  - 上游：S07-timeline/tl-zh.json（scenes/beats）、S03-storyboard/storyboard.json（events）、
//          S02-script/script.json | lines/zh.json（口播原文，names 核对）
//  - 素材：项目 media/index.json（S05 产物）优先；没有时退回 assets/pose.json + assets/pose/<id>/
//          keypoints 从 index 的 keypoints 路径 / assets/kp-<id>.json / assets/pose/<id>/ 找
//
// 每条检查一个 id，结果 {id, ok, msg, fix?}；warn = ok:true + level:'warn'。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { readJson } from '../../atomic.js'
import { applyLevels, fail, findBannedEn, findBannedZh, pass, summarize, upstreamJson, warn } from './_shared.js'

export const stationId = 'S08-shots'

const FPS = 30
const TOL = 1 / FPS + 1e-6

/** SHOTS.md §1 位置预设：[中心 x, 中心 y, 方框边长]。 */
const PLACES = {
  full: [540, 905, 980],
  close: [540, 905, 1250],
  left: [300, 905, 560],
  right: [780, 905, 560],
  top: [540, 760, 700],
  bottom: [540, 1100, 700],
}
/** 人物外框：超出 = FAIL / WARN（字幕从 y1272 起）。 */
const FIG_HARD = [560, 1290]
const FIG_SOFT = [600, 1270]
const EDGE_FADE = 0.2

/** 引擎另外认的推算点：需要素材里有这些基本关节。 */
const DERIVED = {
  chest: ['leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'],
  pelvis: ['leftHip', 'rightHip'],
  neck: ['leftShoulder', 'rightShoulder'],
}

/** 文字长度上限（中文按非空白字符数）。 */
const LIMITS = { title: 10, chip: 8, section: 16, stamp: 5, 'arc-arrow': 6, 'line-arrow': 8, muscle: 8 }
const TEXT_TYPES = new Set(['title', 'chip', 'stamp'])
const MAIN_TYPES = new Set(['clip', 'ab-cut', 'compare', 'tiles', 'section', 'app'])
const OVER_TYPES = new Set([
  // SHOTS.md §3
  'title', 'chip', 'stamp', 'ring', 'arc-arrow', 'line-arrow', 'muscle', 'checklist', 'tempo', 'question',
  // 卡第 9 节 ⊕ / 引擎命名（两套都放行）
  'view', 'joint-line', 'mark', 'timer', 'sectionBar', 'camLabel', 'jointLine', 'verdict', 'dose',
])
/** 主镜头必填参数（SHOTS.md §2）。 */
const MAIN_REQUIRED = {
  clip: ['asset'],
  'ab-cut': ['assetA', 'assetB', 'cut'],
  compare: ['wrong', 'right'],
  tiles: ['items'],
  section: ['title'],
  app: ['appClip'],
}
/** 叠加层必填参数（SHOTS.md §3 + 卡 §9；宽松，只卡壳子最关键的字段）。 */
const OVER_REQUIRED = {
  title: ['text'],
  chip: ['text'],
  stamp: ['text'],
  ring: ['joint'],
  'arc-arrow': ['joint', 'dir'],
  'line-arrow': ['from', 'to'],
  checklist: ['items'],
  tempo: ['segments'],
  view: ['text'],
  'joint-line': ['joints'],
  mark: ['joint'],
  timer: ['value'],
}

const CHECK_IDS = [
  'schema', 'coverage', 'time', 'assets', 'joints', 'frames', 'sections', 'hold', 'ab-cut',
  'abcut-tc', 'compare', 'section', 'tiles', 'direction', 'position', 'text-length', 'text-layers', 'names',
  'events', 'banned',
]
const CHECK_LABEL = {
  schema: '镜头/叠加结构与必填参数',
  coverage: '每个非 tag key 有主镜头、首尾相接',
  time: '时间写法都能解析且不越界',
  assets: '镜头引用的素材都在素材库',
  joints: '关节/推算点都在素材 keypoints 里',
  frames: '帧号在源帧范围内',
  sections: '讲解帧对 sections',
  hold: '静止段 ≤ 2 s',
  'ab-cut': 'ab-cut 切点与 B 起动',
  'abcut-tc': 'ab-cut 切点 = S07 cuts[key].tc',
  compare: '错/对同机位同帧数、两边都 drive',
  section: '段落标题卡 ≤1.2 s 且后接素材',
  tiles: '小窗 2–4 格、素材存在',
  direction: '方向弧与 keypoints 轨迹一致',
  position: '人物外框在安全区',
  'text-length': '叠加文字长度',
  'text-layers': '同时 ≤2 个文字层',
  names: '名字都写 @name 且与口播一字不差',
  events: 'storyboard events 都落地',
  banned: '画面文字无禁词',
}

/**
 * 检查器入口。
 * @param {{project: import('../../project.js').Project, station: any, version: string, versionDir: string, state: any}} ctx
 */
export function runChecks(ctx) {
  const state = createState()

  const shots = readVersionJson(ctx, 'shots.json')
  if (!shots || typeof shots !== 'object') {
    state.fail('schema', '版本目录里没有 shots.json（或不是合法 JSON）', '按 S08 卡把 shots.json 写到项目根后再交件')
    return state.done()
  }
  const rows = Array.isArray(shots.keys) ? shots.keys.filter((row) => row && typeof row === 'object') : []
  if (rows.length === 0) {
    state.fail('schema', 'shots.json 没有 keys（或 keys 不是数组）', '加 keys: [{key, shots: [...]}]')
    return state.done()
  }

  const timeline = normalizeTimeline(upstreamJson(ctx, 'S07-timeline', 'tl-zh.json'))
  const storyboard = upstreamJson(ctx, 'S03-storyboard', 'storyboard.json')
  const scriptTexts = readScriptTexts(ctx, timeline)
  const catalog = buildCatalog(ctx, state)

  const names = shots.names && typeof shots.names === 'object' ? shots.names : {}
  const nameIndex = buildNameIndex(names)
  const isPartial = Boolean(shots._partial)
  const keysSeen = new Set()
  const parsedKeys = []

  for (const row of rows) {
    const key = String(row.key ?? '').trim()
    if (!key) {
      state.fail('schema', '有个 key 条目没写 key', '每个条目写 key（S02 定的那组，全程不变）')
      continue
    }
    if (keysSeen.has(key)) state.fail('schema', `${key} 重复出现`, '一个 key 只能有一个条目')
    keysSeen.add(key)
    const scene = timeline?.scenes?.[key] ?? null
    if (timeline && !scene) {
      state.fail('schema', `${key} 不在时间线（scenes 里没有这个 key）`, 'key 用 S02/S07 定的那组，一个不改')
      continue
    }
    const parsed = parseKey(key, row, scene, timeline?.beats?.[key] ?? null)
    parsedKeys.push(parsed)
  }

  // ── 逐 key 检查 ────────────────────────────────────────────────────────
  for (const parsed of parsedKeys) {
    checkSchema(state, parsed)
    checkCoverage(state, parsed, isPartial, timeline)
    checkTime(state, parsed)
    checkAssetsAndJoints(state, parsed, catalog)
    checkFrames(state, parsed, catalog)
    checkSections(state, parsed, catalog)
    checkHold(state, parsed, timeline)
    checkAbCut(state, parsed, catalog, timeline?.cuts ?? {})
    checkCompare(state, parsed, catalog)
    checkSectionShots(state, parsed)
    checkTiles(state, parsed)
    checkDirection(state, parsed, catalog)
    checkPosition(state, parsed, catalog)
    checkTextLength(state, parsed, names)
    checkTextLayers(state, parsed)
    checkNames(state, parsed, names, nameIndex, scriptTexts)
    checkEvents(state, parsed, storyboard)
    checkBanned(state, parsed, shots.names)
  }

  // ── 覆盖：时间线里有、shots 里没有的 key ────────────────────────────────
  if (timeline) {
    for (const key of Object.keys(timeline.scenes)) {
      if (key === 'tag' || keysSeen.has(key) || isPartial) continue
      state.fail('coverage', `时间线里的 ${key} 没有写镜头`, '每个非 tag key 至少 1 个主镜头')
    }
  } else {
    state.warn('time', '没有 tl-zh.json（上游 S07 未通过 / 版本缺失）：时间、静止时长、ab-cut 等按秒的检查跳过；先让 S07 通过再查', '先跑 S07 生成 assets/tl-zh.json')
    state.warn('coverage', '没有 tl-zh.json：只能查结构，查不了「每个 time key 都有镜头」', '先让 S07 通过')
  }

  return state.done()
}

// ════════════════════════════════════════════════════════════════════════
// 结果收集
// ════════════════════════════════════════════════════════════════════════
function createState() {
  const fails = new Map()
  const warns = new Map()
  const push = (map, id, msg, fix) => {
    if (!map.has(id)) map.set(id, { msgs: [], fix: '' })
    const bucket = map.get(id)
    if (bucket.msgs.length < 8) bucket.msgs.push(msg)
    if (!bucket.fix && fix) bucket.fix = fix
  }
  return {
    fail: (id, msg, fix) => push(fails, id, msg, fix),
    warn: (id, msg, fix) => push(warns, id, msg, fix),
    done: () => {
      const results = []
      for (const id of CHECK_IDS) {
        if (fails.has(id)) {
          const bucket = fails.get(id)
          const more = bucket.msgs.length >= 8 ? '（还有更多）' : ''
          results.push(fail(id, `${bucket.msgs.join('；')}${more}`, bucket.fix || `按 S08 卡「${CHECK_LABEL[id]}」一条条改`))
        } else if (warns.has(id)) {
          const bucket = warns.get(id)
          results.push(warn(id, bucket.msgs.join('；'), bucket.fix || `S09 重点看：${CHECK_LABEL[id]}`))
        } else {
          results.push(pass(id, `${CHECK_LABEL[id]}：通过`))
        }
      }
      // LEVELS.json 运行时读：后段 S06–S14 的 hard id 即使检查器给 WARN 也按 FAIL（Hark 审）
      return summarize(applyLevels(stationId, results))
    },
  }
}

// ════════════════════════════════════════════════════════════════════════
// 输入读取 / 归一化
// ════════════════════════════════════════════════════════════════════════
function readVersionJson(ctx, rel) {
  const dir = ctx?.versionDir ? String(ctx.versionDir) : ''
  if (!dir) return null
  const file = join(dir, rel)
  if (!existsSync(file)) return null
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

function readProjectJson(ctx, rel) {
  const file = join(ctx.project.dir, rel)
  if (!existsSync(file)) return null
  return readJson(file, null)
}

/** tl-zh.json → { scenes:{key:[起,止]}, beats:{key:[秒]} }；兼容数组/对象两种写法。 */
function normalizeTimeline(tl) {
  if (!tl || typeof tl !== 'object') return null
  const scenes = {}
  const readPair = (value) => {
    if (Array.isArray(value) && value.length >= 2) {
      const a = Number(value[0])
      const b = Number(value[1])
      return Number.isFinite(a) && Number.isFinite(b) ? [a, b] : null
    }
    if (value && typeof value === 'object') {
      const a = Number(value.start)
      const b = Number(value.end)
      return Number.isFinite(a) && Number.isFinite(b) ? [a, b] : null
    }
    return null
  }
  if (Array.isArray(tl.scenes)) {
    for (const scene of tl.scenes) {
      if (!scene || typeof scene !== 'object') continue
      const pair = readPair(scene)
      if (pair) scenes[String(scene.key ?? scene.scene ?? '')] = pair
    }
  } else if (tl.scenes && typeof tl.scenes === 'object') {
    for (const [key, value] of Object.entries(tl.scenes)) {
      const pair = readPair(value)
      if (pair) scenes[key] = pair
    }
  }
  const beats = {}
  if (Array.isArray(tl.beats)) {
    for (const entry of tl.beats) {
      if (entry && typeof entry === 'object' && Array.isArray(entry.beats) && entry.key) {
        beats[String(entry.key)] = entry.beats.map(Number).filter((n) => Number.isFinite(n))
      }
    }
  } else if (tl.beats && typeof tl.beats === 'object') {
    for (const [key, value] of Object.entries(tl.beats)) {
      if (Array.isArray(value)) beats[key] = value.map(Number).filter((n) => Number.isFinite(n))
    }
  }
  if (Object.keys(scenes).length === 0) return null
  return {
    scenes,
    beats,
    subs: tl.subs,
    // 卡结构新增 cuts（S07 算的 ab-cut 切点）：abcut-tc 检查用
    cuts: tl.cuts && typeof tl.cuts === 'object' ? tl.cuts : {},
    totalSeconds: Number(tl.totalSeconds ?? tl.duration ?? 0),
  }
}

/** 口播原文（names 核对用）：S02 script.json / lines/zh.json；没有就用时间线的 subs 拼。 */
function readScriptTexts(ctx, timeline) {
  const texts = new Map()
  const add = (key, text) => {
    if (!key || typeof text !== 'string') return
    const current = texts.get(key) ?? ''
    texts.set(key, `${current}${text}`)
  }
  const script = upstreamJson(ctx, 'S02-script', 'script.json')
    ?? upstreamJson(ctx, 'S02-script', 'lines-zh.json')
    ?? upstreamJson(ctx, 'S02-script', 'zh.json')
  const lines = Array.isArray(script) ? script : script?.lines
  if (Array.isArray(lines)) {
    for (const line of lines) {
      if (!line || typeof line !== 'object') continue
      add(String(line.key ?? ''), String(line.text ?? ''))
    }
  }
  if (texts.size === 0 && Array.isArray(timeline?.subs)) {
    for (const sub of timeline.subs) {
      if (!Array.isArray(sub)) continue
      add(String(sub[3] ?? sub[sub.length - 1] ?? ''), String(sub[0] ?? ''))
    }
  }
  return texts
}

// ════════════════════════════════════════════════════════════════════════
// 素材目录（media/index.json 优先，assets/pose.json 兜底）
// ════════════════════════════════════════════════════════════════════════
function buildCatalog(ctx, state) {
  const catalog = new Map()
  const notes = { source: null, keypointsWarned: new Set(), boxWarned: new Set() }
  const media = readProjectJson(ctx, join('media', 'index.json'))
  if (media && typeof media === 'object') {
    notes.source = 'media'
    const list = []
    if (Array.isArray(media.clips)) list.push(...media.clips)
    else if (Array.isArray(media.assets)) list.push(...media.assets)
    else if (Array.isArray(media.items)) list.push(...media.items)
    else if (media.assets && typeof media.assets === 'object') {
      for (const [id, value] of Object.entries(media.assets)) list.push({ id, ...(value ?? {}) })
    } else if (media.actions && typeof media.actions === 'object') {
      for (const [id, value] of Object.entries(media.actions)) list.push({ id, ...(value ?? {}) })
    }
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue
      const id = String(raw.id ?? raw.asset ?? raw.name ?? '').trim()
      if (!id) continue
      const entry = normalizeAssetEntry(ctx, id, raw)
      mergeEntry(catalog, id, entry)
      // 渲染机交付 index.json 是 id + camera 两份（t-supported-db-pronation A/B）
      const camera = String(raw.camera ?? raw.shot ?? '').trim()
      if (camera && !id.endsWith(`-${camera}`)) mergeEntry(catalog, `${id}-${camera}`, { ...entry, id: `${id}-${camera}`, camera })
    }
  }
  const pose = readProjectJson(ctx, join('assets', 'pose.json'))
  if (pose && typeof pose === 'object') {
    notes.source = notes.source ?? 'pose'
    const actions = pose.actions && typeof pose.actions === 'object' ? pose.actions : pose
    for (const [id, raw] of Object.entries(actions)) {
      if (id.startsWith('_') || !raw || typeof raw !== 'object') continue
      mergeEntry(catalog, id, normalizeAssetEntry(ctx, id, { id, ...raw }))
    }
  }
  notes.state = state
  notes.ctx = ctx
  return { map: catalog, notes }
}

function mergeEntry(catalog, id, entry) {
  const current = catalog.get(id)
  if (!current) {
    catalog.set(id, entry)
    return
  }
  const merged = { ...entry }
  for (const [field, value] of Object.entries(current)) {
    if (merged[field] === undefined || merged[field] === null || (Array.isArray(merged[field]) && merged[field].length === 0)) {
      merged[field] = value
    }
  }
  catalog.set(id, merged)
}

const SECTIONS_MAP = {
  首静: 'stillIn', 'still-in': 'stillIn', stillIn: 'stillIn', start: 'down',
  下: 'down', down: 'down',
  停: 'hold', hold: 'hold',
  回: 'up', up: 'up',
  尾静: 'stillOut', 'still-out': 'stillOut', stillOut: 'stillOut',
  静止: 'still', 循环: 'loop', 推镜: 'zoom', 转台: 'turntable', 滑手: 'slide', 定格: 'freeze',
}

function normalizeAssetEntry(ctx, id, raw) {
  const step = Number(raw.step) || 1
  const frames = Number(raw.frames)
  const importedFrames = Number(raw.importedFrames)
  // media/index.json（S05）：frames = 30fps 源帧数，importedFrames = 导入帧数
  // pose.json / pose-boxes：frames = 导入帧数，源帧数 = (frames−1)×step+1
  let sourceFrames = null
  if (Number.isFinite(frames) && Number.isFinite(importedFrames)) sourceFrames = frames
  else if (Number.isFinite(frames) && step > 1) sourceFrames = (frames - 1) * step + 1
  else if (Number.isFinite(frames)) sourceFrames = frames
  const sections = normalizeSections(raw.sections)
  const camera = String(raw.camera ?? raw.shot ?? '').trim() || cameraFromId(id)
  const box = Array.isArray(raw.box) && raw.box.length >= 4 ? raw.box.slice(0, 4).map(Number) : null
  return {
    id,
    sourceFrames,
    step,
    frames: Number.isFinite(frames) ? frames : null,
    fps: Number(raw.fps) || null,
    camera,
    box: box && box.every(Number.isFinite) ? box : null,
    sections,
    joints: Array.isArray(raw.joints) ? raw.joints.map(String) : [],
    keypoints: typeof raw.keypoints === 'string' ? raw.keypoints : '',
    status: raw.status ? String(raw.status) : (raw.placeholder ? 'placeholder' : ''),
    raw,
  }
}

function cameraFromId(id) {
  const m = /[-_]([AB])$/.exec(String(id))
  return m ? m[1] : ''
}

function normalizeSections(raw) {
  const out = {}
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue
      const name = SECTIONS_MAP[String(item.phase ?? item.name ?? '').trim()]
      const start = Number(item.startFrame)
      const end = Number(item.endFrame)
      if (!name || !Number.isFinite(start) || !Number.isFinite(end)) continue
      out[name] = { startFrame: start, endFrame: end }
    }
  } else if (raw && typeof raw === 'object') {
    for (const [name, value] of Object.entries(raw)) {
      const mapped = SECTIONS_MAP[name] ?? name
      if (!value || typeof value !== 'object') continue
      const start = Number(value.startFrame ?? value.start)
      const end = Number(value.endFrame ?? value.end)
      if (!Number.isFinite(start) || !Number.isFinite(end)) continue
      out[mapped] = { startFrame: start, endFrame: end }
    }
  }
  return out
}

// ── keypoints ──────────────────────────────────────────────────────────
const KP_CACHE = new WeakMap()

function keypointsOf(ctx, catalog, assetId) {
  if (!catalog) return null
  const entry = catalog.map.get(assetId)
  if (!entry) return null
  let cache = KP_CACHE.get(catalog)
  if (!cache) {
    cache = new Map()
    KP_CACHE.set(catalog, cache)
  }
  if (cache.has(assetId)) return cache.get(assetId)
  const kp = loadKeypoints(ctx, entry)
  cache.set(assetId, kp)
  return kp
}

function loadKeypoints(ctx, entry) {
  const projectDir = ctx.project.dir
  const candidates = []
  const pushCandidate = (file) => {
    if (file && !candidates.includes(file)) candidates.push(file)
  }
  if (entry.keypoints) {
    const rel = String(entry.keypoints)
    pushCandidate(join(projectDir, rel))
    pushCandidate(join(projectDir, rel.replace(/^src[\\/]/, '')))
    pushCandidate(join(projectDir, 'assets', basename(rel)))
    pushCandidate(join(projectDir, 'media', basename(rel)))
  }
  pushCandidate(join(projectDir, 'assets', `kp-${entry.id}.json`))
  pushCandidate(join(projectDir, 'media', `kp-${entry.id}.json`))
  pushCandidate(join(projectDir, 'assets', 'pose', entry.id, 'keypoints.json'))
  pushCandidate(join(projectDir, 'assets', 'pose', entry.id, `${entry.id}.kp.json`))
  let file = candidates.find((candidate) => existsSync(candidate)) ?? null
  if (!file) {
    const dir = join(projectDir, 'assets', 'pose', entry.id)
    if (existsSync(dir)) {
      try {
        const found = readdirSync(dir).find((name) => /\.json$/i.test(name))
        if (found) file = join(dir, found)
      } catch {
        /* ignore */
      }
    }
  }
  if (!file) return null
  let doc = null
  try {
    doc = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
  return normalizeKeypoints(doc, entry.joints)
}

function normalizeKeypoints(doc, fallbackJoints = []) {
  if (!doc || typeof doc !== 'object') return null
  const joints = Array.isArray(doc.joints) ? doc.joints.map(String) : fallbackJoints.slice()
  const frames = doc.frames
  if (!Array.isArray(frames) || frames.length === 0) {
    return joints.length ? { joints, frameCount: 0, coordsAt: () => null } : null
  }
  const coordsAt = (index) => {
    const frame = frames[Math.max(0, Math.min(frames.length - 1, Math.round(Number(index) || 0)))]
    if (!frame) return null
    const map = new Map()
    if (Array.isArray(frame)) {
      // 形态 A：[[x,y], ...] 与 joints 顺序对齐；或 [{joint,x,y}] 式
      frame.forEach((value, i) => {
        if (Array.isArray(value) && value.length >= 2) {
          map.set(joints[i] ?? `j${i}`, toPixels(value[0], value[1]))
        } else if (value && typeof value === 'object') {
          const name = value.joint ?? value.name ?? joints[i]
          map.set(String(name), toPixels(value.x ?? value[0], value.y ?? value[1]))
        }
      })
    } else if (frame && typeof frame === 'object') {
      // 形态 B：渲染机 raw kp（{i,kp:{joint:[x,y]}}）
      const source = frame.kp && typeof frame.kp === 'object' ? frame.kp : frame
      for (const [name, value] of Object.entries(source)) {
        if (Array.isArray(value) && value.length >= 2) map.set(name, toPixels(value[0], value[1]))
        else if (value && typeof value === 'object') map.set(name, toPixels(value.x, value.y))
      }
    }
    return map.size ? map : null
  }
  return { joints: joints.length ? joints : [...(coordsAt(0)?.keys() ?? [])], frameCount: frames.length, coordsAt }
}

function toPixels(x, y) {
  const nx = Number(x)
  const ny = Number(y)
  const px = Math.abs(nx) <= 1.5 ? nx * 720 : nx
  const py = Math.abs(ny) <= 1.5 ? ny * 720 : ny
  return [px, py]
}

function kpJointsOf(ctx, catalog, assetId) {
  const entry = catalog?.map.get(assetId)
  const kp = keypointsOf(ctx, catalog, assetId)
  const joints = new Set()
  for (const joint of entry?.joints ?? []) joints.add(joint)
  for (const joint of kp?.joints ?? []) joints.add(joint)
  return { joints, known: joints.size > 0 || Boolean(kp) }
}

// ════════════════════════════════════════════════════════════════════════
// 单 key 解析（时间 + 主镜头 + 叠加层）
// ════════════════════════════════════════════════════════════════════════
function createTimeResolver(key, scene, beats) {
  const [s0, s1] = scene
  return (value) => {
    const raw = String(value ?? '').trim()
    const match = /^(start|end|b(\d+))([+-]\d+(?:\.\d+)?)?$/.exec(raw)
    if (!match) {
      throw new Error(`看不懂的时间 ${JSON.stringify(raw)}（只能写 start / end / bN，可加偏移如 b2+0.3）`)
    }
    const offset = match[3] ? Number(match[3]) : 0
    if (match[1] === 'start') return s0 + offset
    if (match[1] === 'end') return s1 + offset
    const n = Number(match[2])
    if (!Array.isArray(beats) || beats.length === 0) {
      throw new Error(`${raw}：时间线里没有 ${key} 的 beats`)
    }
    if (n >= beats.length) throw new Error(`${raw}：${key} 只有 b0..b${beats.length - 1}`)
    return Number(beats[n]) + offset
  }
}

function parseKey(key, row, scene, beats) {
  const parsed = {
    key,
    row,
    scene,
    beats,
    T: scene ? createTimeResolver(key, scene, beats) : null,
    shots: [],
    overlays: [],
    timeErrors: [],
  }
  const mains = Array.isArray(row.shots) ? row.shots : []
  mains.forEach((shot, index) => {
    if (!shot || typeof shot !== 'object') {
      parsed.timeErrors.push(`shots[${index}] 不是对象`)
      return
    }
    const entry = { index, shot, type: String(shot.type ?? ''), f0: null, f1: null, overlays: [] }
    if (parsed.T) {
      try {
        entry.f0 = parsed.T(shot.from ?? 'start')
        entry.f1 = parsed.T(shot.to ?? 'end')
      } catch (error) {
        parsed.timeErrors.push(`shots[${index}.from/to]：${error.message}`)
      }
    }
    const overlays = Array.isArray(shot.overlays) ? shot.overlays : []
    overlays.forEach((overlay, j) => {
      if (!overlay || typeof overlay !== 'object') {
        parsed.timeErrors.push(`shots[${index}].overlays[${j}] 不是对象`)
        return
      }
      const item = { shot: entry, index: j, o: overlay, type: String(overlay.type ?? ''), at: null, until: null }
      if (parsed.T) {
        try {
          item.at = parsed.T(overlay.at ?? 'start')
          item.until = overlay.until !== undefined ? parsed.T(overlay.until) : null
        } catch (error) {
          parsed.timeErrors.push(`shots[${index}].overlays[${j}]：${error.message}`)
        }
      }
      entry.overlays.push(item)
      parsed.overlays.push(item)
    })
    parsed.shots.push(entry)
  })
  // 叠加层默认 until = 所在主镜头 to
  for (const item of parsed.overlays) {
    if (item.until === null && item.shot?.f1 !== null && item.shot?.f1 !== undefined) item.until = item.shot.f1
  }
  return parsed
}

// ════════════════════════════════════════════════════════════════════════
// schema
// ════════════════════════════════════════════════════════════════════════
function checkSchema(state, parsed) {
  const { key, row, shots } = parsed
  const mains = Array.isArray(row.shots) ? row.shots : []
  if (mains.length === 0) state.fail('coverage', `${key}：没有主镜头`, '每个 key 至少 1 个主镜头')
  for (const item of parsed.shots) {
    const { shot, type, index } = item
    if (!MAIN_TYPES.has(type)) {
      state.fail('schema', `${key} 的 ${type || '（没写 type 的）'} 不在 SHOTS.md 主镜头类型里`, '主镜头只能用 clip / ab-cut / compare / tiles / section / app')
      continue
    }
    for (const field of MAIN_REQUIRED[type] ?? []) {
      if (shot[field] === undefined || shot[field] === null || shot[field] === '') {
        state.fail('schema', `${key} 的 ${type} 缺 ${field}`, `补上 ${type}.${field}`)
      }
    }
    if (type === 'tiles' && !Array.isArray(shot.items)) state.fail('schema', `${key} 的 tiles 缺 items 数组`, 'tiles 要 2–4 个 {asset,label,at}')
    if (type === 'section' && !String(shot.title ?? '').trim()) state.fail('schema', `${key} 的 section 缺 title`, 'section 至少写 title（可再写 step）')
    for (const overlay of item.overlays) {
      const { o, type: overlayType } = overlay
      if (!OVER_TYPES.has(overlayType)) {
        state.fail('schema', `${key} 的叠加类型 ${overlayType || '（空）'} 不在 SHOTS.md / 卡第 9 节里`, '叠加只能用 SHOTS.md §3 + 卡第 9 节 ⊕ 的类型')
        continue
      }
      for (const field of OVER_REQUIRED[overlayType] ?? []) {
        if (o[field] === undefined || o[field] === null || o[field] === '') {
          state.fail('schema', `${key} 的 ${overlayType} 缺 ${field}`, `补上 ${overlayType}.${field}`)
        }
      }
      if (overlayType === 'muscle' && o.region === undefined && o.joint === undefined) {
        state.fail('schema', `${key} 的 muscle 缺 region 或 joint`, 'muscle 写 region（forearm/serratus/…）或 joint')
      }
    }
    // 叠加层 on 只能是 A/B/wrong/right
    for (const overlay of item.overlays) {
      const on = overlay.o?.on
      if (on !== undefined && !['A', 'B', 'wrong', 'right'].includes(String(on))) {
        state.fail('schema', `${key} 的叠加 on=${on} 不合法`, 'on 只能写 A / B / wrong / right')
      }
    }
    // items 每格要有 asset
    if (type === 'tiles' && Array.isArray(shot.items)) {
      shot.items.forEach((tile, i) => {
        if (!tile || typeof tile !== 'object') state.fail('schema', `${key} 的 tiles.items[${i}] 不是对象`, 'tiles 每格写 {asset,label,at}')
        else if (!tile.asset) state.fail('schema', `${key} 的 tiles.items[${i}] 缺 asset`, 'tiles 每格写素材 id')
      })
    }
    void index
  }
  const allSection = parsed.shots.length > 0 && parsed.shots.every((item) => item.type === 'section')
  if (allSection) state.fail('section', `${key} 只有 section 镜头（没有动作画面）`, 'section ≤1.2s，后面紧跟有素材的镜头')
}

// ════════════════════════════════════════════════════════════════════════
// coverage
// ════════════════════════════════════════════════════════════════════════
function checkCoverage(state, parsed, isPartial, timeline) {
  if (!timeline || !parsed.scene) return
  if (parsed.shots.length === 0) return
  const [s0, s1] = parsed.scene
  const spans = parsed.shots.filter((item) => item.f0 !== null && item.f1 !== null)
  if (spans.length === 0) return
  const first = spans[0]
  const last = spans[spans.length - 1]
  if (Math.abs(first.f0 - s0) > TOL) {
    state.fail('coverage', `${parsed.key}：第一个主镜头从 ${formatSec(first.f0)} 开始，场景从 ${formatSec(s0)}`, '第一个主镜头 from 写 start（或按场景起）')
  }
  if (Math.abs(last.f1 - s1) > TOL) {
    state.fail('coverage', `${parsed.key}：最后一个主镜头到 ${formatSec(last.f1)}，场景到 ${formatSec(s1)}`, '最后一个主镜头 to 写 end')
  }
  for (let i = 0; i < spans.length - 1; i += 1) {
    const current = spans[i]
    const next = spans[i + 1]
    if (Math.abs(current.f1 - next.f0) > TOL) {
      state.fail('coverage', `${parsed.key}：镜头 ${formatSec(current.f1)} 和 ${formatSec(next.f0)} 没接上（${formatSec(Math.abs(next.f0 - current.f1))} 空档/重叠）`, '上一个 to = 下一个 from')
    }
  }
  void isPartial
}

// ════════════════════════════════════════════════════════════════════════
// time（解析 + 越界 + drive 时间倒退）
// ════════════════════════════════════════════════════════════════════════
function checkTime(state, parsed) {
  if (!parsed.T) {
    // 没有时间线：至少查「时间写法能不能解析」（不写绝对秒）
    checkTimeSyntax(state, parsed)
    return
  }
  const { key, T, scene } = parsed
  const [s0, s1] = scene
  const timeRefs = []

  for (const error of parsed.timeErrors) state.fail('time', `${key}：${error}`, '时间只写 start/end/bN，可加偏移（如 b2+0.3、end-0.1）；bN 不能超过本 key 拍数')

  for (const item of parsed.shots) {
    const { shot, f0, f1, type } = item
    if (f0 !== null && f1 !== null) {
      if (f1 <= f0) state.fail('time', `${key}/${type}：to ${formatSec(f1)} 不晚于 from ${formatSec(f0)}`, '每个主镜头 to 必须晚于 from')
      if (f0 < s0 - TOL || f1 > s1 + TOL) {
        state.fail('time', `${key}/${type}：镜头 ${formatSec(f0)}–${formatSec(f1)} 越出场景 ${formatSec(s0)}–${formatSec(s1)}`, '镜头时间不越出本 key 场景')
      }
    }
    // cut / switch / wrongFrom / rightFrom
    for (const field of ['cut', 'switch', 'wrongFrom', 'rightFrom']) {
      if (shot[field] === undefined) continue
      try {
        const time = T(shot[field])
        timeRefs.push({ where: `${key}/${type}.${field}`, time, min: s0, max: s1 })
      } catch (error) {
        state.fail('time', `${key}/${type}.${field}：${error.message}`, '时间写法见 SHOTS.md §0')
      }
    }
    // play / playB / playWrong / playRight
    for (const field of ['play', 'playB', 'playWrong', 'playRight']) {
      const play = shot[field]
      if (!play || typeof play !== 'object') continue
      if (play.mode === 'drive') {
        const keys = Array.isArray(play.keys) ? play.keys : []
        if (keys.length === 0) state.fail('time', `${key}/${type}.${field} 的 drive 没有 keys`, 'drive 写 keys: [[时间, 帧], …]')
        let previous = null
        for (const driveKey of keys) {
          if (!Array.isArray(driveKey) || driveKey.length < 2) {
            state.fail('time', `${key}/${type}.${field} 的 drive key ${JSON.stringify(driveKey)} 不合法`, 'drive key 写 [时间, 帧]')
            continue
          }
          try {
            const time = T(driveKey[0])
            timeRefs.push({ where: `${key}/${type}.${field}`, time, min: s0, max: s1 })
            if (previous !== null && time < previous - 1e-6) {
              state.fail('time', `${key}/${type}.${field}：drive 时间倒退 ${formatSec(previous)}→${formatSec(time)}`, 'drive keys 按时间从小到大写')
            }
            previous = time
          } catch (error) {
            state.fail('time', `${key}/${type}.${field}：${error.message}`, 'drive 的时间写法见 SHOTS.md §0')
          }
        }
      } else if (play.mode === 'sections') {
        if (play.at !== undefined) {
          try {
            timeRefs.push({ where: `${key}/${type}.${field}.at`, time: T(play.at), min: s0, max: s1 })
          } catch (error) {
            state.fail('time', `${key}/${type}.${field}.at：${error.message}`, 'sections 的 at 用 bN')
          }
        }
      } else if (play.mode === 'loop' && Array.isArray(play.speedKeys)) {
        for (const speedKey of play.speedKeys) {
          if (!Array.isArray(speedKey) || speedKey.length < 2) {
            state.fail('time', `${key}/${type}.${field} 的 speedKeys ${JSON.stringify(speedKey)} 不合法`, 'speedKeys 写 [[时间, 倍速], …]')
            continue
          }
          try {
            timeRefs.push({ where: `${key}/${type}.${field}.speedKeys`, time: T(speedKey[0]), min: s0, max: s1 })
          } catch (error) {
            state.fail('time', `${key}/${type}.${field}.speedKeys：${error.message}`, 'speedKeys 的时间写法见 SHOTS.md §0')
          }
        }
      }
    }
    // tiles items / rows / app 分拍
    if (type === 'tiles') {
      for (const [i, tile] of (Array.isArray(shot.items) ? shot.items : []).entries()) {
        for (const field of ['at', 'labelAt']) {
          if (!tile || tile[field] === undefined) continue
          try {
            timeRefs.push({ where: `${key}/tiles.items[${i}].${field}`, time: T(tile[field]), min: s0, max: s1 })
          } catch (error) {
            state.fail('time', `${key}/tiles.items[${i}].${field}：${error.message}`, 'tiles 的 at 用 bN')
          }
        }
      }
      for (const [i, row] of (Array.isArray(shot.rows) ? shot.rows : []).entries()) {
        if (!row || row.at === undefined) continue
        try {
          timeRefs.push({ where: `${key}/tiles.rows[${i}].at`, time: T(row.at), min: s0, max: s1 })
        } catch (error) {
          state.fail('time', `${key}/tiles.rows[${i}].at：${error.message}`, 'rows 的 at 用 bN')
        }
      }
    }
    if (type === 'app') {
      const timelineFields = ['iconAt', 'nameAt', 'ctaAt']
      for (const field of timelineFields) {
        if (shot[field] === undefined) continue
        try {
          timeRefs.push({ where: `${key}/app.${field}`, time: T(shot[field]), min: s0, max: s1 })
        } catch (error) {
          state.fail('time', `${key}/app.${field}：${error.message}`, 'app 分拍时间用 bN')
        }
      }
      for (const [i, clip] of (Array.isArray(shot.clips) ? shot.clips : []).entries()) {
        if (!clip || clip.at === undefined) continue
        try {
          timeRefs.push({ where: `${key}/app.clips[${i}].at`, time: T(clip.at), min: s0, max: s1 })
        } catch (error) {
          state.fail('time', `${key}/app.clips[${i}].at：${error.message}`, 'app clips 的 at 用 bN')
        }
      }
    }
    // 叠加层 at / until
    for (const overlay of item.overlays) {
      const { o, type: overlayType, at, until } = overlay
      if (at === null) continue
      if (f0 !== null && at < f0 - TOL) {
        state.fail('time', `${key}/${overlayType}「${overlayText(o)}」at ${formatSec(at)} 早于所在主镜头 ${formatSec(f0)}`, '叠加层 at 不早于所在主镜头的 from')
      }
      if (until !== null && f1 !== null && until > f1 + TOL) {
        state.fail('time', `${key}/${overlayType}「${overlayText(o)}」until ${formatSec(until)} 晚于所在主镜头 ${formatSec(f1)}`, '叠加层 until 不晚于所在主镜头的 to')
      }
      if (until !== null && until <= at) {
        state.fail('time', `${key}/${overlayType}「${overlayText(o)}」until 不晚于 at`, 'until 要晚于 at，或直接不写')
      }
      timeRefs.push({ where: `${key}/${overlayType}「${overlayText(o)}」`, time: at, min: s0, max: s1 })
    }
  }
  for (const ref of timeRefs) {
    if (ref.time < ref.min - TOL || ref.time > ref.max + TOL) {
      state.fail('time', `${ref.where} 时间 ${formatSec(ref.time)} 越出场景 ${formatSec(ref.min)}–${formatSec(ref.max)}`, '时间不越出本 key 场景')
    }
  }
}

/** 时间写法语法检查（没有时间线时也能查「有没有写绝对秒」）。 */
function checkTimeSyntax(state, parsed) {
  const pattern = /^(start|end|b\d+)([+-]\d+(?:\.\d+)?)?$/
  for (const item of parsed.shots) {
    const { shot, type } = item
    for (const field of ['from', 'to', 'cut', 'switch', 'wrongFrom', 'rightFrom']) {
      if (shot[field] === undefined) continue
      if (!pattern.test(String(shot[field]).trim())) {
        state.fail('time', `${parsed.key}/${type}.${field}=${JSON.stringify(shot[field])} 看不懂`, '时间只写 start/end/bN，可加偏移（如 b2+0.3）；不写绝对秒')
      }
    }
    for (const field of ['play', 'playB', 'playWrong', 'playRight']) {
      const play = shot[field]
      if (!play || typeof play !== 'object') continue
      if (play.mode === 'drive' && Array.isArray(play.keys)) {
        for (const driveKey of play.keys) {
          if (Array.isArray(driveKey) && driveKey[0] !== undefined && !pattern.test(String(driveKey[0]).trim())) {
            state.fail('time', `${parsed.key}/${type}.${field}.keys 的时间 ${JSON.stringify(driveKey[0])} 看不懂`, 'drive 的时间只写 start/end/bN')
          }
        }
      }
      if (play.mode === 'sections' && play.at !== undefined && !pattern.test(String(play.at).trim())) {
        state.fail('time', `${parsed.key}/${type}.${field}.at=${JSON.stringify(play.at)} 看不懂`, 'sections 的 at 用 bN')
      }
    }
    for (const overlay of item.overlays) {
      for (const field of ['at', 'until']) {
        if (overlay.o[field] === undefined) continue
        if (!pattern.test(String(overlay.o[field]).trim())) {
          state.fail('time', `${parsed.key}/${overlay.type}.${field}=${JSON.stringify(overlay.o[field])} 看不懂`, '叠加层时间只写 start/end/bN')
        }
      }
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// assets & joints
// ════════════════════════════════════════════════════════════════════════
function shotAssetIds(shot) {
  const ids = []
  for (const field of ['asset', 'assetA', 'assetB', 'wrong', 'right']) {
    const value = shot[field]
    if (typeof value === 'string' && value.trim()) ids.push(value.trim())
  }
  for (const tile of Array.isArray(shot.items) ? shot.items : []) {
    if (tile && typeof tile.asset === 'string' && tile.asset.trim()) ids.push(tile.asset.trim())
  }
  return ids
}

function checkAssetsAndJoints(state, parsed, catalog) {
  const { key } = parsed
  const known = catalog.map
  if (known.size === 0) {
    state.warn('assets', '没有 media/index.json（S05 产物）也没有 assets/pose.json：素材 id 和关节都核不了', '先跑 S05 导入素材')
    state.warn('joints', '没有素材目录：关节核不了', '先跑 S05 导入素材（带 keypoints）')
    return
  }
  const unknownAssets = new Set()
  for (const item of parsed.shots) {
    for (const assetId of shotAssetIds(item.shot)) {
      const entry = known.get(assetId)
      if (!entry) {
        unknownAssets.add(assetId)
        if (catalog.notes.source === 'media') {
          state.fail('assets', `${key}：素材 ${assetId} 不在 media/index.json`, '素材 id 和 S05 导入的 index.json 一致（大小写、@版本去掉）')
        } else {
          state.warn('assets', `${key}：assets/pose.json 里没有 ${assetId}（没有 media/index.json 时只警告）`, '确认 S05 导入完成、素材 id 一致')
        }
        continue
      }
      if (String(entry.status).toLowerCase() === 'placeholder') {
        state.fail('assets', `${key}：素材 ${assetId} 还是占位（S05 还没导入真素材）`, '先让 S05 导入真素材，再排画面')
      }
    }
  }
  // 关节
  const checked = new Set()
  for (const overlay of parsed.overlays) {
    const { o, type } = overlay
    const target = targetAssetOf(overlay)
    if (!target) continue
    if (!known.has(target)) continue
    const { joints, known: jointsKnown } = kpJointsOf(catalog.notes.ctx, catalog, target)
    if (!jointsKnown) {
      if (!catalog.notes.keypointsWarned.has(target)) {
        catalog.notes.keypointsWarned.add(target)
        state.warn('joints', `${target} 没有 keypoints / joints 信息，关节名核不了（${key} 等）`, 'S05 导入时带 keypoints 文件')
      }
      continue
    }
    const refs = jointRefsOf(o, type)
    for (const ref of refs) {
      const label = `${key}/${type}「${overlayText(o)}」`
      if (typeof ref === 'string') {
        if (!hasJoint(joints, ref)) {
          if (!joints.has(ref)) {
            state.fail('joints', `${label}：${target} 没有关节 ${ref}（可用：${[...joints].slice(0, 12).join('、') || '无'}）`, `换成 ${target} keypoints 里有的关节；缺关节写 upstreamIssue S04-assets`)
          } else {
            state.fail('joints', `${label}：${target} 没有关节 ${ref}`, `换成 ${target} keypoints 里有的关节`)
          }
        }
      } else if (Array.isArray(ref)) {
        for (const joint of ref) {
          if (!hasJoint(joints, joint)) {
            state.fail('joints', `${label}：${target} 没有关节 ${joint}（可用：${[...joints].slice(0, 12).join('、') || '无'}）`, `换成 ${target} keypoints 里有的关节`)
          }
        }
      } else if (ref && typeof ref === 'object' && ref.joint) {
        if (!hasJoint(joints, ref.joint)) {
          state.fail('joints', `${label}：${target} 没有关节 ${ref.joint}（可用：${[...joints].slice(0, 12).join('、') || '无'}）`, `换成 ${target} keypoints 里有的关节`)
        }
      }
    }
    checked.add(target)
  }
  void checked
}

function targetAssetOf(overlay) {
  const shot = overlay.shot?.shot ?? {}
  const on = overlay.o?.on
  if (on) {
    const map = { A: shot.assetA, B: shot.assetB, wrong: shot.wrong, right: shot.right }
    const asset = map[String(on)]
    if (typeof asset === 'string' && asset.trim()) return asset.trim()
  }
  for (const field of ['asset', 'assetB', 'wrong', 'right', 'assetA']) {
    if (typeof shot[field] === 'string' && shot[field].trim()) return shot[field].trim()
  }
  return null
}

/** 叠加层里所有关节引用：string / [string] / {joint}/ {joints:[]}；坐标数组不算。 */
function jointRefsOf(overlay, type) {
  const refs = []
  const push = (value) => {
    if (value === undefined || value === null || value === '') return
    if (typeof value === 'string') refs.push(value)
    else if (Array.isArray(value)) {
      if (value.length > 0 && value.every((item) => typeof item === 'string')) refs.push(value)
    } else if (typeof value === 'object' && typeof value.joint === 'string') refs.push(value)
  }
  push(overlay.joint)
  if (type !== 'joint-line') {
    push(overlay.from)
    push(overlay.to)
    if (overlay.path && typeof overlay.path.joint === 'string') refs.push(overlay.path.joint)
  }
  if (Array.isArray(overlay.joints)) push(overlay.joints)
  return refs
}

function hasJoint(joints, joint) {
  if (joints.has(joint)) return true
  const derived = DERIVED[joint]
  return Boolean(derived && derived.every((basic) => joints.has(basic)))
}

// ════════════════════════════════════════════════════════════════════════
// frames
// ════════════════════════════════════════════════════════════════════════
function checkFrames(state, parsed, catalog) {
  const { key } = parsed
  for (const item of parsed.shots) {
    const { shot, type } = item
    const assetOf = (name) => {
      const value = shot[name]
      return typeof value === 'string' ? value.trim() : ''
    }
    const plays = [
      { play: shot.play, asset: assetOf('asset') || assetOf('assetA') },
      { play: shot.playB, asset: assetOf('assetB') },
      { play: shot.playWrong, asset: assetOf('wrong') },
      { play: shot.playRight, asset: assetOf('right') },
    ]
    for (const { play, asset } of plays) {
      if (!play || typeof play !== 'object' || !asset) continue
      const limit = sourceFramesOf(catalog, asset)
      if (play.mode === 'hold' && play.frame !== undefined) {
        checkFrameValue(state, `${key}/${type}.${asset} hold.frame`, play.frame, limit)
      }
      if (play.mode === 'drive' && Array.isArray(play.keys)) {
        for (const driveKey of play.keys) {
          if (Array.isArray(driveKey) && driveKey.length >= 2) {
            checkFrameValue(state, `${key}/${type}.${asset} drive 帧`, driveKey[1], limit)
          }
        }
      }
      if (play.mode === 'loop' && play.startFrame !== undefined) {
        checkFrameValue(state, `${key}/${type}.${asset} startFrame`, play.startFrame, limit)
      }
    }
    if (shot.restFrame !== undefined) {
      checkFrameValue(state, `${key}/${type}.restFrame`, shot.restFrame, sourceFramesOf(catalog, assetOf('assetA')))
    }
    for (const overlay of item.overlays) {
      if (overlay.o.frame === undefined) continue
      const target = targetAssetOf(overlay)
      checkFrameValue(state, `${key}/${overlay.type}「${overlayText(overlay.o)}」frame`, overlay.o.frame, sourceFramesOf(catalog, target))
    }
  }
}

function sourceFramesOf(catalog, assetId) {
  if (!assetId) return null
  const entry = catalog.map.get(assetId)
  return entry?.sourceFrames ?? null
}

function checkFrameValue(state, where, value, limit) {
  const frame = Number(value)
  if (!Number.isFinite(frame)) {
    state.fail('frames', `${where} ${JSON.stringify(value)} 不是数字`, '帧号写 30 fps 源帧号（整数）')
    return
  }
  if (!Number.isInteger(frame)) {
    state.fail('frames', `${where} ${frame} 不是整数`, '帧号是 30 fps 源帧号（0 ≤ 帧 ≤ frames−1）')
    return
  }
  if (limit === null || limit === undefined) return
  if (frame < 0 || frame > limit - 1) {
    state.fail('frames', `${where} ${frame} 超出 0..${limit - 1}`, '帧号从素材 media/index.json 的 frames 读，不估')
  }
}

// ════════════════════════════════════════════════════════════════════════
// 讲解帧对 sections
// ════════════════════════════════════════════════════════════════════════
function checkSections(state, parsed, catalog) {
  const { key } = parsed
  for (const item of parsed.shots) {
    const { shot, type } = item
    if (type === 'ab-cut') {
      const entryB = catalog.map.get(String(shot.assetB ?? ''))
      if (!entryB) continue
      const sections = entryB.sections ?? {}
      const down = sections.down
      const stillIn = sections.stillIn
      const playB = shot.playB
      if (down) {
        if (!playB || typeof playB !== 'object') {
          state.fail('sections', `${key}/${shot.assetB}：讲解型素材有 sections 但没有 playB（B 会自己循环播，相位会错）`, '给 B 写 playB: {mode:"drive", keys:[[…]]}，第一键帧 = 下.startFrame')
        } else if (playB.mode === 'drive' && Array.isArray(playB.keys) && playB.keys.length > 0) {
          const first = playB.keys[0]
          const firstFrame = Number(first?.[1])
          if (Number.isFinite(firstFrame) && Math.abs(firstFrame - down.startFrame) > 1) {
            state.fail('sections', `${key}：B 第一键应是 ${down.startFrame}（${sectionName('down')} 开始），现在 ${firstFrame}`, `playB.keys[0][1] = ${down.startFrame}`)
          }
        } else if (playB.mode === 'loop') {
          state.fail('sections', `${key}：B 用 loop 自己播（讲解型素材要按口播 drive 到 sections 帧）`, '改成 playB.mode = "drive"')
        }
      }
      if (stillIn && shot.restFrame !== undefined) {
        const frame = Number(shot.restFrame)
        if (Number.isFinite(frame) && (frame < stillIn.startFrame || frame > stillIn.endFrame)) {
          state.fail('sections', `${key}：restFrame ${frame} 不在 ${sectionName('stillIn')} ${stillIn.startFrame}–${stillIn.endFrame} 里`, `restFrame 取首静中间（例 ${Math.round((stillIn.startFrame + stillIn.endFrame) / 2)}）`)
        }
      }
    }
    const plays = [shot.play, shot.playB]
    for (const play of plays) {
      if (!play || typeof play !== 'object' || play.mode !== 'sections') continue
      const assetId = String(shot.asset ?? shot.assetB ?? '').trim()
      const entry = catalog.map.get(assetId)
      if (!entry) continue
      const order = Array.isArray(play.order) ? play.order : []
      if (order.length === 0) {
        state.fail('sections', `${key}：play.sections 没有 order`, 'order 写 ["down","hold","up"]')
        continue
      }
      for (const name of order) {
        const normalized = SECTIONS_MAP[String(name)] ?? String(name)
        if (!entry.sections?.[normalized]) {
          state.fail('sections', `${key}：sections order 里的 ${name} 在 ${assetId} 的 index.json 里没有对应段`, 'order 用 index.json 里真有的段名（down/hold/up）')
        }
      }
    }
  }
  // camera A/B（ab-cut）
  const cameraUnverified = new Set()
  for (const item of parsed.shots) {
    const { shot, type } = item
    if (type !== 'ab-cut') continue
    const entryA = catalog.map.get(String(shot.assetA ?? ''))
    const entryB = catalog.map.get(String(shot.assetB ?? ''))
    if (!entryA || !entryB) continue
    if (entryA.camera && entryB.camera) {
      if (entryA.camera !== 'A') state.fail('sections', `${key}：assetA ${shot.assetA} 的 camera=${entryA.camera}，不是 A`, 'ab-cut 的 A 必须用 camera A 的素材')
      if (entryB.camera !== 'B') state.fail('sections', `${key}：assetB ${shot.assetB} 的 camera=${entryB.camera}，不是 B`, 'ab-cut 的 B 必须用 camera B 的素材')
    } else {
      cameraUnverified.add(`${shot.assetA ?? ''}/${shot.assetB ?? ''}`)
    }
  }
  if (cameraUnverified.size > 0) {
    state.warn('sections', `${[...cameraUnverified].join('、')}：素材没有 camera 信息，ab-cut 的 A/B 机位没核`, 'media/index.json 里补 camera，或按交付 id 的 -A/-B 命名')
  }
}

function sectionName(key) {
  return { down: '下', hold: '停', up: '回', stillIn: '首静', stillOut: '尾静' }[key] ?? key
}

// ════════════════════════════════════════════════════════════════════════
// hold（静止段 ≤ 2 s；compare 定格每 ≤2 s 要有新叠加）
// ════════════════════════════════════════════════════════════════════════
function checkHold(state, parsed, timeline) {
  if (!timeline || !parsed.T) return
  const { key } = parsed
  for (const item of parsed.shots) {
    const { shot, type, f0, f1, overlays } = item
    if (f0 === null || f1 === null) continue
    const overlayTimes = overlays.map((overlay) => overlay.at).filter((value) => Number.isFinite(value))
    if (type === 'clip') {
      checkStill(state, {
        parsed, key, tag: 'clip', play: shot.play, f0, f1, overlayTimes, compare: false,
      })
    } else if (type === 'ab-cut') {
      const cut = resolveSoft(parsed, shot.cut)
      if (cut !== null) checkStill(state, { parsed, key, tag: 'A', play: { mode: 'hold' }, f0, f1: cut, overlayTimes, compare: false })
      checkStill(state, { parsed, key, tag: 'B', play: shot.playB, f0: cut ?? f0, f1, overlayTimes, compare: false })
    } else if (type === 'compare') {
      checkStill(state, { parsed, key, tag: 'wrong', play: shot.playWrong ?? shot.play, f0, f1, overlayTimes, compare: true })
      checkStill(state, { parsed, key, tag: 'right', play: shot.playRight ?? shot.play, f0, f1, overlayTimes, compare: true })
    }
  }
}

function checkStill(state, options) {
  const { parsed, key, tag, play, f0, f1, overlayTimes, compare } = options
  if (!play || typeof play !== 'object') return
  const isHold = play.mode === 'hold'
  const stills = []
  if (isHold) {
    stills.push([f0, f1])
  } else if (play.mode === 'drive' && Array.isArray(play.keys) && play.keys.length > 0) {
    const times = play.keys.map((driveKey) => resolveSoft(parsed, driveKey?.[0])).filter((value) => value !== null)
    if (times.length === 0) return
    stills.push([f0, Math.max(f0, times[0])])
    stills.push([Math.min(f1, times[times.length - 1]), f1])
    for (let i = 0; i < times.length - 1; i += 1) {
      if (play.keys[i]?.[1] === play.keys[i + 1]?.[1]) stills.push([times[i], times[i + 1]])
    }
  } else {
    return
  }
  for (const [rawStart, rawEnd] of stills) {
    const start = Math.max(f0, rawStart)
    const end = Math.min(f1, rawEnd)
    const duration = end - start
    if (!(duration > 2.0 + TOL)) continue
    if (!compare) {
      state.fail('hold', `${key}/${tag}：画面静止 ${formatSec(duration)}（${formatSec(start)}–${formatSec(end)}）> 2 s`, 'hold 改 ≤2 s，或用 drive 让中间有动作')
      continue
    }
    // compare 讲解定格可以停久，但每 ≤2 s 要有新叠加出现
    const events = [start, end, ...overlayTimes.filter((time) => time > start + 1e-6 && time < end - 1e-6)].sort((a, b) => a - b)
    let maxGap = 0
    for (let i = 0; i < events.length - 1; i += 1) maxGap = Math.max(maxGap, events[i + 1] - events[i])
    if (maxGap > 2.0 + TOL) {
      state.fail('hold', `${key}/${tag}：定格 ${formatSec(start)}–${formatSec(end)} 里有 ${formatSec(maxGap)} 没有新叠加（compare 定格每 ≤2 s 要来一个新叠加）`, '每 ≤2 s 加一个叠加（章/箭头/字）')
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// ab-cut
// ════════════════════════════════════════════════════════════════════════
function checkAbCut(state, parsed, catalog, cuts = {}) {
  if (!parsed.T) return
  const { key } = parsed
  for (const item of parsed.shots) {
    if (item.type !== 'ab-cut') continue
    const { shot, f0, f1 } = item
    const cut = resolveSoft(parsed, shot.cut)
    // abcut-tc（Hark 清单 4）：S07 卡结构 tl-zh.json 有 cuts[key].tc 时，画面切点必须用同一个值，
    // 误差 ≤ 1/30 s；否则时间线改了、shooting 没跟上，A/B 切点会错肩。
    const tc = Number(cuts?.[key]?.tc)
    if (Number.isFinite(tc)) {
      if (cut === null || !Number.isFinite(Number(cut))) {
        state.fail('abcut-tc', `${key}：tl-zh.json 的 cuts.${key}.tc=${tc}，但 shot 没有可解的 cut`, `shot.cut 直接用 ${tc}（或 bN 写法算出同一秒）`)
      } else if (Math.abs(Number(cut) - tc) > 1 / FPS + 1e-6) {
        state.fail(
          'abcut-tc',
          `${key}：shot.cut=${formatSec(Number(cut))} 与 tl-zh.json 的 cuts.${key}.tc=${formatSec(tc)} 差 ${formatSec(Math.abs(Number(cut) - tc))} > 1/30 s`,
          `shot.cut 改成 ${tc}（S07 按公式算的切点），或让 S07 重算时间线后同步；不要把 cut 写成旧值的 bN±偏移`,
        )
      }
    }
    if (!Number.isFinite(tc)) {
      state.fail('abcut-tc', `${key}：S07 时间线没有 cuts.${key}.tc（没有算切点），但 shots 里用了 ab-cut（A+B 结构）`, '让 S07 重算时间线（带 cuts）后同步切点；或改成单个 clip 镜头')
      continue
    }
    if (cut === null || f0 === null || f1 === null) continue
    const aHold = cut - f0
    if (aHold > 2.0 + TOL) {
      state.fail('hold', `${key}：A 全景停 ${formatSec(aHold)}，超过 2 s`, '切点按公式 min(b下压−0.15, max(start+1.5, b名字+0.8)) 提前')
    } else if (aHold < 1.2 - TOL) {
      state.fail('ab-cut', `${key}：A 全景只停 ${formatSec(aHold)}，要 1.2–2.0 s`, '切点按公式 min(b下压−0.15, max(start+1.5, b名字+0.8)) 往后放')
    }
    const playB = shot.playB
    if (playB && typeof playB === 'object' && playB.mode === 'drive' && Array.isArray(playB.keys) && playB.keys.length > 0) {
      const firstTime = resolveSoft(parsed, playB.keys[0]?.[0])
      if (firstTime !== null) {
        const delay = firstTime - cut
        if (delay < -TOL) {
          state.fail('ab-cut', `${key}：B 在切点前 ${formatSec(-delay)} 就开始动，切过去时相位跳`, 'B 第一键时间 = 切点 + 0.2（A 停起始帧、B 从同一起始帧切入）')
        } else if (delay < 0.1 - TOL || delay > 0.3 + TOL) {
          state.warn('ab-cut', `${key}：B 切入后 ${formatSec(delay)} 才开始动（EP.05 v2.2 是 0.2 s）`, 'B 第一键时间改成切点 + 0.2')
        }
      }
    }
    const entryA = catalog.map.get(String(shot.assetA ?? ''))
    const entryB = catalog.map.get(String(shot.assetB ?? ''))
    if (entryA?.camera && entryB?.camera) {
      if (entryA.camera !== 'A') state.fail('ab-cut', `${key}：assetA 的 camera=${entryA.camera}，不是 A`, 'ab-cut 的 A 用 camera A 素材')
      if (entryB.camera !== 'B') state.fail('ab-cut', `${key}：assetB 的 camera=${entryB.camera}，不是 B`, 'ab-cut 的 B 用 camera B 素材')
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// compare
// ════════════════════════════════════════════════════════════════════════
function checkCompare(state, parsed, catalog) {
  const { key } = parsed
  for (const item of parsed.shots) {
    if (item.type !== 'compare') continue
    const { shot } = item
    const playWrong = shot.playWrong ?? shot.play
    const playRight = shot.playRight ?? shot.play
    for (const [side, play] of [['wrong', playWrong], ['right', playRight]]) {
      if (!play || typeof play !== 'object') {
        state.fail('compare', `${key}：compare 的 ${side} 半边没有 play${side === 'wrong' ? 'Wrong' : 'Right'}（不许自己循环播）`, '两半都写 playWrong/playRight: {mode:"drive", keys:…}')
      } else if (play.mode !== 'drive') {
        state.fail('compare', `${key}：compare 的 ${side} 半边是 ${play.mode ?? 'loop'}，讲解型分屏必须按口播 drive`, '改成 drive，并按 b对/b错 起帧→定格帧')
      }
    }
    const entryWrong = catalog.map.get(String(shot.wrong ?? ''))
    const entryRight = catalog.map.get(String(shot.right ?? ''))
    if (entryWrong && entryRight) {
      if (Number.isFinite(entryWrong.sourceFrames) && Number.isFinite(entryRight.sourceFrames) && entryWrong.sourceFrames !== entryRight.sourceFrames) {
        state.fail('compare', `${key}：错/对帧数不同（${entryWrong.sourceFrames} vs ${entryRight.sourceFrames}），不是逐帧对齐的一对`, '错/对必须同机位、同帧数、逐帧对齐 → 退回 S04-assets')
      }
      if (entryWrong.camera && entryRight.camera && entryWrong.camera !== entryRight.camera) {
        state.fail('compare', `${key}：错/对机位不同（${entryWrong.camera} vs ${entryRight.camera}）`, '换同机位的一对素材 → 退回 S04-assets')
      }
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// section
// ════════════════════════════════════════════════════════════════════════
function checkSectionShots(state, parsed) {
  const { key, shots } = parsed
  for (let i = 0; i < shots.length; i += 1) {
    const item = shots[i]
    if (item.type !== 'section') continue
    if (item.f0 !== null && item.f1 !== null && item.f1 - item.f0 > 1.2 + TOL) {
      state.fail('section', `${key}：section「${item.shot.title ?? ''}」${formatSec(item.f1 - item.f0)} > 1.2s`, '段落标题卡 ≤1.2 s（例 start→start+1.0），后面马上上动作')
    }
    const next = shots.slice(i + 1).find((candidate) => candidate.type !== 'section')
    if (!next) {
      state.fail('section', `${key}：section 后面没有镜头（标题卡顶替了动作画面）`, 'section ≤1.2 s 后面紧跟有素材的镜头')
      continue
    }
    if (!['clip', 'ab-cut', 'compare', 'tiles', 'app'].includes(next.type)) {
      state.fail('section', `${key}：section 后面紧跟的是 ${next.type}，不是有素材的镜头`, 'section 后面跟 clip/ab-cut/compare/tiles/app')
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// tiles
// ════════════════════════════════════════════════════════════════════════
function checkTiles(state, parsed) {
  const { key } = parsed
  for (const item of parsed.shots) {
    if (item.type !== 'tiles') continue
    const tiles = Array.isArray(item.shot.items) ? item.shot.items : []
    if (tiles.length < 2 || tiles.length > 4) {
      state.fail('tiles', `${key}：tiles ${tiles.length} 格（只能 2–4 格）`, '并列 2–4 格，每格都是循环动画')
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// direction（dir 与 keypoints 轨迹一致）
// ════════════════════════════════════════════════════════════════════════
function checkDirection(state, parsed, catalog) {
  const { key } = parsed
  const warnedAssets = new Set()
  for (const overlay of parsed.overlays) {
    if (overlay.type !== 'arc-arrow') continue
    const { o } = overlay
    const path = o.path
    const dir = String(o.dir ?? '')
    if (!path || typeof path !== 'object' || !path.joint) continue
    if (!['left', 'right', 'front'].includes(dir)) continue
    const target = targetAssetOf(overlay)
    if (!target || !catalog.map.has(target)) continue
    const fromFrame = Number(path.from)
    const toFrame = Number(path.to)
    if (!Number.isFinite(fromFrame) || !Number.isFinite(toFrame)) continue
    const kp = keypointsOf(catalog.notes.ctx, catalog, target)
    if (!kp || kp.frameCount === 0) {
      if (!warnedAssets.has(target)) {
        warnedAssets.add(target)
        state.warn('direction', `${key}：${target} 没有 keypoints 文件，「dir 是否和轨迹一致」核不了`, 'S05 导入时带上 keypoints（direction 用 path.joint 的 from→to 位移判）')
      }
      continue
    }
    const start = kp.coordsAt(fromFrame)
    const end = kp.coordsAt(toFrame)
    const p0 = start?.get(String(path.joint))
    const p1 = end?.get(String(path.joint))
    if (!p0 || !p1) {
      state.fail('direction', `${key}/${target}：path.joint ${path.joint} 在 f${fromFrame}/f${toFrame} 的 keypoints 里取不到`, 'path.joint 必须是该素材 keypoints 里有的关节')
      continue
    }
    const dx = p1[0] - p0[0]
    const dy = p1[1] - p0[1]
    const label = `${path.joint} f${fromFrame}→f${toFrame}`
    if (dir === 'left' && dx > -20) {
      state.fail('direction', `${key}：${label} 往${dx < 0 ? '画面左但只动了' : '画面右'} ${Math.round(dx)} px，dir 写 left 不对`, `按 keypoints 改 dir（dx ${Math.round(dx)}）`)
    } else if (dir === 'right' && dx < 20) {
      state.fail('direction', `${key}：${label} 往${dx > 0 ? '画面右但只动了' : '画面左'} ${Math.round(dx)} px，dir 写 right 不对`, `按 keypoints 改 dir（dx ${Math.round(dx)}）`)
    } else if (dir === 'front' && !(dx > 0 && dy > 0)) {
      state.fail('direction', `${key}：${label} dx=${Math.round(dx)} dy=${Math.round(dy)}，front 要求 x、y 都变大`, '按 keypoints 改 dir（front = 画面右下）')
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// position
// ════════════════════════════════════════════════════════════════════════
function checkPosition(state, parsed, catalog) {
  const { key } = parsed
  for (const item of parsed.shots) {
    const { shot, type } = item
    const placements = []
    if (type === 'clip' && typeof shot.asset === 'string') placements.push([shot.asset, shot])
    if (type === 'ab-cut') {
      if (typeof shot.assetA === 'string') placements.push([shot.assetA, shot.placeA ?? {}])
      if (typeof shot.assetB === 'string') placements.push([shot.assetB, shot.placeB ?? {}])
    }
    if (type === 'compare') {
      if (typeof shot.wrong === 'string') placements.push([shot.wrong, { place: 'left', ...(shot.placeWrong ?? {}) }])
      if (typeof shot.right === 'string') placements.push([shot.right, { place: 'right', ...(shot.placeRight ?? {}) }])
    }
    for (const [assetId, place] of placements) {
      const entry = catalog.map.get(assetId)
      if (!entry?.box) {
        if (!catalog.notes.boxWarned.has(assetId)) {
          catalog.notes.boxWarned.add(assetId)
          state.warn('position', `${key}：${assetId} 没有 box，位置算不了`, 'media/index.json 里补 box（S05 导入时算的 alpha 外框）')
        }
        continue
      }
      const preset = PLACES[place?.place ?? 'full']
      if (!preset) {
        state.warn('position', `${key}/${assetId}：place=${place?.place} 不是预设`, 'place 用 full/close/left/right/top/bottom')
        continue
      }
      const [, baseY, baseScale] = preset
      const scale = baseScale * (Number(place.scale) || 1)
      const y = baseY + (Number(place.dy) || 0)
      const box = entry.box
      let top = y + (box[1] - 0.5) * scale
      let bottom = y + (box[3] - 0.5) * scale
      if (box[1] < 0.02) top += EDGE_FADE * scale
      if (box[3] > 0.98) bottom -= EDGE_FADE * scale
      if (top < FIG_HARD[0] || bottom > FIG_HARD[1]) {
        state.fail('position', `${key}/${assetId}：人物 y ${Math.round(top)}–${Math.round(bottom)} 超出 ${FIG_HARD[0]}–${FIG_HARD[1]}`, '改 scale/dy，参考 S08 卡 5.5 的表（人物 y ≈ 600–1270）')
      } else if (top < FIG_SOFT[0] - 1 || bottom > FIG_SOFT[1] + 1) {
        state.warn('position', `${key}/${assetId}：人物 y ${Math.round(top)}–${Math.round(bottom)} 超出 600–1270，contact sheet 重点看`, '微调 dy/scale（S08 卡 5.5）')
      }
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// 文字长度 / 文字层
// ════════════════════════════════════════════════════════════════════════
function checkTextLength(state, parsed, names) {
  const { key } = parsed
  for (const overlay of parsed.overlays) {
    const { o, type } = overlay
    const raw = overlayText(o)
    if (!raw) continue
    const text = expandNames(raw, names, key, () => {})
    const limit = String(o.pos ?? '') === 'section' ? LIMITS.section : LIMITS[type]
    if (limit && countText(text) > limit) {
      state.fail('text-length', `${key}/${type}「${text}」${countText(text)} 字 > ${limit}`, `压到 ${limit} 字以内（中文按字数、空格不算；名字写成 @name）`)
    }
  }
  for (const item of parsed.shots) {
    if (item.type !== 'section') continue
    const title = String(item.shot.title ?? '')
    if (title && countText(title) > LIMITS.section) {
      state.fail('text-length', `${key}/section「${title}」${countText(title)} 字 > ${LIMITS.section}`, '段落标题压到 16 字以内')
    }
  }
}

function checkTextLayers(state, parsed) {
  if (!parsed.T) return
  const { key, shots } = parsed
  const spans = []
  for (const item of shots) {
    const side = item.type === 'compare' ? 'compare' : ''
    for (const overlay of item.overlays) {
      const { o, type, at, until } = overlay
      if (at === null || until === null) continue
      const raw = overlayText(o)
      if (!raw) continue
      const counted = TEXT_TYPES.has(type) || ['arc-arrow', 'line-arrow', 'muscle'].includes(type)
      if (!counted || String(o.pos ?? '') === 'section') continue
      spans.push({ at, until, side: side ? String(o.on ?? '') : '', text: raw })
    }
  }
  const sides = [...new Set(spans.map((span) => span.side))]
  for (const side of sides) {
    const sideSpans = spans.filter((span) => span.side === side)
    const starts = [...new Set(sideSpans.map((span) => span.at))].sort((a, b) => a - b)
    for (const time of starts) {
      const live = sideSpans.filter((span) => span.at <= time + 1e-6 && time < span.until)
      if (live.length > 2) {
        state.fail('text-layers', `${key}${side ? `/${side}` : ''} @ ${formatSec(time)} 同时 ${live.length} 个文字层：${live.map((span) => `「${span.text}」`).join('、')}`, '合并文字或给前一个写 until 让它先走（同时 ≤2 个）')
      }
    }
  }
}

function overlayText(o) {
  if (!o || typeof o !== 'object') return ''
  const value = o.text ?? o.label ?? o.title
  return typeof value === 'string' ? value.trim() : ''
}

// ════════════════════════════════════════════════════════════════════════
// names
// ════════════════════════════════════════════════════════════════════════
function buildNameIndex(names) {
  const index = {}
  for (const [key, value] of Object.entries(names ?? {})) {
    if (!value || typeof value !== 'object') continue
    index[key] = {
      name: typeof value.name === 'string' ? value.name : '',
      short: typeof value.short === 'string' ? value.short : '',
    }
  }
  return index
}

/** @name / @short / @name:<key> → 标准名；找不到时记录并在调用方报 FAIL。 */
function expandNames(text, names, defaultKey, onMissing) {
  return String(text ?? '').replace(/@(name|short)(?::([\w-]+))?/g, (match, field, key) => {
    const target = key || defaultKey
    const value = names?.[target]?.[field] || names?.[target]?.name
    if (!value) {
      onMissing(match, target)
      return match
    }
    return value
  })
}

function checkNames(state, parsed, names, nameIndex, scriptTexts) {
  const { key } = parsed
  const missing = (raw, target) => state.fail('names', `${key}：${raw} 在 names 里找不到 ${target}`, '在 shots.json 顶层 names 里定义标准名，文字写 @name / @name:<key>')
  const texts = []
  for (const overlay of parsed.overlays) {
    const { o } = overlay
    const raw = overlayText(o)
    if (raw) texts.push(raw)
    if (typeof o.cta === 'string') texts.push(o.cta)
    for (const item of Array.isArray(o.items) ? o.items : []) if (item?.text) texts.push(item.text)
    for (const segment of Array.isArray(o.segments) ? o.segments : []) if (segment?.label) texts.push(segment.label)
  }
  for (const item of parsed.shots) {
    const { shot, type } = item
    if (type === 'section') texts.push(String(shot.title ?? ''), String(shot.step ?? ''))
    if (type === 'tiles') {
      for (const tile of Array.isArray(shot.items) ? shot.items : []) if (tile?.label) texts.push(tile.label)
      for (const row of Array.isArray(shot.rows) ? shot.rows : []) if (row?.title) texts.push(row.title)
    }
    if (type === 'app') {
      if (typeof shot.cta === 'string') texts.push(shot.cta)
      for (const clip of Array.isArray(shot.clips) ? shot.clips : []) if (clip?.label) texts.push(clip.label)
    }
  }
  for (const text of texts) expandNames(text, names, key, missing)

  for (const [nameKey, value] of Object.entries(nameIndex)) {
    if (!value.name) continue
    const spoken = scriptTexts.get(nameKey)
    if (!spoken) continue
    if (!spoken.includes(value.name)) {
      state.fail('names', `names.${nameKey}.name「${value.name}」不在 ${nameKey} 的口播里（标准名必须和口播一字不差）`, '标准名照口播写；方向词只能出现在弧箭头 label 里')
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// events（storyboard.events 每条 beat 都要落地）
// ════════════════════════════════════════════════════════════════════════
function checkEvents(state, parsed, storyboard) {
  if (!storyboard || typeof storyboard !== 'object') return
  const rows = Array.isArray(storyboard.keys) ? storyboard.keys : []
  const board = rows.find((row) => row && String(row.key ?? '') === parsed.key)
  if (!board) return
  const events = Array.isArray(board.events) ? board.events : []
  if (events.length === 0) return
  if (!parsed.T) return
  const anchors = collectAnchors(parsed)
  for (const event of events) {
    if (!event || typeof event !== 'object') continue
    const beat = String(event.beat ?? '').trim()
    if (!beat) continue
    let time = null
    try {
      time = parsed.T(beat)
    } catch (error) {
      state.fail('events', `${parsed.key} ${beat}『${event.what ?? ''}』：${error.message}`, 'storyboard 的 event 拍号不能超过本 key 拍数（退 S03）')
      continue
    }
    const land = anchors.find((anchor) => Math.abs(anchor.time - time) <= 0.3 + TOL)
    if (!land) {
      state.fail('events', `${parsed.key} ${beat}『${event.what ?? ''}』在 ${formatSec(time)}±0.3 s 内没有落地（没有叠加 at / 主镜头边界 / drive 键）`, '在该拍放一个叠加 at、镜头切换点或 drive 键，让 storyboard 的 event 落到画面上')
    }
  }
}

function collectAnchors(parsed) {
  const anchors = []
  for (const item of parsed.shots) {
    if (item.f0 !== null) anchors.push({ time: item.f0, what: '主镜头边界' })
    if (item.f1 !== null) anchors.push({ time: item.f1, what: '主镜头边界' })
    const cut = resolveSoft(parsed, item.shot.cut)
    if (cut !== null) anchors.push({ time: cut, what: 'cut' })
    for (const overlay of item.overlays) if (overlay.at !== null) anchors.push({ time: overlay.at, what: 'overlay' })
    for (const field of ['play', 'playB', 'playWrong', 'playRight']) {
      const play = item.shot[field]
      if (!play || play.mode !== 'drive' || !Array.isArray(play.keys)) continue
      for (const driveKey of play.keys) {
        const time = resolveSoft(parsed, driveKey?.[0])
        if (time !== null) anchors.push({ time, what: 'drive' })
      }
    }
    for (const tile of Array.isArray(item.shot.items) ? item.shot.items : []) {
      const time = resolveSoft(parsed, tile?.at)
      if (time !== null) anchors.push({ time, what: 'tiles' })
    }
    for (const row of Array.isArray(item.shot.rows) ? item.shot.rows : []) {
      const time = resolveSoft(parsed, row?.at)
      if (time !== null) anchors.push({ time, what: 'rows' })
    }
    for (const field of ['iconAt', 'nameAt', 'ctaAt']) {
      const time = resolveSoft(parsed, item.shot[field])
      if (time !== null) anchors.push({ time, what: 'app' })
    }
    for (const clip of Array.isArray(item.shot.clips) ? item.shot.clips : []) {
      const time = resolveSoft(parsed, clip?.at)
      if (time !== null) anchors.push({ time, what: 'app' })
    }
  }
  return anchors
}

// ════════════════════════════════════════════════════════════════════════
// 禁词
// ════════════════════════════════════════════════════════════════════════
function checkBanned(state, parsed, names) {
  const { key } = parsed
  const texts = []
  for (const overlay of parsed.overlays) {
    const { o } = overlay
    for (const field of ['text', 'label', 'title', 'cta']) {
      if (typeof o[field] === 'string') texts.push(o[field])
    }
    for (const item of Array.isArray(o.items) ? o.items : []) if (item?.text) texts.push(item.text)
    for (const segment of Array.isArray(o.segments) ? o.segments : []) if (segment?.label) texts.push(segment.label)
  }
  for (const item of parsed.shots) {
    const { shot, type } = item
    if (type === 'section') texts.push(String(shot.title ?? ''), String(shot.step ?? ''))
    if (type === 'tiles') {
      for (const tile of Array.isArray(shot.items) ? shot.items : []) if (tile?.label) texts.push(tile.label)
      for (const row of Array.isArray(shot.rows) ? shot.rows : []) if (row?.title) texts.push(row.title)
    }
    if (type === 'app') {
      if (typeof shot.cta === 'string') texts.push(shot.cta)
      for (const clip of Array.isArray(shot.clips) ? shot.clips : []) if (clip?.label) texts.push(clip.label)
    }
  }
  for (const value of Object.values(names ?? {})) {
    if (!value || typeof value !== 'object') continue
    if (typeof value.name === 'string') texts.push(value.name)
    if (typeof value.short === 'string') texts.push(value.short)
  }
  const hits = new Set()
  for (const text of texts) {
    for (const word of findBannedZh(text)) hits.add(word)
    for (const word of findBannedEn(text)) hits.add(word)
  }
  if (hits.size > 0) {
    state.fail('banned', `${key} 的画面文字含禁词：${[...hits].join('、')}`, '按 PROMPTS 风格块换说法（叠加层文字也要过禁词表）')
  }
}

// ════════════════════════════════════════════════════════════════════════
// 小工具
// ════════════════════════════════════════════════════════════════════════
function resolveSoft(parsed, value) {
  if (value === undefined || value === null) return null
  if (!parsed.T) return null
  try {
    return parsed.T(value)
  } catch {
    return null
  }
}

function formatSec(value) {
  return `${Number(value).toFixed(2)}s`
}

/** 字数：非空白字符数（中文 1 字 = 1，箭头/标点也算 1，同 ref_check_shots.py 的 nchar）。 */
function countText(text) {
  return [...String(text ?? '').replace(/\s/g, '')].length
}
