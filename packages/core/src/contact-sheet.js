/**
 * 关键帧自查（阶段 9）：在整片渲染前，先抽 6 个时间点出图拼成一张 sheet，给开哥看有没有画面错。
 *
 * 用 TEMPLATE 真渲染器出图（不是从成片里截），所以能在"还没渲整片"时就发现画面问题。
 */
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { writeJson } from './atomic.js'
import { runProcess } from './exec.js'
import { readTimeline } from './timeline.js'
import { prepareTemplateWorkspace, renderTemplateFrames } from './template.js'
import { createVersion } from './versions.js'
import { formatShanghaiFull, formatShanghaiShort } from './time.js'

/**
 * 抽帧时间点：默认按场景均分取 6 个（每场景取中点），少场景时退化为按总时长均分。
 * @param {{totalSeconds: number, scenes: {start: number, end: number}[]}} timeline
 * @param {number} [count]
 */
export function defaultSampleTimes(timeline, count = 6) {
  const total = Number(timeline?.totalSeconds) || 0
  if (total <= 0) return []
  const scenes = Array.isArray(timeline?.scenes) ? timeline.scenes : []
  if (scenes.length >= count) {
    const step = scenes.length / count
    return Array.from({ length: count }, (_, index) => {
      const scene = scenes[Math.min(scenes.length - 1, Math.floor(index * step))]
      return round2((scene.start + scene.end) / 2)
    })
  }
  return Array.from({ length: count }, (_, index) => round2((total * (index + 0.5)) / count))
}

/**
 * 出关键帧拼图。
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

  const workspace = options.workspace ?? prepareTemplateWorkspace(project, { src: options.src })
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
