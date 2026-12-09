/**
 * 渲染（W5）：把时间线 + 混音渲成一版竖屏成片。
 *
 * **这一版的画面是占位视觉**：EP.05 的 3D 素材（`media/ep05-wrist/*.rgb-alpha.mp4`）
 * 本机一个都没有，所以画面用「深色底 + 逐句字幕 + 段落标记」。管子本身按 HANDBOOK
 * 的固定规格真跑（1080×1920 / 30fps / x264 crf18 / yuv420p / profile high level 4.1 /
 * `-bf 0` / bt709 tv range / AAC 192k 48k）。素材到位后，只需把 `color=` 这一路换成
 * `index.html` 逐帧截图，其余（字幕、混音、mux、QC）完全复用。
 */
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { runProcess } from './exec.js'
import { buildMix, readMix, mixIdentity } from './mix.js'
import { readTimeline } from './timeline.js'
import { createVersion } from './versions.js'
import { formatShanghaiShort } from './time.js'

/** HANDBOOK 0.1 的固定规格。 */
export const SPEC = Object.freeze({
  width: 1080,
  height: 1920,
  fps: 30,
  videoCodec: 'libx264',
  preset: 'medium',
  crf: 18,
  profile: 'high',
  level: '4.1',
  pixFmt: 'yuv420p',
  colorSpace: 'bt709',
  colorRange: 'tv',
  audioCodec: 'aac',
  audioBitrate: '192k',
  audioSampleRate: 48000,
  maxSeconds: 90,
})

/** 占位画面的背景色（深色主题，和 EP.01–03/05 一致）。 */
const PLACEHOLDER_BG = '0x0B0E13'
const PLACEHOLDER_FONT = 'Microsoft YaHei'
/** 字幕文件在 out/ 下的固定名字（渲染时 cwd 就是 out/，所以用相对名）。 */
const ASS_RELATIVE_NAME = 'subs-zh.ass'
/** 正文（大字幕）字号与左右留白。 */
const BODY_FONT_SIZE = 60
const BODY_MARGIN = 110

/**
 * 生成 ASS 字幕：正文 + 段落标记。
 * @param {{index: number, key: string, start: number, end: number, text: string, silent?: boolean}[]} scenes
 * @param {{title?: string, width?: number, height?: number, font?: string}} [meta]
 */
export function buildAss(scenes, meta = {}) {
  const width = meta.width ?? SPEC.width
  const height = meta.height ?? SPEC.height
  const font = meta.font ?? PLACEHOLDER_FONT
  const title = meta.title ?? ''
  // 中文没有空格：Windows 这版 ffmpeg 的 libass 不做 CJK 断行（实测整行溢出画面），
  // 所以正文按可用宽度自己硬折行。
  const bodyFontSize = BODY_FONT_SIZE
  const charsPerLine = Math.max(6, Math.floor((width - BODY_MARGIN * 2) / bodyFontSize))
  const head = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    'WrapStyle: 2',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Body,${font},${bodyFontSize},&H00FFFFFF,&H00FFFFFF,&H00101010,&H80000000,0,0,0,0,100,100,0,0,1,4,2,2,${BODY_MARGIN},${BODY_MARGIN},240,1`,
    `Style: Meta,${font},34,&H00C8D4E0,&H00C8D4E0,&H00101010,&H80000000,0,0,0,0,100,100,2,0,1,2,1,8,80,80,90,1`,
    `Style: Mark,${font},30,&H00808080,&H00808080,&H00101010,&H80000000,0,0,0,0,100,100,1,0,1,2,1,7,80,80,100,1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ]
  const rows = []
  if (title) {
    rows.push(`Dialogue: 0,${assTime(0)},${assTime(Math.min(3, lastEnd(scenes)))},Meta,,0,0,0,,${escapeAss(title)}`)
  }
  for (const scene of scenes) {
    const text = String(scene.text ?? '').trim()
    const start = scene.start
    const end = scene.end
    if (text) {
      rows.push(
        `Dialogue: 0,${assTime(start)},${assTime(end)},Body,,0,0,0,,${wrapCjk(text, charsPerLine)
          .map(escapeAss)
          .join('\\N')}`,
      )
    }
    if (!scene.silent) {
      const mark = `${String(scene.index).padStart(2, '0')}/${scenes.length} · ${scene.key}`
      rows.push(`Dialogue: 0,${assTime(start)},${assTime(end)},Mark,,0,0,0,,${escapeAss(mark)}`)
    }
  }
  return [...head, ...rows, ''].join('\n')
}

