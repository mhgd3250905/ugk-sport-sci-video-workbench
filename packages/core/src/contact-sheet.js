/**
 * 关键帧自查（阶段 9）：在整片渲染前，先抽 6 个时间点出图拼成一张 sheet，给开哥看有没有画面错。
 *
 * 用 TEMPLATE 真渲染器出图（不是从成片里截），所以能在"还没渲整片"时就发现画面问题。
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { writeJson } from './atomic.js'
import { runProcess } from './exec.js'
import { readTimeline } from './timeline.js'
import { prepareTemplateWorkspace, renderTemplateFrames } from './template.js'
import { createVersion, currentVersionDir } from './versions.js'
import { formatShanghaiFull, formatShanghaiShort } from './time.js'

/**
 * 单个场景要抽的三个时间点（Hark 2026-12-08 定的口径，**不再取中点**）：
 *  1. 场景开始 +0.5 s（画面刚入、字幕未走）
 *  2. 叠加线完全显现后（模板没有"叠加线时长"数据，按场景 40% 且不超过 1.2 s 估）
 *  3. 切镜前 0.2 s（最后一眼，最容易发现画面错）
 *
 * @param {{start: number, end: number}} scene
 */
export function sceneSampleTimes(scene) {
  const start = Number(scene?.start) || 0
  const end = Number(scene?.end) || start
  const duration = Math.max(0, end - start)
  const afterStart = round2(start + 0.5)
  const overlay = round2(Math.min(end - 0.25, start + Math.min(1.2, duration * 0.4)))
  const beforeCut = round2(Math.max(start + 0.1, end - 0.2))
  return [afterStart, overlay, beforeCut].filter((value, index, list) => list.indexOf(value) === index)
}

/**
 * 抽帧时间点：按场景取「开始+0.5 / 叠加线显现后 / 切镜前」，跨场景均匀挑 count 个；
 * 片尾 tag（静音段）单独补一个"开始 +0.3 s"。
 *
 * @param {{totalSeconds: number, scenes: {start: number, end: number, key?: string, silent?: boolean}[]}} timeline
 * @param {number} [count]
 */
export function defaultSampleTimes(timeline, count = 6) {
  const total = Number(timeline?.totalSeconds) || 0
  if (total <= 0) return []
  const scenes = Array.isArray(timeline?.scenes) ? timeline.scenes : []
  const tagScene = scenes.find((scene) => scene.key === 'tag' || scene.silent)
  const normal = scenes.filter((scene) => scene !== tagScene)

  /** 候选：按场景顺序铺开，每个场景 3 个点 */
  /** @type {number[]} */
  const candidates = []
  for (const scene of normal) candidates.push(...sceneSampleTimes(scene))
  if (candidates.length === 0) {
    // 退化：没有场景（或只有 tag），按总时长均分
    return Array.from({ length: count }, (_, index) => round2((total * (index + 0.5)) / count))
  }

  const tagTime = tagScene ? round2(Math.min(total - 0.1, (Number(tagScene.start) || 0) + 0.3)) : null
  const wanted = tagTime === null ? count : Math.max(1, count - 1)
  const picked = []
  for (let index = 0; index < wanted; index += 1) {
    const at = candidates[Math.min(candidates.length - 1, Math.floor((index * candidates.length) / wanted))]
    if (!picked.includes(at)) picked.push(at)
  }
  if (tagTime !== null && !picked.includes(tagTime)) picked.push(tagTime)
  return picked
}

/**
 * 从**已有视频**抽关键帧拼图（EP.05 的 TEMPLATE assets 不在本机时的替代路径）。
 *
 * 用途：真画面素材是渲染机渲好的 `video-only.mp4` 时，没有 `src/index.html` 可跑，
 * 就直接按时间线抽帧自查 —— 仍然是工作台能力，不需要手改任何中间文件。
 *
 * @param {import('./project.js').Project} project
 * @param {object} options
 * @param {string} options.video 视频文件（项目内相对路径或绝对路径）
 * @param {number[]} [options.times]
 * @param {number} [options.cols]
 * @param {string} [options.ffmpeg]
 * @param {any} [options.roots]
 * @param {(line: string) => void} [options.onLog]
 */
