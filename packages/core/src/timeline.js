/**
 * 时间线（阶段 7）：把配音时长 + 分镜行排成一条时间轴，并可版本化保存。
 *
 * 口径：
 *  - 一句一段（scene），按配音顺序首尾相接；
 *  - 每段之间留 `pauseSec`（默认 0.35 s，tighten 后是 0.26）；
 *  - 静音句（片尾 Tag）用它自己的 silent 秒数；
 *  - 素材与画面文案从分镜表按 key 对齐，找不到就留空（界面标红）。
 *
 * 保存 = 新版本，永不覆盖。界面拖动边界后写回的就是新版本。
 */
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { createVersion, currentVersionDir } from './versions.js'
import { formatShanghaiShort } from './time.js'
import { readStoryboard } from './storyboard.js'
import { readVoice, computePeaks, voiceFileOf } from './voice.js'

export const DEFAULT_FPS = 30

/**
 * 句子前后的留白（对齐 TEMPLATE `timeline.py` 的 LEAD/TAIL，Hark 2026-12-08 定）。
 *
 * `timeline.py` 的规则：每句语音从 `场景开始 + LEAD` 开始说，说完再留 `TAIL` 才切下一幕。
 * 没列到的 key 用 `DLEAD / DTAIL`。
 */
export const LEAD = Object.freeze({ hook: 0.4, ex1: 0.35, ex2: 0.3, ex3: 0.3 })
export const TAIL = Object.freeze({ load: 0.2, setup: 0.25, outro: 0.35 })
export const DLEAD = 0.08
export const DTAIL = 0.15

/** 兼容旧调用方：固定停顿不再是默认口径。 */
export const DEFAULT_PAUSE_SEC = 0

/**
 * 按当前配音与分镜生成时间线（不落盘）。
 * @param {import('./project.js').Project} project
 * @param {{lead?: Record<string, number>, tail?: Record<string, number>, lang?: string}} [options]
 */
export function buildTimeline(project, options = {}) {
  const leadMap = options.lead ?? LEAD
  const tailMap = options.tail ?? TAIL
  const voice = readVoice(project, { lang: options.lang ?? 'zh' })
  if (voice.lines.length === 0) {
    throw new Error('还没有配音，先跑「配音」再生成时间线。')
  }
  const storyboard = readStoryboard(project)
  /** key → 分镜行（分镜的 scene 通常与文案 key 同名） */
  const storyboardByKey = new Map(storyboard.rows.map((row) => [row.scene, row]))

  let cursor = 0
  const scenes = voice.lines.map((line, index) => {
    const duration = line.silent ? line.silent : (line.durationSeconds ?? 0)
    // 空骨架行（正文未填）不占时间线（Hark 2026-12-08 按模板新建）
    if (!line.silent && (!duration || duration <= 0)) return null
    const start = round3(cursor)
    // 静音句（片尾 Tag）不配音，直接占满自己的秒数
    if (line.silent) {
      const end = round3(start + duration)
      cursor = end
      const board = storyboardByKey.get(line.key) ?? null
      return {
        index: index + 1,
        key: line.key,
        start,
        end,
        duration: round3(duration),
        speechStart: null,
        silent: true,
        text: line.text ?? '',
        picture: board?.picture ?? '',
        asset: board?.asset ?? '',
        status: board ? 'mapped' : 'unmapped',
      }
    }
    const lead = leadMap[line.key] ?? DLEAD
    const tail = tailMap[line.key] ?? DTAIL
    const speechStart = round3(start + lead)
    const end = round3(speechStart + duration + tail)
    cursor = end
    const board = storyboardByKey.get(line.key) ?? null
    return {
      index: index + 1,
      key: line.key,
      start,
      end,
      duration: round3(duration),
      speechStart,
      silent: false,
      text: line.text ?? '',
      picture: board?.picture ?? '',
      asset: board?.asset ?? '',
      status: board ? 'mapped' : 'unmapped',
    }
  }).filter((scene) => scene !== null)

  return {
    fps: DEFAULT_FPS,
    scenes,
    totalSeconds: round3(scenes.length ? scenes[scenes.length - 1].end : 0),
  }
}

/**
 * 分析时间线：重叠、零时长、缺素材、未对齐分镜。
 * @param {{start: number, end: number, key: string, asset?: string, status?: string}[]} scenes
 */
export function analyzeTimeline(scenes) {
  /** @type {{type: string, at: number, message: string}[]} */
  const issues = []
  let previousEnd = 0
  scenes
    .slice()
    .sort((a, b) => a.start - b.start)
    .forEach((scene) => {
      if (!(scene.end > scene.start)) {
        issues.push({ type: 'zero', at: scene.start, message: `「${scene.key}」时长为 0` })
      }
      if (scene.start < previousEnd - 1e-6) {
        issues.push({
          type: 'overlap',
          at: round3(scene.start),
          message: `「${scene.key}」与前一段重叠 ${round3(previousEnd - scene.start)}s`,
        })
      }
      // 静音段（片尾 App Tag 等）用的是模板固定画面，不要求 3D 素材，也不算"未对齐分镜"
      if (!scene.silent) {
        if (scene.asset === '') {
          issues.push({ type: 'missing-asset', at: round3(scene.start), message: `「${scene.key}」没有素材` })
        }
        if (scene.status === 'unmapped') {
          issues.push({ type: 'unmapped', at: round3(scene.start), message: `「${scene.key}」在分镜表里没有对应行` })
        }
      }
      previousEnd = Math.max(previousEnd, scene.end)
    })
  return {
    issues,
    totalSeconds: round3(scenes.reduce((max, scene) => Math.max(max, scene.end), 0)),
    ok: issues.length === 0,
  }
}