/**
 * 按视觉宽度硬折行（中文按字、英文尽量不断词）。返回**行数组**，
 * 调用方再逐行转义并用 ASS 的 `\N` 连接——注意：如果先把 `\N` 拼进文本再转义，
 * 反斜杠会被二次转义，屏幕上就会显示字面量 `\N`（W5 实测踩过）。
 * @param {string} text
 * @param {number} perLine
 * @returns {string[]}
 */
export function wrapCjk(text, perLine) {
  const source = String(text ?? '')
  /** @type {string[]} */
  const lines = []
  let current = ''
  for (const char of source) {
    if (char === '\n') {
      lines.push(current)
      current = ''
      continue
    }
    current += char
    if (visualLength(current) >= perLine && !/[A-Za-z0-9]$/.test(current)) {
      lines.push(current)
      current = ''
    }
  }
  if (current !== '') lines.push(current)
  return lines.length > 0 ? lines : ['']
}

/** 粗略视觉宽度：CJK 算 1，ASCII 算 0.55。 */
function visualLength(text) {
  let total = 0
  for (const char of String(text)) {
    total += /[\u3000-\u9fff\uff00-\uffef]/.test(char) ? 1 : 0.55
  }
  return total
}

/**
 * 渲染一版成片。
 *
 * @param {import('./project.js').Project} project
 * @param {object} [options]
 * @param {string} [options.ffmpeg]
 * @param {any} [options.roots]
 * @param {boolean} [options.tighten] 混音前是否 tighten（默认 true）
 * @param {boolean} [options.reuseMix] 复用现有混音（默认 false，会重建）
 * @param {(progress: {stage: string, percent: number, line?: string}) => void} [options.onProgress]
 */
/**
 * 整片渲染的前置条件（Hark 2026-12-08 定）：**必须先做过关键帧自查**，没有 sheet 就拦。
 * 关键帧自查不是确认点（不需要开哥点头），但"有没有生成"是硬条件；紧急情况可 `force` 显式绕过并记进 history。
 *
 * @param {import('./project.js').Project} project
 * @param {{force?: boolean}} [options]
 */
export function assertRenderPrerequisites(project, options = {}) {
  const stage = project.stage('contact-sheet')
  if (options.force) {
    project.recordHistory({
      action: 'render',
      stage: 'render',
      version: null,
      note: '⚠️ 跳过关键帧自查（--force）',
    })
    project.save()
    return { forced: true, version: stage.version ?? null }
  }
  if (!stage.version) {
    throw new Error(
      '整片渲染前必须先做关键帧自查：`vwb contact-sheet <项目> --src <TEMPLATE/src>` 出 6 帧拼图看过；确需跳过请显式加 `--force`。',
    )
  }
  return { forced: false, version: stage.version }
}