export async function buildContactSheetFromVideo(project, options) {
  if (!options?.video) throw new Error('缺少视频：`vwb contact-sheet <项目> --video <视频文件>`')
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const video = options.video.startsWith(project.dir) ? options.video : join(project.dir, options.video)
  if (!existsSync(video)) throw new Error(`视频不存在：${options.video}`)

  const timeline = readTimeline(project)
  if (!timeline.version) throw new Error('还没有时间线：先跑「配音」和「时间线」。')

  const times = options.times?.length ? options.times.map(round2) : defaultSampleTimes(timeline)
  if (times.length === 0) throw new Error('没有可抽的时间点（时间线是空的？）')
  const cols = Math.max(1, Number(options.cols) || 3)
  const stamp = formatShanghaiShort().replace(/[: ]/g, '-')
  const sheetDir = join(project.dir, 'out', 'check', `contact-${stamp}`)
  rmSync(sheetDir, { recursive: true, force: true })
  mkdirSync(sheetDir, { recursive: true })

  options.onLog?.(`从视频抽 ${times.length} 帧：${times.join(', ')} s`)
  for (const [index, at] of times.entries()) {
    const result = await runProcess({
      file: ffmpeg,
      args: [
        '-y',
        '-loglevel',
        'error',
        '-ss',
        String(at),
        '-i',
        video,
        '-frames:v',
        '1',
        '-vf',
        'scale=360:-1',
        join(sheetDir, `f${String(index).padStart(3, '0')}.jpg`),
      ],
      roots: options.roots,
      timeoutMs: 5 * 60 * 1000,
    })
    if (result.code !== 0) throw new Error(`抽第 ${index + 1} 帧失败（${at}s）：${String(result.stderr).slice(-200)}`)
  }

  const rows = Math.ceil(times.length / cols)
  const sheetFile = join(project.dir, 'out', 'check', `contact-sheet-${stamp}.jpg`)
  const tile = await runProcess({
    file: ffmpeg,
    args: [
      '-y', '-loglevel', 'error',
      '-framerate', '1',
      '-start_number', '0',
      '-i', join(sheetDir, 'f%03d.jpg'),
      '-vf', `scale=360:-1,tile=${cols}x${rows}:padding=8:margin=8`,
      '-frames:v', '1',
      sheetFile,
    ],
    roots: options.roots,
    timeoutMs: 10 * 60 * 1000,
  })
  if (tile.code !== 0 || !existsSync(sheetFile)) throw new Error(`拼图失败：${String(tile.stderr).slice(-300)}`)

  const manifest = {
    createdAt: formatShanghaiFull(),
    mode: 'from-video',
    video: options.video,
    times,
    frames: times.length,
    cols,
    rows,
    sheet: `out/check/contact-sheet-${stamp}.jpg`,
    framesDir: `out/check/contact-${stamp}`,
    timelineVersion: timeline.version,
    note: '关键帧自查（从已渲好的真画面视频抽帧）：整片渲染前先看画面对不对',
  }
  const created = await createVersion(project, 'contact-sheet', (dir) => writeJson(join(dir, 'contact-sheet.json'), manifest), {
    note: `关键帧（视频抽帧）${times.length} 张`,
  })
  project.completeStage('contact-sheet')
  project.recordHistory({ action: 'run', stage: 'contact-sheet', version: created.id, note: `视频抽帧 ${times.length} 张` })
  project.save()
  return { version: created.id, ...manifest, sheetPath: sheetFile }
}

/**
 * 出关键帧拼图（模板渲染器逐帧出图）。
 *
 * @param {import('./project.js').Project} project
 * @param {object} options
 * @param {string} options.src TEMPLATE `src`
 * @param {number[]} [options.times] 秒；默认按时间线抽 6 个
 * @param {number} [options.cols] 拼图列数（默认 3，6 张 → 3×2）
 * @param {string} [options.lang]
 * @param {string} [options.ffmpeg]
 * @param {any} [options.roots]
 * @param {(line: string) => void} [options.onLog]
 */
