/**
 * ④预览「生成样帧」的草稿输入（Hark 2026-12-09，开哥：配音时间轴和镜头数据要到⑤出片才生成，④拿不到）。
 *
 * 分镜定稿后、配音之前，按每镜秒数（没写就按口播字数估）拼一份草稿时间轴 + 草稿 shots.json，
 * 交给镜头引擎（TEMPLATE/engine/render-shots.mjs）逐镜出一帧。配音、正式镜头数据生成后，
 * 正式帧落在优先级更高的目录（render/template/frames），草稿帧（assets/frames/<id>-draft.png）自然让位。
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** 口播字数估秒数（中文配音约 4.5 字/秒），至少 2 秒。 */
export function estimateSeconds(text) {
  const count = String(text ?? '').replace(/[|^\s，。！？、,.!?：:；;“”"「」『』（）()…—-]/g, '').length
  return Math.max(2, Math.round((count / 4.5) * 10) / 10)
}

function clip(text, max) {
  const chars = [...String(text ?? '').trim()]
  return chars.length > max ? chars.slice(0, max).join('') : chars.join('')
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
    keys.push({
      key,
      _draft: String(row?.picture ?? '').slice(0, 200),
      shots: [
        {
          type: 'clip',
          asset: asset || `draft-${key}`,
          from: 'start',
          to: 'end',
          place: 'full',
          play: { mode: 'loop' },
          overlays: [{ type: 'chip', text: clip(asset || '缺素材', 8), at: 'start', until: 'end', pos: 'top', color: asset ? 'yellow' : 'grey' }],
        },
      ],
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
export function prepareDraftShotRoot({ project, rows, copyLines, templateDir, buildTimelineAsset, readJson }) {
  const engineDir = join(templateDir, 'engine')
  const srcDir = join(templateDir, 'src')
  if (!existsSync(join(engineDir, 'render-shots.mjs')) || !existsSync(srcDir)) return null
  const data = project?.data ?? {}
  const { timeline, shots, copyLines: lines } = buildDraftShots(rows, copyLines, { episode: data.episode })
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

  // 动作素材：项目已有 pose 库就只拷用到的
  const poseRoots = [join(project.dir, 'render', 'template', 'assets'), join(project.dir, 'assets'), join(project.dir, 'src', 'assets')]
  const poseRoot = poseRoots.find((dir) => existsSync(join(dir, 'pose.json')))
  const poseDoc = poseRoot ? readJson(join(poseRoot, 'pose.json'), null) : null
  const used = new Set(shots.keys.map((row) => row.shots[0].asset))
  const actions = {}
  if (poseDoc?.actions) {
    for (const id of used) {
      if (!poseDoc.actions[id]) continue
      actions[id] = poseDoc.actions[id]
      const frames = join(poseRoot, 'pose', id)
      if (existsSync(frames)) cpSync(frames, join(assetsOut, 'pose', id), { recursive: true, force: true })
      const kp = join(poseRoot, `kp-${id}.json`)
      if (existsSync(kp)) cpSync(kp, join(assetsOut, `kp-${id}.json`), { force: true })
    }
  }
  writeFileSync(join(assetsOut, 'pose.json'), JSON.stringify({ ...(poseDoc ?? {}), actions }), 'utf8')

  const tl = buildTimelineAsset(timeline, lines, {}, new Map())
  const tlFile = join(assetsOut, 'tl-zh.json')
  writeFileSync(tlFile, JSON.stringify(tl), 'utf8')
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
}