export async function renderFilm(project, options = {}) {
  assertRenderPrerequisites(project, { force: options.force })
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const outDir = join(project.dir, 'out')
  const checkDir = join(outDir, 'check')
  mkdirSync(outDir, { recursive: true })
  mkdirSync(checkDir, { recursive: true })

  const timeline = readTimeline(project)
  if (!timeline.version) throw new Error('还没有时间线：先跑「配音」和「时间线」。')

  /** 1) 混音（缺了就重建；默认总是重建，保证与时间线一致）。 */
  options.onProgress?.({ stage: 'mix', percent: 5, line: '混音中…' })
  const mix = options.reuseMix && readMix(project).exists ? readMix(project) : await buildMix(project, {
    ffmpeg,
    roots: options.roots,
    tighten: options.tighten,
  })
  const audioFile = join(project.dir, 'out', 'mix-zh.wav')
  if (!existsSync(audioFile)) throw new Error('混音文件不存在：out/mix-zh.wav')

  /** 2) 时间线因为 tighten 可能变了：以最新的再读一次。 */
  const freshTimeline = readTimeline(project)
  const totalSeconds = Math.min(SPEC.maxSeconds, freshTimeline.totalSeconds || mix.durationSeconds)
  const totalFrames = Math.round(totalSeconds * SPEC.fps)

  /** 3) 字幕（写进 out/，渲染时以 out/ 为 cwd 用相对名引用）。 */
  const assFile = join(outDir, ASS_RELATIVE_NAME)
  writeFileSync(
    assFile,
    buildAss(freshTimeline.scenes, {
      title: `${project.data.episode ?? project.slug} · ${project.data.title ?? ''}`,
    }),
    'utf8',
  )

  /** 4) 渲视频 + 套音频。画面源：占位色块，或导入的 run 真画面（video-only.mp4）。 */
  const stamp = formatShanghaiShort().replace(/[: ]/g, '-')
  const picture = options.picture ?? { mode: 'placeholder' }
  const useRealPicture = picture.mode === 'video' && picture.file && existsSync(picture.file)
  const fileName = `breaking-sci-${String(project.data.episode ?? project.slug).toLowerCase().replace(/\./g, '')}-${project.slug}-zh-${SPEC.width}x${SPEC.height}-${stamp}.mp4`
  const finalFile = join(outDir, fileName)
  // 注意：ffmpeg 的 ass 滤镜里带盘符路径要转义冒号，极易踩坑；改成
  // 「cwd 设在 out 目录 + 相对文件名」，彻底绕开转义问题。
  const assFilter = `ass=${ASS_RELATIVE_NAME}`
  // 真画面已经自带烧入字幕，再叠一遍会重影 → 导入画面时不再烧我们的字幕。
  const burnSubtitles = !useRealPicture
  const args = useRealPicture
    ? [
        '-y',
        '-loglevel',
        'error',
        '-i',
        picture.file,
        '-i',
        audioFile,
        '-t',
        String(totalSeconds),
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c:v',
        SPEC.videoCodec,
        '-preset',
        SPEC.preset,
        '-crf',
        String(SPEC.crf),
        '-pix_fmt',
        SPEC.pixFmt,
        '-profile:v',
        SPEC.profile,
        '-level',
        SPEC.level,
        '-bf',
        '0',
        '-colorspace',
        SPEC.colorSpace,
        '-color_primaries',
        SPEC.colorSpace,
        '-color_trc',
        SPEC.colorSpace,
        '-color_range',
        SPEC.colorRange,
        '-r',
        String(SPEC.fps),
        '-c:a',
        SPEC.audioCodec,
        '-b:a',
        SPEC.audioBitrate,
        '-ar',
        String(SPEC.audioSampleRate),
        '-ac',
        '2',
        '-movflags',
        '+faststart',
        finalFile,
      ]
    : [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'lavfi',
        '-i',
        `color=c=${PLACEHOLDER_BG}:s=${SPEC.width}x${SPEC.height}:r=${SPEC.fps}`,
        '-i',
        audioFile,
        '-t',
        String(totalSeconds),
        '-vf',
        assFilter,
        '-c:v',
        SPEC.videoCodec,
        '-preset',
        SPEC.preset,
        '-crf',
        String(SPEC.crf),
        '-pix_fmt',
        SPEC.pixFmt,
        '-profile:v',
        SPEC.profile,
        '-level',
        SPEC.level,
        '-bf',
        '0',
        '-colorspace',
        SPEC.colorSpace,
        '-color_primaries',
        SPEC.colorSpace,
        '-color_trc',
        SPEC.colorSpace,
        '-color_range',
        SPEC.colorRange,
        '-r',
        String(SPEC.fps),
        '-c:a',
        SPEC.audioCodec,
        '-b:a',
        SPEC.audioBitrate,
        '-ar',
        String(SPEC.audioSampleRate),
        '-ac',
        '2',
        '-movflags',
        '+faststart',
        finalFile,
      ]
  options.onProgress?.({ stage: 'render', percent: 20, line: `编码 ${totalFrames} 帧 / ${round1(totalSeconds)}s` })
  const rendered = await runProcess({
    file: ffmpeg,
    args,
    cwd: outDir,
    roots: options.roots,
    timeoutMs: 60 * 60 * 1000,
  })
  if (rendered.code !== 0 || !existsSync(finalFile)) {
    throw new Error(`渲染失败：${tail(rendered.stderr, 400)}`)
  }

  /** 5) 6 帧抽图（成片页与 QC 报告用）。要**均匀跨全片**取样，不能取开头 6 帧。 */
  options.onProgress?.({ stage: 'check', percent: 85, line: '抽帧…' })
  const contactSheet = join(checkDir, `${baseName(finalFile)}-6frames.jpg`)
  const sampleStep = Math.max(1, Math.round(totalFrames / 6))
  await runProcess({
    file: ffmpeg,
    args: [
      '-y',
      '-loglevel',
      'error',
      '-i',
      finalFile,
      '-vf',
      `select='not(mod(n,${sampleStep}))',scale=270:480:force_original_aspect_ratio=decrease,tile=6x1`,
      '-frames:v',
      '1',
      contactSheet,
    ],
    roots: options.roots,
    timeoutMs: 10 * 60 * 1000,
  })

  const meta = {
    createdAt: formatShanghaiShort(),
    file: `out/${fileName}`,
    name: fileName,
    width: SPEC.width,
    height: SPEC.height,
    fps: SPEC.fps,
    frames: totalFrames,
    durationSeconds: round1(totalSeconds),
    mode: useRealPicture ? 'imported-run-video' : 'placeholder-subtitles',
    note: useRealPicture
      ? '画面来自渲染机已导出的 run（video-only.mp4，真画面已自带字幕）；音轨用工作台自己的混音'
      : '占位画面：深色底 + 逐句字幕 + 段落标记；3D 素材到位后替换为 index.html 渲帧',
    picture: useRealPicture
      ? { source: 'imported-run', file: picture.file, subtitlesBurned: false, version: options.pictureVersion ?? null }
      : { source: 'placeholder', subtitlesBurned: burnSubtitles },
    mix: {
      version: mixIdentity(mix) || null,
      timelineVersion: freshTimeline.version,
      lufs: mix.lufs ?? null,
      truePeak: mix.truePeak ?? null,
      tightened: Boolean(mix.tightened),
    },
    contactSheet: `out/check/${fileNameOf(contactSheet)}`,
    subtitles: `out/${ASS_RELATIVE_NAME}`,
  }
  writeJson(join(outDir, 'final.meta.json'), meta)
  // S11/S12 用：成片旁写 <name>.meta.json（timelineVersion），供 S12 tl-version 硬核对
  writeJson(join(outDir, `${fileNameOf(finalFile).replace(/\.mp4$/i, '')}.meta.json`), {
    truth: 'vwb.film-meta@1',
    file: fileNameOf(finalFile),
    timelineVersion: freshTimeline.version,
    voiceVersion: mix.voiceVersion ?? null,
    durationSeconds: round1(totalSeconds),
  })

  const version = await createVersion(project, 'mux', (dir) => writeJson(join(dir, 'final.json'), meta), {
    note: `成片 ${round1(totalSeconds)}s / ${totalFrames} 帧`,
  })
  // render 阶段：占位模式下一次调用同时产出画面与 mux 结果
  project.completeStage('render')
  project.recordHistory({ action: 'run', stage: 'render', version: version.id, note: `成片 ${fileName}` })
  project.completeStage('mux')
  project.recordHistory({ action: 'run', stage: 'mux', version: version.id, note: `mux ${fileName}` })
  project.save()

  options.onProgress?.({ stage: 'done', percent: 100, line: '完成' })
  return { version: version.id, ...meta, path: finalFile, contactSheetPath: contactSheet }
}

