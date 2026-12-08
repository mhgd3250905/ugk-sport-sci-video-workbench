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
import { readStoryboard } from './storyboard.js'
import { createVersion } from './versions.js'
import { prepareTemplateWorkspace } from './template.js'
import { formatShanghaiFull } from './time.js'

/**
 * 时间线 + 文案 → 渲染器的 tl-<lang>.json（纯函数，方便测试）。
 *
 * 关键点（都是踩过的坑）：
 *  - `beats` 的数量**必须**沿用模板期望的数量（他们 tl-zh.json 里每个场景的 beat 数），
 *    少一个模板取 `bs[9]` 就会 undefined 崩；
 *  - `^` 是"画面节拍、不切字幕"，做字幕时按分隔符处理更安全（否则 ^ 会漏进字幕）。
 *
 * @param {{totalSeconds: number, scenes: {key: string, start: number, end: number, text?: string, silent?: boolean}[]}} timeline
 * @param {Map<string, string>} copyLines key → 原始文案（保留 | 分句）
 * @param {Record<string, number[]>} [beatsShape] 模板期望的 beats（key → 数组），只用它的长度
 */
export function buildTimelineAsset(timeline, copyLines, beatsShape = {}) {
  /** @type {Record<string, [number, number]>} */
  const scenes = {}
  /** @type {Record<string, number[]>} */
  const beats = {}
  /** @type {[string, number, number, string][]} */
  const subs = []

  for (const scene of timeline.scenes) {
    scenes[scene.key] = [round3(scene.start), round3(scene.end)]
    const expected = beatsShape?.[scene.key]?.length ?? 0
    const beatCount = Math.max(1, expected || 6)
    beats[scene.key] = Array.from({ length: beatCount }, (_, index) =>
      round3(scene.start + ((scene.end - scene.start) * index) / beatCount),
    )
    if (scene.silent) continue
    const source = String(copyLines.get(scene.key) ?? scene.text ?? '')
    // 只有 | 切字幕；^ 是画面节拍，不切（Hark 2026-12-08 定）
    const chunks = source
      .replace(/\^/g, '')
      .split('|')
      .map((part) => part.trim())
      .filter(Boolean)
    if (chunks.length === 0) continue
    const span = (scene.end - scene.start) / chunks.length
    chunks.forEach((chunk, index) => {
      subs.push([chunk, round3(scene.start + index * span), round3(scene.start + (index + 1) * span), scene.key])
    })
  }

  return {
    duration: round3(timeline.totalSeconds),
    scenes,
    beats,
    subs,
    voice: [],
  }
}

/**
 * 画面合成：准备工程工作区 + 写 tl-<lang>.json。
 *
 * @param {import('./project.js').Project} project
 * @param {object} options
 * @param {string} options.src TEMPLATE `src` 目录
 * @param {string} [options.lang] zh / en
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
  const asset = buildTimelineAsset(timeline, copyLines, shape)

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
