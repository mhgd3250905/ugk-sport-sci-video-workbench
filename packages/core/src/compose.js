/**
 * 画面合成（阶段 8）：把「工作台时间线」翻成渲染器认识的 `assets/tl-zh.json`，
 * 并把 TEMPLATE 工程准备到项目里（`render/compose/`）。
 *
 * 与 `template.js` 的分工：
 *  - 这里只做"合成前准备"（工作区 + 时间线资产 + 清单），不跑 Chromium；
 *  - 真正出帧在 `vwb render --engine template`（或 contact-sheet 抽帧）时做。
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { readTimeline } from './timeline.js'
import { readCopy } from './copy.js'
import { readVoice } from './voice.js'
import { readStoryboard } from './storyboard.js'
import { createVersion } from './versions.js'
import { readTemplateScenes, validateCopyScenes } from './template-scenes.js'
import { prepareTemplateWorkspace } from './template.js'
import { formatShanghaiFull } from './time.js'

/**
 * 时间线 + 文案 → 渲染器的 tl-<lang>.json（纯函数，方便测试）。
 *
 * 关键点（都是踩过的坑 / Hark 2026-12-08 定的口径）：
 *  - `|` 切字幕；`^` **不切字幕、也不删**，它是画面节拍，只进 `beats`（"口播到这句才前倾"）；
 *  - `|` 与 `^` 的时间点按**词边界**算（`wordMap` 来自配音产出的 `*.words.json`），
 *    没有词边界时退化成场景内按字数分摊；
 *  - `beats` 数量沿用模板期望值（少一个模板取 `bs[9]` 会 undefined 崩），不够就按场景内均分补齐。
 *
 * @param {{totalSeconds: number, scenes: {key: string, start: number, end: number, speechStart?: number|null, text?: string, silent?: boolean}[]}} timeline
 * @param {Map<string, string>} copyLines key → 原始文案（保留 | 与 ^）
 * @param {Record<string, number[]>} [beatsShape] 模板期望的 beats（key → 数组），只用它的长度
 * @param {Map<string, {words?: {text: string, t0: number, t1: number}[], precision?: string}>} [wordMap] key → 词边界
 */
export function buildTimelineAsset(timeline, copyLines, beatsShape = {}, wordMap = new Map()) {
  /** @type {Record<string, [number, number]>} */
  const scenes = {}
  /** @type {Record<string, number[]>} */
  const beats = {}
  /** @type {[string, number, number, string][]} */
  const subs = []
  /** @type {Record<string, string>} */
  const precision = {}

  for (const scene of timeline.scenes) {
    scenes[scene.key] = [round3(scene.start), round3(scene.end)]
    const expected = beatsShape?.[scene.key]?.length ?? 0
    const source = String(copyLines.get(scene.key) ?? scene.text ?? '')
    const speechStart = Number.isFinite(scene.speechStart) ? Number(scene.speechStart) : Number(scene.start)
    const hint = wordMap.get(scene.key) ?? null
    const timed = scene.silent ? null : markTimings(source, hint, speechStart, Number(scene.end) - speechStart)
    precision[scene.key] = timed?.precision ?? (scene.silent ? 'silent' : 'chars')

    // beats：模板里的 bs[i] 是第 i 个画面块的**起点**，所以第一个块从 speechStart 算
    // （`|` 与 `^` 的边界时间来自词边界；第一个块没有前置边界，用 speechStart 本身；
    //  没有任何 `|`/`^` 的场景走下面的「补齐」逻辑，保持模板期望数量）
    const marks = timed?.marks ?? []
    const markTimes = marks.length > 0 ? [round3(speechStart), ...marks.map((mark) => round3(mark.at))] : []
    // beats = 文案里每个 `|` 和 `^` 的时间点；模板给了期望数量就补齐，完全没有节拍才兜底 6 个
    const needed =
      expected > 0
        ? Math.max(expected, markTimes.length)
        : markTimes.length > 0
          ? markTimes.length
          : 6
    if (markTimes.length >= needed) {
      beats[scene.key] = markTimes
    } else {
      const spanStart = speechStart
      const spanEnd = Math.max(spanStart + 0.1, Number(scene.end))
      const padded = markTimes.slice()
      for (let index = padded.length; index < needed; index += 1) {
        const at = spanStart + ((spanEnd - spanStart) * (index + 1)) / needed
        padded.push(round3(Math.min(spanEnd, at)))
      }
      beats[scene.key] = padded
    }

    if (scene.silent) continue
    // 字幕顺序推进，避免自动重排压缩停顿后前后两条时间重叠（Hark 2026-12-08 #6：两层字幕重影）
    let lastEnd = -Infinity
    for (const chunk of timed?.chunks ?? []) {
      if (chunk.text === '') continue
      const start = round3(Math.max(chunk.start, lastEnd))
      const end = round3(Math.max(start + 0.05, chunk.end))
      if (end <= start) continue
      lastEnd = end
      subs.push([chunk.text, start, end, scene.key])
    }
  }

  return {
    duration: round3(timeline.totalSeconds),
    scenes,
    beats,
    subs,
    voice: [],
    precision,
  }
}

