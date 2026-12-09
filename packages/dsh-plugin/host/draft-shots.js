/**
 * ④预览「生成样帧」的草稿输入（Hark 2026-12-09，开哥：配音时间轴和镜头数据要到⑤出片才生成，④拿不到）。
 *
 * 分镜定稿后、配音之前，按每镜秒数（没写就按口播字数估）拼一份草稿时间轴 + 草稿 shots.json，
 * 交给镜头引擎（TEMPLATE/engine/render-shots.mjs）逐镜出一帧。配音、正式镜头数据生成后，
 * 正式帧落在优先级更高的目录（render/template/frames），草稿帧（assets/frames/<id>-draft.png）自然让位。
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { core } from './core.js'

/** 口播字数估秒数（中文配音约 4.5 字/秒），至少 2 秒。 */
export function estimateSeconds(text) {
  return core.estimateShotSeconds(text)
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
export function pickDraftAsset(key, asset, available) {
  if (!(available instanceof Set)) {
    return { asset: asset || `draft-${key}`, chip: { text: asset || '缺素材', color: asset ? 'yellow' : 'grey' }, material: null }
  }
  if (asset && available.has(asset)) return { asset, chip: { text: asset, color: 'yellow' }, material: null }
  const slot = core.materialSlotId(key)
  if (available.has(slot)) return { asset: slot, chip: null, material: slot }
  return { asset: `draft-${key}`, chip: { text: '缺素材', color: 'grey' }, material: null }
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
    const pick = pickDraftAsset(key, asset, meta.available)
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
    })
  }
  const timeline = { totalSeconds: Math.round(offset * 1000) / 1000, scenes }
  const shots = {
    _about: '草稿镜头数据：分镜定稿后按每镜秒数自动生成，只给④预览出样帧用；⑤出片会换成正式版。',
    _partial: false,
    episode: String(meta.episode ?? ''),
    lang: 'zh',
    keys,
  }
  return { timeline, shots, copyLines: lines }
}

/**
 * 在项目里搭草稿引擎根：<project>/render/shot-draft/{engine,src,shots.json}。
 * 素材：项目已有 pose.json 时只拷本期用到动作的帧；没有就写空 pose.json（引擎画占位框）。
 *
 * @returns {{shots: string, tlFile: string, templateRoot: string, engine: string, draft: true, totalSeconds: number, scenes: any[]} | null}
 */
export function prepareDraftShotRoot({ project, rows, copyLines, templateDir, buildTimelineAsset, readJson, template = null }) {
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
    const doc = existsSync(join(dir, 'pose.json')) ? readJson(join(dir, 'pose.json'), null) : null
    if (!doc?.actions) continue
    if (!poseBase) poseBase = doc
    for (const [id, entry] of Object.entries(doc.actions)) {
      if (!library.has(id) && existsSync(join(dir, 'pose', id))) library.set(id, { root: dir, entry })
    }
  }
  const { timeline, shots, copyLines: lines } = buildDraftShots(rows, copyLines, { episode: data.episode, available: new Set(library.keys()) })
  if (timeline.scenes.length === 0) return null

  const root = join(project.dir, 'render', 'shot-draft')
  const assetsOut = join(root, 'src', 'assets')
  mkdirSync(assetsOut, { recursive: true })
  cpSync(engineDir, join(root, 'engine'), { recursive: true, force: true })
  // 模板字体是按 EP.05 用字裁过的子集，新一期的字大多缺 → 草稿副本的字体串补系统中文字体兜底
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
  const episode = readJson(join(project.dir, 'src', 'episode.json'), null) ?? readJson(join(srcDir, 'episode.json'), {}) ?? {}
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

  const tl = buildTimelineAsset(timeline, lines, {}, new Map())
  const tlFile = join(assetsOut, 'tl-zh.json')
  writeFileSync(tlFile, JSON.stringify(tl), 'utf8')
  // 视频模板（风格包）：所选模板的 style 写进 assets/style.json 给引擎（没给模板就删掉旧的 = 默认观感）
  const styleFile = join(assetsOut, 'style.json')
  if (template && template.style) writeFileSync(styleFile, JSON.stringify({ templateId: template.id ?? '', name: template.name ?? '', style: template.style }, null, 1), 'utf8')
  else if (existsSync(styleFile)) rmSync(styleFile, { force: true })
  const shotsFile = join(root, 'shots.json')
  writeFileSync(shotsFile, JSON.stringify(shots, null, 1), 'utf8')
  return { shots: shotsFile, tlFile, templateRoot: root, engine: join(root, 'engine', 'render-shots.mjs'), draft: true, totalSeconds: timeline.totalSeconds, scenes: timeline.scenes }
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