/**
 * 读当前时间线版本。
 * @param {import('./project.js').Project} project
 * @param {{lang?: string}} [options] 默认 zh；英文版读 tl-en.json
 */
export function readTimeline(project, options = {}) {
  const lang = options.lang ?? 'zh'
  const dir = currentVersionDir(project, 'timeline')
  if (!dir) {
    return { version: null, fps: DEFAULT_FPS, scenes: [], totalSeconds: 0, issues: [], ok: false }
  }
  const data = readJson(join(dir, `tl-${lang}.json`), null)
  if (!data || !Array.isArray(data.scenes)) {
    return { version: null, fps: DEFAULT_FPS, scenes: [], totalSeconds: 0, issues: [], ok: false }
  }
  const analysis = analyzeTimeline(data.scenes)
  return {
    version: project.stage('timeline').version,
    fps: data.fps ?? DEFAULT_FPS,
    createdAtLabel: data.createdAt ?? '',
    voiceVersion: data.voiceVersion ?? null,
    builder: data.builder ?? null,
    scenes: data.scenes,
    ...analysis,
  }
}

/**
 * 保存成一个新版本。
 * @param {import('./project.js').Project} project
 * @param {{start: number, end: number, key: string}[]} scenes
 * @param {{note?: string, fps?: number, lang?: string}} [options]
 */
export async function saveTimeline(project, scenes, options = {}) {
  const lang = options.lang ?? 'zh'
  const normalized = normalizeScenes(scenes)
  const analysis = analyzeTimeline(normalized)
  const version = await createVersion(
    project,
    'timeline',
    (dir) => {
      writeJson(join(dir, `tl-${lang}.json`), {
        schema: 1,
        fps: options.fps ?? DEFAULT_FPS,
        createdAt: formatShanghaiShort(),
        scenes: normalized,
        totalSeconds: analysis.totalSeconds,
        // 这版时间线按哪版配音排的（开哥 23:29：合成前预检「时间线对不上配音」靠它）
        ...(options.voiceVersion ? { voiceVersion: String(options.voiceVersion) } : {}),
        ...(options.builder ? { builder: String(options.builder) } : {}),
      })
    },
    { note: options.note ?? '保存时间线新版本' },
  )
  project.completeStage('timeline')
  project.recordHistory({
    action: 'run',
    stage: 'timeline',
    version: version.id,
    note: options.note ?? `${normalized.length} 段 / ${analysis.totalSeconds}s`,
  })
  project.save()
  return { version: version.id, scenes: normalized, ...analysis }
}

/**
 * 规整段：按 start 排序、补 duration、收敛小数。
 * @param {unknown[]} scenes
 */
export function normalizeScenes(scenes) {
  if (!Array.isArray(scenes)) throw new Error('时间线必须是数组')
  // 先规整时间，再排序，最后按顺序编号——这样缺 key 的自动名字与最终顺序一致
  const staged = scenes.map((raw) => {
    const scene = /** @type {any} */ (raw ?? {})
    const start = round3(Math.max(0, Number(scene.start) || 0))
    const end = round3(Math.max(start, Number(scene.end) || 0))
    return {
      rawKey: typeof scene.key === 'string' ? scene.key.trim() : '',
      start,
      end,
      silent: Boolean(scene.silent),
      text: String(scene.text ?? ''),
      picture: String(scene.picture ?? ''),
      asset: String(scene.asset ?? ''),
      status: String(scene.status ?? 'mapped'),
    }
  })
  return staged
    .sort((a, b) => a.start - b.start)
    .map((scene, index) => ({
      index: index + 1,
      key: scene.rawKey || `scene-${index + 1}`,
      start: scene.start,
      end: scene.end,
      duration: round3(scene.end - scene.start),
      silent: scene.silent,
      text: scene.text,
      picture: scene.picture,
      asset: scene.asset,
      status: scene.status,
    }))
}

/**
 * 给每个场景附上波形峰值（时间线界面直接画）。
 * @param {import('./project.js').Project} project
 * @param {{key: string}[]} scenes
 * @param {{buckets?: number, lang?: string}} [options]
 */
export function attachPeaks(project, scenes, options = {}) {
  const buckets = options.buckets ?? 160
  return scenes.map((scene) => {
    const file = voiceFileOf(project, scene.key, { lang: options.lang ?? 'zh' })
    return {
      ...scene,
      peaks: file ? computePeaks(file, buckets) : [],
      audioPath: file ? file : null,
    }
  })
}

function round3(value) {
  return Math.round(value * 1000) / 1000
}