/**
 * 按 `|` 切字幕、按 `|`+`^` 取节拍时间；有词边界就用词边界，没有就在场景内按字数分摊。
 *
 * @param {string} source 原始文案（含 | 与 ^）
 * @param {{words?: {text: string, t0: number, t1: number}[], precision?: string}|null} hint
 * @param {number} speechStart 语音在整条时间线上的起点（秒）
 * @param {number} speechSpan 场景可用时长（秒）
 */
export function markTimings(source, hint, speechStart, speechSpan) {
  const text = String(source ?? '')
  /** @type {{type: '|'|'^', pos: number}[]} */
  const marks = []
  let spoken = ''
  for (const char of text) {
    if (char === '|' || char === '^') marks.push({ type: char, pos: spoken.length })
    else spoken += char
  }

  const words = Array.isArray(hint?.words) ? hint.words : []
  /** 把 spoken 的下标换算成绝对秒 */
  const timeAt = (spokenIndex) => {
    if (words.length === 0) {
      const total = Math.max(1, spoken.length)
      return speechStart + (speechSpan * Math.min(spokenIndex, total)) / total
    }
    let cursor = 0
    for (const word of words) {
      const length = String(word.text ?? '').length
      if (spokenIndex <= cursor + length) {
        const ratio = length === 0 ? 0 : (spokenIndex - cursor) / length
        return speechStart + word.t0 + ratio * Math.max(0, word.t1 - word.t0)
      }
      cursor += length
    }
    const last = words[words.length - 1]
    return speechStart + last.t1
  }

  // `|` 切字幕；`^` 只记节拍
  /** @type {{text: string, start: number, end: number}[]} */
  const chunks = []
  let chunkStart = 0
  for (const mark of marks) {
    if (mark.type !== '|') continue
    chunks.push({ text: spoken.slice(chunkStart, mark.pos).trim(), start: timeAt(chunkStart), end: timeAt(mark.pos) })
    chunkStart = mark.pos
  }
  chunks.push({ text: spoken.slice(chunkStart).trim(), start: timeAt(chunkStart), end: timeAt(spoken.length) })

  return {
    precision: hint?.precision ?? (words.length ? 'word' : 'chars'),
    chunks: chunks.filter((chunk) => chunk.text !== ''),
    marks: marks.map((mark) => ({ type: mark.type, pos: mark.pos, at: timeAt(mark.pos) })),
  }
}

/**
 * 画面合成：准备工程工作区 + 写 tl-<lang>.json。
 *
 * @param {import('./project.js').Project} project
 * @param {object} options
 * @param {string} options.src TEMPLATE `src` 目录
 * @param {string} [options.lang] zh / en
 * @param {string} [options.tlFile] 直接用这份 tl（原片时间线导入，同题对照用）
 * @param {string} [options.note]
 */
