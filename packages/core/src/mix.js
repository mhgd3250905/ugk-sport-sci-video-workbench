/**
 * 混音（W5）：tighten → 重建时间线 → 拼混音 → 两遍响度归一。
 *
 * 产物按 HANDBOOK 的文件布局落在项目 `out/` 下：
 *   out/mix-zh.wav           48 kHz 单声道、−14 LUFS / 真峰 ≤ −1.5 dBTP
 *   out/mix-zh.meta.json     这一版混音的来源（配音版本 / 时间线版本 / 响度实测）
 * 同时把 stage `mux` 的版本目录写一份 manifest，便于版本历史追踪。
 */
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import {
  LOUDNESS_TARGET,
  MIX_CHANNELS,
  MIX_SAMPLE_RATE,
  assembleMix,
  measureLoudness,
  normalizeLoudness,
  readWav,
  tightenWav,
  toMixFormat,
  writeWav,
} from './audio.js'
import { buildTimeline, readTimeline, saveTimeline } from './timeline.js'
import { readVoice } from './voice.js'
import { createVersion, currentVersionDir } from './versions.js'
import { formatShanghaiShort } from './time.js'

/**
 * 重新配一版"压缩停顿后"的配音（不跑 TTS，只做音频处理）。
 *
 * 每句用 ffmpeg `silenceremove` 把句内 >0.26 s 的停顿压到 0.26 s，再量新的时长。
 * 这一步会让时间线变短，所以后面必须跟着重建时间线。
 *
 * @param {import('./project.js').Project} project
 * @param {{ffmpeg?: string, roots?: any, targetPauseSec?: number, cacheDir?: string}} [options]
 */
export async function tightenVoice(project, options = {}) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const voice = readVoice(project)
  if (voice.lines.length === 0) throw new Error('还没有配音，先跑「配音」。')

  /** 每句的 48k 源文件 + tighten 结果，先算在内存里，全部成功再落版本。 */
  /** @type {Map<string, {file: string, durationSeconds: number, tightened: boolean, originalSeconds: number}>} */
  const results = new Map()
  const scratch = options.cacheDir ?? join(project.dir, 'out', '.tighten')
  mkdirSync(scratch, { recursive: true })

  let savedSeconds = 0
  for (const line of voice.lines) {
    if (line.status === 'empty') {
      // 空骨架行（正文未填）：不配音、不进时间线，混音时也不当缺口
      results.set(line.key, { file: '', durationSeconds: 0, tightened: false, originalSeconds: 0 })
      continue
    }
    if (line.silent) {
      results.set(line.key, {
        file: '',
        durationSeconds: line.silent,
        tightened: false,
        originalSeconds: line.silent,
      })
      continue
    }
    const source = join(voice.dir ?? project.dir, line.file ?? '')
    if (!line.fileExists || !existsSync(source)) throw new Error(`第 ${line.index} 句音频缺失：${line.key}`)
    const normalized = await toMixFormat(source, { ffmpeg, roots: options.roots, cacheDir: scratch })
    const original = readWav(normalized)
    const originalSeconds = original.data.length / (original.sampleRate * original.channels * 2)
    const tightened = await tightenWav(normalized, {
      ffmpeg,
      roots: options.roots,
      targetPauseSec: options.targetPauseSec,
      outFile: join(scratch, `${String(line.index).padStart(2, '0')}-${line.key}.tight.wav`),
    })
    const wav = readWav(tightened.file)
    const durationSeconds = wav.data.length / (wav.sampleRate * wav.channels * 2)
    savedSeconds += Math.max(0, originalSeconds - durationSeconds)
    results.set(line.key, { file: tightened.file, durationSeconds, tightened: tightened.tightened, originalSeconds })
  }

  const created = await createVersion(
    project,
    'voice',
    (dir) => {
      const voiceDir = join(dir, 'voice', 'zh')
      mkdirSync(voiceDir, { recursive: true })
      const lines = voice.lines.map((line) => {
        const result = results.get(line.key)
        const fileName = `${String(line.index).padStart(2, '0')}-${line.key}.wav`
        if (line.silent || !result?.file) {
          return { ...line, file: null, fileExists: false, durationSeconds: result?.durationSeconds ?? line.silent }
        }
        const target = join(voiceDir, fileName)
        writeWav(target, readWav(result.file))
        return {
          ...line,
          file: join('voice', 'zh', fileName),
          fileExists: true,
          durationSeconds: round3(result.durationSeconds),
          tightened: result.tightened,
          status: 'ready',
        }
      })
      writeJson(join(dir, 'voice.json'), {
        schema: 1,
        lang: 'zh',
        voice: voice.voice,
        rate: voice.rate,
        pitch: voice.pitch,
        tightenedAt: formatShanghaiShort(),
        tightenTargetPauseSec: options.targetPauseSec ?? 0.26,
        createdAt: formatShanghaiShort(),
        lines,
        totalSeconds: round3(lines.reduce((sum, line) => sum + (line.durationSeconds ?? 0), 0)),
      })
    },
    { note: `tighten 停顿（省 ${round3(savedSeconds)}s）` },
  )

  project.completeStage('voice')
  project.recordHistory({
    action: 'run',
    stage: 'voice',
    version: created.id,
    note: `tighten 后省 ${round3(savedSeconds)}s`,
  })
  project.save()

  const fresh = readVoice(project)
  return { version: created.id, totalSeconds: fresh.totalSeconds, savedSeconds: round3(savedSeconds), lines: fresh.lines }
}

