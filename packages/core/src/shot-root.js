/**
 * 逐镜引擎渲染根（Hark 2026-12-09）：④草稿样帧与⑤成片共用。
 *
 * 原 dsh-plugin/host/draft-shots.js 的纯逻辑挪到 core，插件那边只做转发：
 *  - ④草稿：分镜秒数估时间轴 + 草稿 shots.json → render/shot-draft；
 *  - ⑤成片（renderFilmWithShotEngine）：真时间线（配音后）+ 同一套 shots 生成 → render/shot-film。
 * 缺素材的镜 asset 记 `draft-<key>`，引擎画虚线占位框 +「缺素材」chip（两边同款）；
 * 模板 style 写到 `<root>/src/assets/style.json`，引擎启动时读取（默认模板 = 默认观感）。
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson } from './atomic.js'
import { buildTimelineAsset } from './compose.js'
import { estimateShotSeconds, materialSlotId } from './shot-materials.js'
import { resolveDirectorShot } from './director.js'

/** 口播字数估秒数（中文配音约 4.5 字/秒），至少 2 秒。 */
export function estimateSeconds(text) {
  return estimateShotSeconds(text)
}

function clip(text, max) {
  const chars = [...String(text ?? '').trim()]
  return chars.length > max ? chars.slice(0, max).join('') : chars.join('')
}

/**
 * 这一镜草稿用哪个素材（Hark 2026-12-09 素材清单）：
 *  - 分镜填的动作 id 在 pose.json 里有 → 用它；
 *  - 否则投放导入的 `shot-<key>` 有 → 用它（不挂 chip）；
 *  - 否则 `draft-<key>` + 「缺素材」。
 * available 不传（老调用）时保持旧口径：填了 asset 就用 asset。
 * @param {string} key
 * @param {string} asset
 * @param {Set<string>} [available]
 */
export function pickDraftAsset(key, asset, available, options = {}) {
  if (options.film && available instanceof Set) {
    // ⑤成片：shot-materials 导入的正式素材优先，其次分镜填的动作 id；有素材的镜不挂 chip，缺的同④占位
    const slot = materialSlotId(key)
    if (available.has(slot)) return { asset: slot, chip: null, material: slot }
    if (asset && available.has(asset)) return { asset, chip: null, material: null }
    return { asset: `draft-${key}`, chip: { text: '缺素材', color: 'grey' }, material: null, placeholder: true }
  }
  if (!(available instanceof Set)) {
    return { asset: asset || `draft-${key}`, chip: { text: asset || '缺素材', color: asset ? 'yellow' : 'grey' }, material: null }
  }
  if (asset && available.has(asset)) return { asset, chip: { text: asset, color: 'yellow' }, material: null }
  const slot = materialSlotId(key)
  if (available.has(slot)) return { asset: slot, chip: null, material: slot }
  return { asset: `draft-${key}`, chip: { text: '缺素材', color: 'grey' }, material: null, placeholder: true }
}

/**
 * 纯函数：分镜行 + 口播 → { timeline, shots, copyLines }。
 * @param {{scene?: string, key?: string, picture?: string, text?: string, asset?: string, seconds?: number}[]} rows
 * @param {Map<string, string>} copyLines key → 口播原文（保留 | 与 ^）
 */
export function buildDraftShots(rows, copyLines = new Map(), meta = {}) {
  const scenes = []
  const keys = []
  const lines = new Map()
  let offset = 0
  for (const row of rows ?? []) {
    const key = String(row?.scene ?? row?.key ?? '').trim()
    if (!key) continue
    const voice = String(copyLines.get(key) ?? row?.text ?? '')
    lines.set(key, voice)
    const seconds = Number(row?.seconds) > 0 ? Number(row.seconds) : estimateSeconds(voice)
    const start = Math.round(offset * 1000) / 1000
    offset += seconds
    const end = Math.round(offset * 1000) / 1000
    scenes.push({ key, start, end, speechStart: start, text: voice, silent: voice.trim() === '' })
    const asset = String(row?.asset ?? '').trim()
    const pick = pickDraftAsset(key, asset, meta.available, { film: meta.film === true })
    keys.push({
      key,
      _draft: String(row?.picture ?? '').slice(0, 200),
      shots: [
        {
          type: 'clip',
          asset: pick.asset,
          from: 'start',
          to: 'end',
          place: 'full',
          play: { mode: 'loop' },
          overlays: pick.chip ? [{ type: 'chip', text: clip(pick.chip.text, 8), at: 'start', until: 'end', pos: 'top', color: pick.chip.color }] : [],
        },
      ],
      ...(pick.material ? { _material: pick.material } : {}),
      ...(pick.placeholder ? { _placeholder: true } : {}),
    })
  }
  const timeline = { totalSeconds: Math.round(offset * 1000) / 1000, scenes }
  const shots = {
    _about: meta.film
      ? '成片镜头数据：按真时间线与每镜素材自动生成（缺素材的镜为占位框，见 _placeholder）。'
      : '草稿镜头数据：分镜定稿后按每镜秒数自动生成，只给④预览出样帧用；⑤出片会换成正式版。',
    _partial: false,
    episode: String(meta.episode ?? ''),
    lang: 'zh',
    keys,
  }
  return { timeline, shots, copyLines: lines }
}