export async function buildContactSheet(project, options) {
  if (!options?.src) throw new Error('缺少 TEMPLATE src：`vwb contact-sheet <项目> --src <TEMPLATE/src>`')
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const lang = options.lang ?? 'zh'
  const timeline = readTimeline(project)
  if (!timeline.version) throw new Error('还没有时间线：先跑「配音」和「时间线」。')

  const times = options.times?.length ? options.times.map(round2) : defaultSampleTimes(timeline)
  if (times.length === 0) throw new Error('没有可抽的时间点（时间线是空的？）')
  const cols = Math.max(1, Number(options.cols) || 3)

  const composed = join(project.dir, 'render', 'template')
  const workspace = options.workspace
    ?? (existsSync(join(composed, 'assets', 'tl-zh.json')) ? composed : prepareTemplateWorkspace(project, { src: options.src }))
  const stamp = formatShanghaiShort().replace(/[: ]/g, '-')
  const sheetDir = join(project.dir, 'out', 'check', `contact-${stamp}`)
  rmSync(sheetDir, { recursive: true, force: true })
  mkdirSync(sheetDir, { recursive: true })

  options.onLog?.(`抽 ${times.length} 帧：${times.join(', ')} s`)
  await renderTemplateFrames({
    workspace,
    lang,
    which: times.map(String).join(','),
    framesDir: sheetDir,
    roots: options.roots,
    onLog: options.onLog,
    // 逐镜引擎（⑤成片走 render-shots.mjs 时）：同一引擎、同一 style、同一占位框
    ...(options.engine ? { renderer: options.engine.renderer, rendererArgs: options.engine.rendererArgs, env: options.engine.env } : {}),
    ...(options.gpu === false ? { gpu: false } : {}),
  })

  // 模板渲染器按 t<秒>.jpg 命名，排序后统一改成 f000.jpg… 给 ffmpeg tile 用
  const rendered = readdirSync(sheetDir)
    .filter((file) => /^t[\d.]+\.(jpg|png)$/i.test(file))
    .sort((a, b) => Number(a.slice(1).replace(/\.[^.]+$/, '')) - Number(b.slice(1).replace(/\.[^.]+$/, '')))
  if (rendered.length === 0) throw new Error('渲染器没有产出任何抽帧')
  rendered.forEach((file, index) => {
    renameSync(join(sheetDir, file), join(sheetDir, `f${String(index).padStart(3, '0')}.jpg`))
  })

  const rows = Math.ceil(rendered.length / cols)
  const sheetFile = join(project.dir, 'out', 'check', `contact-sheet-${stamp}.jpg`)
  const tile = await runProcess({
    file: ffmpeg,
    args: [
      '-y',
      '-loglevel',
      'error',
      '-framerate',
      '1',
      '-start_number',
      '0',
      '-i',
      join(sheetDir, 'f%03d.jpg'),
      '-vf',
      `scale=360:-1,tile=${cols}x${rows}:padding=8:margin=8`,
      '-frames:v',
      '1',
      sheetFile,
    ],
    roots: options.roots,
    timeoutMs: 10 * 60 * 1000,
  })
  if (tile.code !== 0 || !existsSync(sheetFile)) {
    throw new Error(`拼图失败：${String(tile.stderr).slice(-300)}`)
  }

  const manifest = {
    createdAt: formatShanghaiFull(),
    times,
    frames: rendered.length,
    cols,
    rows,
    sheet: `out/check/contact-sheet-${stamp}.jpg`,
    framesDir: `out/check/contact-${stamp}`,
    timelineVersion: timeline.version,
    lang,
    note: '关键帧自查拼图：整片渲染前先看有没有画面错',
    ...(options.engine ? { renderer: 'shots-engine', placeholders: options.engine.placeholders ?? [], templateId: options.engine.templateId ?? null } : {}),
  }
  const created = await createVersion(project, 'contact-sheet', (dir) => writeJson(join(dir, 'contact-sheet.json'), manifest), {
    note: `关键帧 ${rendered.length} 张（${times.join('/')}s）`,
  })
  project.completeStage('contact-sheet')
  project.recordHistory({
    action: 'run',
    stage: 'contact-sheet',
    version: created.id,
    note: `抽 ${rendered.length} 帧拼图`,
  })
  project.save()

  return { version: created.id, ...manifest, sheetPath: sheetFile, sheetUrlRel: manifest.sheet }
}

function round2(value) {
  return Math.round(Number(value) * 100) / 100
}

/** 最新一版关键帧拼图（⑤画面页顶部缩略图用）；没有返回 null。 */
export function readContactSheet(project) {
  const dir = currentVersionDir(project, 'contact-sheet')
  if (!dir) return null
  const doc = readJsonSafe(join(dir, 'contact-sheet.json'))
  if (!doc?.sheet || !existsSync(join(project.dir, doc.sheet))) return null
  return { version: project.stage('contact-sheet').version ?? null, ...doc }
}

function readJsonSafe(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}