/**
 * 混音：tighten（可选）→ 重建时间线 → 拼音频 → 响度归一。
 *
 * @param {import('./project.js').Project} project
 * @param {{ffmpeg?: string, roots?: any, tighten?: boolean, lufs?: number, sampleRate?: number}} [options]
 */
export async function buildMix(project, options = {}) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  // timeline.py 排的时间线：收紧停顿已在建时间线前做过（见 Host buildTimelineDoc），混音不再改配音，否则时间线立刻过期
  const tighten = options.tighten !== false && readTimeline(project).builder !== 'timeline.py'
  const outDir = join(project.dir, 'out')
  mkdirSync(outDir, { recursive: true })

  /** 1) tighten（默认开；已经 tighten 过就别重复做——对比 manifest 里的标记）。 */
  let tightenInfo = null
  const currentVoice = readVoice(project)
  const alreadyTightened = isTightened(project)
  if (tighten && !alreadyTightened) {
    tightenInfo = await tightenVoice(project, { ffmpeg, roots: options.roots, cacheDir: join(outDir, '.tighten') })
  }

  /** 2) 时间线必须跟着配音走：重建并存成新版本（配音变了时长就变了）。 */
  const timelineBefore = readTimeline(project)
  // 开哥 23:12/23:29：时间线页用 timeline.py 排的（含首尾留白/节拍），以前混音这里又用老口径 buildTimeline 覆盖一遍，
  // 画面按前者渲、质检按后者比，必然「画面 57.03s / 时间线 58.34s」。
  // 现在：时间线记了配音版本且与当前配音一致 → 原样沿用（尊重时间线页与拖动结果）；
  // 时间线由 timeline.py 排但配音已换 → 直接报错让人先重建时间线（不偷偷换口径）；只有老项目才回退老口径重建。
  const voiceNow = String(readVoice(project).version ?? '')
  let rebuilt = { version: timelineBefore.version }
  if (timelineBefore.version && timelineBefore.voiceVersion && String(timelineBefore.voiceVersion) === voiceNow) {
    // 沿用
  } else if (timelineBefore.version && timelineBefore.builder === 'timeline.py') {
    throw new Error(`时间线是按旧配音（${timelineBefore.voiceVersion || '未知'}）排的，当前配音 ${voiceNow}：先到「时间线」页按配音重建，再混音/合成。`)
  } else {
    rebuilt = await saveTimeline(project, buildTimeline(project).scenes, { note: '混音前按配音重建', voiceVersion: voiceNow, builder: 'core' })
  }
  const timeline = readTimeline(project)

  /** 3) 把每句贴到时间线位置，拼成一条干声。 */
  const voice = readVoice(project)
  const scratch = join(outDir, '.mix')
  mkdirSync(scratch, { recursive: true })
  /** @type {Map<string, string>} */
  const voiceFiles = new Map()
  for (const line of voice.lines) {
    if (line.silent || !line.file) continue
    const source = join(voice.dir ?? project.dir, line.file)
    if (!existsSync(source)) continue
    voiceFiles.set(line.key, await toMixFormat(source, { ffmpeg, roots: options.roots, cacheDir: scratch }))
  }

  const dryFile = join(outDir, 'mix-zh.dry.wav')
  const assembled = assembleMix(
    { scenes: timeline.scenes, voiceFiles, totalSeconds: timeline.totalSeconds, sampleRate: options.sampleRate ?? MIX_SAMPLE_RATE },
    dryFile,
  )

  /** 4) 响度归一。 */
  const target = join(outDir, 'mix-zh.wav')
  const normalized = await normalizeLoudness(dryFile, {
    ffmpeg,
    roots: options.roots,
    lufs: options.lufs ?? LOUDNESS_TARGET.lufs,
    truePeak: LOUDNESS_TARGET.mixTruePeak,
    outFile: target,
  })
  if (!normalized.normalized) throw new Error(`响度归一失败：${normalized.error ?? '未知原因'}`)
  const measured = await measureLoudness(target, { ffmpeg, roots: options.roots })

  const meta = {
    createdAt: formatShanghaiShort(),
    file: 'out/mix-zh.wav',
    durationSeconds: assembled.durationSeconds,
    sampleRate: assembled.sampleRate,
    channels: MIX_CHANNELS,
    voiceVersion: voice.version,
    timelineVersion: timeline.version,
    tightened: Boolean(tightenInfo) || alreadyTightened,
    tightenSavedSeconds: tightenInfo?.savedSeconds ?? 0,
    lufs: measured.integratedLufs,
    truePeak: measured.truePeakDbfs,
    target: { lufs: LOUDNESS_TARGET.lufs, truePeak: LOUDNESS_TARGET.mixTruePeak },
    placed: assembled.placed.length,
  }
  writeJson(join(outDir, 'mix-zh.meta.json'), meta)
  rmSync(dryFile, { force: true })

  const version = await createVersion(
    project,
    'mux',
    (dir) => writeJson(join(dir, 'mix.json'), meta),
    { note: `混音 ${round3(assembled.durationSeconds)}s` },
  )
  // 混音版本号写回 meta：渲染器把它记进 final.meta.mix.version，合成计划才能判断「混音未变 → 渲染复用」
  writeJson(join(outDir, 'mix-zh.meta.json'), { ...meta, version: version.id })
  project.recordHistory({ action: 'run', stage: 'mux', version: version.id, note: `混音 ${round3(assembled.durationSeconds)}s` })
  project.save()

  return {
    ...meta,
    version: version.id,
    timelineRebuiltFrom: timelineBefore.version,
    timelineRebuiltTo: rebuilt.version,
    file: target,
  }
}

