/**
 * 导入 Pose-Hub 渲染机已经跑完的 run（W6）。
 *
 * 只读原 run 目录：默认把需要的东西 **复制** 进项目 `assets/run-<lang>/`，不改、不删原目录。
 * 用途：EP.05 的真实画面在渲染机上（`video-only.mp4` = 2358 帧 / 78.6 s 的真画面，无音轨），
 * 导进来之后渲染管线可以把「占位画面」换成真画面，用我们自己的混音去 mux。
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { formatShanghaiShort } from './time.js'
import { runProcess } from './exec.js'

/** 允许导入的媒体后缀。 */
const MEDIA_EXT = new Set(['.mp4', '.mov', '.m4a', '.aac', '.wav', '.mp3'])

/**
 * 只读检查一个 run 目录里有什么。
 * @param {string} runDir
 */
export function inspectRun(runDir) {
  const root = resolve(runDir)
  if (!existsSync(root)) throw new Error(`run 目录不存在：${root}`)
  /** @type {{lang: string, dir: string, videoOnly: string|null, final: string|null, frames: number, audio: string|null, sizeBytes: number}[]} */
  const langs = []
  for (const name of readdirSync(root)) {
    const dir = join(root, name)
    let info
    try {
      info = statSync(dir)
    } catch {
      continue
    }
    if (!info.isDirectory() || !/^[a-z]{2}$/.test(name)) continue

    const videoOnly = firstFile(join(dir, 'video-only.mp4'))
    const outDir = join(dir, 'out')
    const final = existsSync(outDir)
      ? (readdirSync(outDir).find((file) => file.endsWith('.mp4')) ?? null)
      : null
    const framesDir = join(dir, 'frames')
    const frames = existsSync(framesDir)
      ? readdirSync(framesDir).filter((file) => /\.(jpg|jpeg|png)$/i.test(file)).length
      : 0
    // 音频可能在 run 根的 ../audio/<lang>.m4a
    const audioCandidates = [
      join(dir, 'audio', `${name}.m4a`),
      join(dirname(dir), 'audio', `${name}.m4a`),
    ]
    const audio = audioCandidates.map((file) => firstFile(file)).find(Boolean) ?? null

    langs.push({
      lang: name,
      dir,
      videoOnly,
      final: final ? join(outDir, final) : null,
      frames,
      audio,
      sizeBytes: langs.length >= 0 ? 0 : 0,
    })
  }
  return { root, langs }
}

/**
 * 把某个语言的成片素材复制进项目。
 *
 * @param {import('./project.js').Project} project
 * @param {object} options
 * @param {string} options.from run 目录
 * @param {string} [options.lang] 默认 zh
 * @param {{ffprobe?: string, roots?: any, onProgress?: (line: string) => void}} [options.extra]
 */
export async function importRun(project, options) {
  const { from, lang = 'zh' } = options
  const info = inspectRun(from)
  const entry = info.langs.find((item) => item.lang === lang)
  if (!entry) {
    throw new Error(`run 里没有 ${lang} 这一套（有：${info.langs.map((item) => item.lang).join('、') || '无'}）`)
  }
  if (!entry.videoOnly) throw new Error(`${lang} 里没有 video-only.mp4，没法当画面源`)

  const targetDir = join(project.dir, 'assets', `run-${lang}`)
  mkdirSync(targetDir, { recursive: true })

  const copied = []
  /** 只复制画面源 + 参考成片（如果有）；帧序列太大了，不复制。 */
  for (const file of [entry.videoOnly, entry.final]) {
    if (!file || !existsSync(file)) continue
    const target = join(targetDir, basename(file))
    if (!existsSync(target) || statSync(target).size !== statSync(file).size) {
      options.onProgress?.(`复制 ${basename(file)}（${(statSync(file).size / 1024 / 1024).toFixed(1)} MB）…`)
      copyFileSync(file, target)
    }
    copied.push({
      file: target,
      rel: `assets/run-${lang}/${basename(file)}`,
      bytes: statSync(target).size,
    })
  }

  /** 量一下画面源的规格，渲染时要用。 */
  const probe = await probeVideo(entry.videoOnly, options.extra)
  const manifest = {
    importedAt: formatShanghaiShort(),
    source: from,
    lang,
    copied,
    sourceMeta: {
      durationSeconds: probe.duration,
      width: probe.width,
      height: probe.height,
      fps: probe.fps,
      frames: probe.frames,
      hasAudio: probe.hasAudio,
      framesInRun: entry.frames,
    },
    note: '只读源 run；这里复制的是 video-only.mp4（真画面、无音轨）与参考成片，帧序列没复制',
  }
  writeJson(join(project.dir, 'assets', `run-${lang}.json`), manifest)
  project.recordHistory({ action: 'import', stage: 'render', note: `导入 run 素材（${lang}）` })
  project.save()
  return { ...manifest, dir: targetDir }
}

/**
 * 读已导入的 run 素材。
 * @param {import('./project.js').Project} project
 */
export function readImportedRun(project) {
  const file = join(project.dir, 'assets', 'run-zh.json')
  const manifest = readJson(file, null)
  if (!manifest) return { exists: false }
  const video = (manifest.copied ?? []).find((item) => /video-only/.test(item.rel))
  return {
    exists: Boolean(video) && existsSync(join(project.dir, video.rel)),
    ...manifest,
    video, 
    url: video
      ? `/video-workbench/media?project=${encodeURIComponent(project.slug)}&rel=${encodeURIComponent(video.rel)}`
      : null,
  }
}

async function probeVideo(file, options = {}) {
  const ffmpeg = options.ffprobe ?? options.ffmpeg ?? 'ffmpeg'
  const ffprobe = String(ffmpeg).replace(/ffmpeg(\.exe)?$/i, 'ffprobe$1')
  const result = await runProcess({
    file: ffprobe,
    args: ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file],
    roots: options.roots,
    timeoutMs: 60_000,
  })
  if (result.code !== 0) return { duration: 0, width: 0, height: 0, fps: 0, frames: 0, hasAudio: false }
  try {
    const data = JSON.parse(String(result.stdout))
    const video = data.streams?.find((stream) => stream.codec_type === 'video')
    const audio = data.streams?.find((stream) => stream.codec_type === 'audio')
    const [num, den] = String(video?.avg_frame_rate ?? '0/1').split('/').map(Number)
    return {
      duration: Math.round(Number(data.format?.duration ?? 0) * 1000) / 1000,
      width: video?.width ?? 0,
      height: video?.height ?? 0,
      fps: den ? Math.round((num / den) * 1000) / 1000 : 0,
      frames: Number(video?.nb_frames ?? 0) || 0,
      hasAudio: Boolean(audio),
    }
  } catch {
    return { duration: 0, width: 0, height: 0, fps: 0, frames: 0, hasAudio: false }
  }
}

function firstFile(file) {
  return existsSync(file) && statSync(file).isFile() ? file : null
}

void MEDIA_EXT