export async function composeProject(project, options) {
  if (!options?.src) throw new Error('缺少 TEMPLATE src：先 `vwb scaffold <项目> --src <TEMPLATE/src>`。')
  const lang = options.lang ?? 'zh'
  const timeline = readTimeline(project)
  if (!timeline.version) throw new Error('还没有时间线：先跑「配音」和「时间线」。')

  const workspace = prepareTemplateWorkspace(project, { src: options.src })
  // 工作区里的 tl-*.json 用我们的时间线覆盖（模板自带的那份是旧节奏）
  const shape = readJson(join(workspace, 'assets', `tl-${lang}.json`), {})?.beats ?? {}

  const copy = readCopy(project)
  /** @type {Map<string, string>} */
  const copyLines = new Map((copy?.lines ?? []).map((line) => [line.key, String(line.text ?? '')]))

  // 模板段落校验（Hark 2026-12-08）：文案键必须能与模板段落对上，否则模板渲不出 3D 还静默成功。
  const templateMeta = readTemplateScenes(options.src)
  const sceneCheck = validateCopyScenes(copy?.lines ?? [], templateMeta.scenes)
  // 「实际用到的段落」按时间线里真正出现的场景算（空骨架行不进时间线）
  const timelineKeys = new Set((timeline?.scenes ?? []).map((scene) => scene.key))
  const usedKeys = templateMeta.keys.filter((key) => timelineKeys.has(key))
  if (!sceneCheck.ok) throw new Error(sceneCheck.message)
  if (sceneCheck.missing.length > 0) {
    options.onLog?.(`模板共 ${templateMeta.keys.length} 段，本片用到 ${sceneCheck.used.length} 段（${sceneCheck.used.join('、')}）；其余段落不参与画面`)
  }
  // 词边界：配音阶段产出的 *.words.json（拿不到就退化成按字数分摊）
  const voice = readVoice(project, { lang })
  /** @type {Map<string, any>} */
  const wordMap = new Map()
  for (const line of voice.lines ?? []) {
    if (!line.words) continue
    const file = join(project.dir, 'stages', 'voice', voice.version, line.words)
    if (!existsSync(file)) continue
    const doc = readJson(file, null)
    if (doc?.words?.length) wordMap.set(line.key, doc)
  }
  // 模板 loadAll() 会无条件 fetch('assets/app.json')，缺了就 JSON 解析失败；没有真 app 动画时先写空表占位
  const wsAssets = join(workspace, 'assets')
  mkdirSync(wsAssets, { recursive: true })
  const appJson = join(wsAssets, 'app.json')
  if (!existsSync(appJson)) {
    writeJson(appJson, {})
    options.onLog?.('app.json 缺失 → 写空表占位（真 app 手部动画待素材导入）')
  }
  // #9 角标：模板的 episode.json 是 EP.05 的，写成本期项目的期号/标题（其余 clips/app 等沿用模板）
  const epFile = join(workspace, 'episode.json')
  const episodeDoc = readJson(epFile, null)
  if (episodeDoc && typeof episodeDoc === 'object') {
    const ep = String(project.data?.episode ?? '').trim()
    const title = String(project.data?.title ?? '').trim()
    let changed = false
    if (ep && episodeDoc.ep !== ep) {
      episodeDoc.ep = ep
      changed = true
    }
    if (title && episodeDoc.title !== title) {
      episodeDoc.title = title
      changed = true
    }
    if (changed) {
      writeJson(epFile, episodeDoc)
      options.onLog?.(`本期角标：${episodeDoc.ep} · ${episodeDoc.title}`)
    }
  }
  // tl 定制：`--tl <file>` 时直接用导入的原片时间线（同题对照时用原片配音+时间线，不重算 beats）
  /** @type {any} */
  let asset
  if (options.tlFile) {
    const imported = readJson(options.tlFile, null)
    if (!imported || typeof imported !== 'object' || !imported.scenes || !imported.beats) {
      throw new Error(`--tl 指定的不是合法时间线资产（需要 scenes/beats）：${options.tlFile}`)
    }
    asset = { duration: imported.duration, scenes: imported.scenes, beats: imported.beats, subs: imported.subs ?? [], voice: imported.voice ?? [], precision: imported.precision ?? {} }
    options.onLog?.(`使用导入的原片时间线：${Object.keys(asset.scenes).length} 场景 / ${asset.subs.length} 条字幕 / ${asset.duration}s`)
  } else {
    asset = buildTimelineAsset(timeline, copyLines, shape, wordMap)
  }

  const assetsDir = join(workspace, 'assets')
  mkdirSync(assetsDir, { recursive: true })
  writeJson(join(assetsDir, `tl-${lang}.json`), asset)

  const storyboard = readStoryboard(project)
  const manifest = {
    createdAt: formatShanghaiFull(),
    lang,
    workspace: 'render/compose',
    template: options.src,
    timelineVersion: timeline.version,
    copyVersion: project.stage('copy').version ?? null,
    storyboardVersion: project.stage('storyboard').version ?? null,
    durationSeconds: asset.duration,
    scenes: Object.keys(asset.scenes).length,
    subs: asset.subs.length,
    beats: Object.fromEntries(Object.entries(asset.beats).map(([key, value]) => [key, value.length])),
    hasPoseAssets: existsSync(join(assetsDir, 'pose')),
    templateScenes: {
      required: templateMeta.keys,
      used: usedKeys,
      missing: templateMeta.keys.filter((key) => !usedKeys.includes(key)),
      matchedScenes: usedKeys.length,
      requiredScenes: templateMeta.keys.length,
    },
    note: '画面合成准备完成；真正出帧由 render 阶段跑 TEMPLATE index.html',
    storyboardRows: Array.isArray(storyboard?.rows) ? storyboard.rows.length : 0,
  }
  writeJson(join(workspace, 'compose.json'), manifest)

  const created = await createVersion(
    project,
    'compose',
    (dir) => {
      writeJson(join(dir, 'compose.json'), manifest)
      // 版本目录里也留一份时间线资产（体积很小，方便回溯"这一版合成用的是哪条时间线"）
      writeJson(join(dir, `tl-${lang}.json`), asset)
    },
    { note: options.note ?? `画面合成准备 ${manifest.scenes} 场景 / ${manifest.subs} 条字幕` },
  )
  project.completeStage('compose')
  project.recordHistory({
    action: 'run',
    stage: 'compose',
    version: created.id,
    note: `合成准备：${manifest.scenes} 场景，${asset.duration}s`,
  })
  project.save()

  return { version: created.id, workspace, manifest }
}