/**
 * 在项目里搭逐镜引擎根：<project>/render/<rootName>/{engine,src,shots.json}。
 * 素材：项目已有 pose.json 时只拷本期用到动作的帧；没有就写空 pose.json（引擎画占位框）。
 *
 * @param {object} input
 * @param {{dir: string, data?: any}} input.project
 * @param {any[]} input.rows 分镜行
 * @param {Map<string,string>} input.copyLines
 * @param {string} input.templateDir TEMPLATE 目录（含 engine/ 与 src/）
 * @param {any} [input.template] 项目所选视频模板（有 style 就写 assets/style.json）
 * @param {string} [input.rootName] 默认 shot-draft（④草稿）；⑤成片用 shot-film
 * @param {any} [input.timeline] 真时间线（readTimeline 的结果）；不给 = 按分镜秒数估（草稿）
 * @param {Map<string, any>} [input.wordMap] 逐字时间（真时间线时用）
 * @param {boolean} [input.film] 成片口径：正式素材优先、有素材的镜不挂 chip
 * @returns {{shots: string, tlFile: string, templateRoot: string, engine: string, draft: boolean, totalSeconds: number, scenes: any[], placeholders: string[], keys: string[]} | null}
 */
export function prepareShotRoot({ project, rows, copyLines, templateDir, template = null, rootName = 'shot-draft', timeline = null, wordMap = null, film = false, director = null, readJson: readJsonFn = readJson, buildTimelineAsset: buildTl = buildTimelineAsset }) {
  const engineDir = join(templateDir, 'engine')
  const srcDir = join(templateDir, 'src')
  if (!existsSync(join(engineDir, 'render-shots.mjs')) || !existsSync(srcDir)) return null
  const data = project?.data ?? {}
  // 动作素材：模板副本、项目 assets（投放导入落这里）、src/assets 里有帧的都算
  const poseRoots = [join(project.dir, 'render', 'template', 'assets'), join(project.dir, 'assets'), join(project.dir, 'src', 'assets')]
  /** @type {Map<string, {root: string, entry: any}>} */
  const library = new Map()
  let poseBase = null
  for (const dir of poseRoots) {
    const doc = existsSync(join(dir, 'pose.json')) ? readJsonFn(join(dir, 'pose.json'), null) : null
    if (!doc?.actions) continue
    if (!poseBase) poseBase = doc
    for (const [id, entry] of Object.entries(doc.actions)) {
      if (!library.has(id) && existsSync(join(dir, 'pose', id))) library.set(id, { root: dir, entry })
    }
  }
  // 真时间线：镜头按时间线的段落顺序排（分镜没有的段落也给一镜，免得引擎报「没写镜头」）
  let useRows = rows ?? []
  if (timeline && Array.isArray(timeline.scenes)) {
    const byKey = new Map((rows ?? []).map((row) => [String(row?.scene ?? row?.key ?? '').trim(), row]))
    useRows = timeline.scenes.map((scene) => byKey.get(scene.key) ?? { scene: scene.key })
  }
  const built = buildDraftShots(useRows, copyLines, { episode: data.episode, available: new Set(library.keys()), film })
  const { shots, copyLines: lines } = built
  const scenes = timeline && Array.isArray(timeline.scenes) ? timeline.scenes : built.timeline.scenes
  if (scenes.length === 0) return null

  const root = join(project.dir, 'render', rootName)
  const assetsOut = join(root, 'src', 'assets')
  if (film) rmSync(join(assetsOut, 'pose'), { recursive: true, force: true })
  mkdirSync(assetsOut, { recursive: true })
  cpSync(engineDir, join(root, 'engine'), { recursive: true, force: true })
  // 模板字体是按 EP.05 用字裁过的子集，新一期的字大多缺 → 副本的字体串补系统中文字体兜底
  const engineJs = join(root, 'engine', 'shots-engine.js')
  writeFileSync(engineJs, withFontFallback(readFileSync(engineJs, 'utf8')), 'utf8')
  for (const name of readdirSync(join(srcDir, 'assets'))) {
    const from = join(srcDir, 'assets', name)
    if (/\.(woff2|png|svg)$/i.test(name)) cpSync(from, join(assetsOut, name), { force: true })
  }
  // 本期已经裁好自己的字体（scaffold 之后）就用本期的
  for (const dir of [join(project.dir, 'render', 'template', 'assets'), join(project.dir, 'src', 'assets')]) {
    if (existsSync(join(dir, 'font.woff2'))) {
      cpSync(join(dir, 'font.woff2'), join(assetsOut, 'font.woff2'), { force: true })
      break
    }
  }
  const episode = readJsonFn(join(project.dir, 'src', 'episode.json'), null) ?? readJsonFn(join(srcDir, 'episode.json'), {}) ?? {}
  if (data.title) episode.title = data.title
  if (data.episode) episode.ep = data.episode
  writeFileSync(join(root, 'src', 'episode.json'), JSON.stringify(episode, null, 1), 'utf8')

  const used = new Set(shots.keys.map((row) => row.shots[0].asset))
  const actions = {}
  for (const id of used) {
    const hit = library.get(id)
    if (!hit) continue
    actions[id] = hit.entry
    cpSync(join(hit.root, 'pose', id), join(assetsOut, 'pose', id), { recursive: true, force: true })
    const kp = join(hit.root, `kp-${id}.json`)
    if (existsSync(kp)) cpSync(kp, join(assetsOut, `kp-${id}.json`), { force: true })
  }
  writeFileSync(join(assetsOut, 'pose.json'), JSON.stringify({ ...(poseBase ?? {}), actions }), 'utf8')

  const tl = timeline && Array.isArray(timeline.scenes)
    ? buildTl(timeline, lines, {}, wordMap instanceof Map ? wordMap : new Map())
    : buildTl(built.timeline, lines, {}, new Map())
  const tlFile = join(assetsOut, 'tl-zh.json')
  writeFileSync(tlFile, JSON.stringify(tl), 'utf8')
  // 成片导演（director.json）：每镜构图/运动/字幕动效/强调/转场 → shots 行的 `_dir`（强调词换成配音里的绝对秒）。
  // 没有导演稿 = 不写 `_dir` = 引擎走原画法（像素不变）。
  const directed = []
  if (director && Array.isArray(director.shots)) {
    const byKey = new Map(director.shots.map((shot) => [shot.key, shot]))
    for (const row of shots.keys) {
      const scene = scenes.find((s) => s.key === row.key)
      const shot = byKey.get(row.key)
      if (!scene || !shot) continue
      row._dir = resolveDirectorShot(shot, scene, tl.subs ?? [])
      directed.push(row.key)
    }
    if (directed.length) shots._director = { version: director.version ?? '', templateId: director.templateId ?? '' }
  }
  // 视频模板（风格包）：所选模板的 style 写进 assets/style.json 给引擎（没给模板就删掉旧的 = 默认观感）
  writeShotStyle(assetsOut, template)
  const shotsFile = join(root, 'shots.json')
  writeFileSync(shotsFile, JSON.stringify(shots, null, 1), 'utf8')
  const totalSeconds = timeline && Array.isArray(timeline.scenes)
    ? Number(timeline.totalSeconds ?? scenes[scenes.length - 1]?.end ?? 0)
    : built.timeline.totalSeconds
  return {
    shots: shotsFile,
    tlFile,
    templateRoot: root,
    engine: join(root, 'engine', 'render-shots.mjs'),
    draft: !film,
    totalSeconds,
    scenes,
    keys: shots.keys.map((row) => row.key),
    placeholders: shots.keys.filter((row) => row._placeholder).map((row) => row.key),
    directed,
  }
}