/**
 * 读当前成片状态（界面显示）。
 * @param {import('./project.js').Project} project
 */
export function readFinal(project) {
  const meta = readJson(join(project.dir, 'out', 'final.meta.json'), null)
  if (!meta) return { exists: false }
  const filePath = join(project.dir, meta.file)
  const slug = project.slug
  return {
    exists: existsSync(filePath),
    ...meta,
    url: `/video-workbench/media?project=${encodeURIComponent(slug)}&rel=${encodeURIComponent(meta.file)}`,
    contactSheetUrl: meta.contactSheet
      ? `/video-workbench/media?project=${encodeURIComponent(slug)}&rel=${encodeURIComponent(meta.contactSheet)}`
      : null,
    sizeBytes: fileSize(filePath),
  }
}

// ── 内部 ──────────────────────────────────────────────────────────────────

/** ASS 时间：H:MM:SS.cc */
export function assTime(seconds) {
  const total = Math.max(0, Number(seconds) || 0)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = Math.floor(total % 60)
  const centis = Math.round((total - Math.floor(total)) * 100)
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(Math.min(99, centis)).padStart(2, '0')}`
}

function escapeAss(text) {
  return String(text ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\N').replace(/\{/g, '\\{').replace(/\}/g, '\\}')
}

function escapeFilterPath(path) {
  // ffmpeg 滤镜里的路径：反斜杠转义、盘符冒号要转义
  return String(path).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'")
}

function lastEnd(scenes) {
  return scenes.length ? scenes[scenes.length - 1].end : 3
}

function baseName(file) {
  return (file.split(/[\\/]/).pop() ?? 'file').replace(/\.[^.]+$/, '')
}

/** 带扩展名的文件名（写进 meta 的路径要用它）。 */
function fileNameOf(file) {
  return file.split(/[\\/]/).pop() ?? 'file'
}

function fileSize(file) {
  try {
    return statSync(file).size
  } catch {
    return 0
  }
}

function round1(value) {
  return Math.round(value * 10) / 10
}

function tail(text, length) {
  const value = String(text ?? '')
  return value.length <= length ? value : value.slice(value.length - length)
}