/**
 * 极简"工程搭建"：把 TEMPLATE `src` 复制成项目的 `src/`（后续 compose/render 都从它出发）。
 * 只复制代码与资产，不复制帧、输出、缓存。
 *
 * @param {import('./project.js').Project} project
 * @param {{src: string, note?: string, force?: boolean}} options
 */
export async function scaffoldProject(project, options) {
  const src = options?.src
  if (!src) throw new Error('缺少 TEMPLATE src：`vwb scaffold <项目> --src <TEMPLATE/src>`')
  const target = join(project.dir, 'src', 'template')
  if (options.force !== false) rmSync(target, { recursive: true, force: true })
  mkdirSync(target, { recursive: true })
  cpSync(src, target, {
    recursive: true,
    force: true,
    filter: (source) => !/[\\/](frames|out|__pycache__|node_modules)([\\/]|$)/.test(source),
  })

  const manifest = {
    createdAt: formatShanghaiFull(),
    source: src,
    target: 'src/template',
    episode: readJson(join(target, 'episode.json'), null)?.ep ?? null,
    title: readJson(join(target, 'episode.json'), null)?.title ?? null,
    hasAssets: existsSync(join(target, 'assets')),
    note: '工程骨架已复制；素材（pose/slots/app 帧）按素材单从渲染机导入或生成',
  }
  writeJson(join(project.dir, 'src', 'scaffold.json'), manifest)

  const created = await createVersion(project, 'scaffold', (dir) => writeJson(join(dir, 'scaffold.json'), manifest), {
    note: options.note ?? '复制 TEMPLATE 工程骨架',
  })
  project.completeStage('scaffold')
  project.recordHistory({ action: 'run', stage: 'scaffold', version: created.id, note: '工程骨架就位' })
  project.save()
  return { version: created.id, manifest, target }
}

function round3(value) {
  return Math.round(Number(value) * 1000) / 1000
}