/** 所选模板 style → <assets>/style.json；没有模板/没有 style → 删掉旧的（= 默认观感）。返回写入的文件或 null。 */
export function writeShotStyle(assetsDir, template) {
  const styleFile = join(assetsDir, 'style.json')
  if (template && template.style) {
    mkdirSync(assetsDir, { recursive: true })
    writeFileSync(styleFile, JSON.stringify({ templateId: template.id ?? '', name: template.name ?? '', style: template.style, ...(template.look ? { look: template.look } : {}) }, null, 1), 'utf8')
    return styleFile
  }
  if (existsSync(styleFile)) rmSync(styleFile, { force: true })
  return null
}

/** ④草稿根（旧签名保留）。 */
export function prepareDraftShotRoot(input) {
  return prepareShotRoot({ ...input, rootName: 'shot-draft', timeline: null, film: false })
}

const CJK_FALLBACK = ', "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Noto Sans SC", sans-serif'

/** 引擎里的 `…px WP` 字体串补中文兜底（只改草稿副本）。 */
export function withFontFallback(source) {
  return String(source)
    .replace(/px WP`/g, 'px WP' + CJK_FALLBACK + '`')
    .replace(/px WP'/g, 'px WP' + CJK_FALLBACK + "'")
    // 风格包改造后字体串走 FONT_CN 变量：在引擎留的标记处补兜底
    .replace("/*@cjk-fallback*/''", JSON.stringify(CJK_FALLBACK))
}