/** 当前配音是否已经 tighten 过。 */
export function isTightened(project) {
  const dir = currentVersionDir(project, 'voice')
  if (!dir) return false
  const manifest = readJson(join(dir, 'voice.json'), null)
  return Boolean(manifest?.tightenedAt)
}

/**
 * 读当前混音状态（给界面显示）。
 * @param {import('./project.js').Project} project
 */
export function readMix(project) {
  const metaFile = join(project.dir, 'out', 'mix-zh.meta.json')
  const meta = readJson(metaFile, null)
  const timeline = readTimeline(project)
  if (!meta) {
    return { exists: false, timelineVersion: timeline.version, timelineSeconds: timeline.totalSeconds }
  }
  return {
    exists: true,
    ...meta,
    url: '/video-workbench/media?project=' + encodeURIComponent(project.slug) + '&rel=' + encodeURIComponent('out/mix-zh.wav'),
    stale: meta.timelineVersion !== timeline.version || meta.durationSeconds !== timeline.totalSeconds,
  }
}

/**
 * 混音身份：有版本号用版本号；旧 meta 没写版本号时用 timelineVersion@createdAt 兜底（同一份混音文件身份稳定）。
 * 渲染器写 final.meta.mix.version 与合成计划比较都用它，两边口径一致。
 * @param {any} mix
 */
export function mixIdentity(mix) {
  if (!mix || mix.exists === false) return ''
  if (mix.version) return String(mix.version)
  if (mix.createdAt || mix.timelineVersion) return `${mix.timelineVersion ?? ''}@${mix.createdAt ?? ''}`
  return ''
}

function round3(value) {
  return Math.round(value * 1000) / 1000
}
