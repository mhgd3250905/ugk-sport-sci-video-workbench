/**
 * 英文版（阶段 13）。口径（Hark 2026-12-08 定）：
 *
 *  - **不设开哥确认点**，但过**自动闸门**才能配音：
 *    1) 每句的 `|` 与 `^` 数量必须与中文一致（画面节拍和字幕切分不能错位）；
 *    2) 不允许中文残留；
 *    3) 每句「画面字」宽度 ≤ 940 px（按 64 px 字号估）。
 *  - 音色 `en-US-AndrewNeural +4% / +0Hz`，**每句默认 +8%**（可被句子自带 rate 覆盖）。
 *  - 画面字走 `en-swaps.json`：**每次从中文 src 新拷一份再套**，不直接改中文工程。
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { normalizeLines, readCopy, saveCopy } from './copy.js'
import { readVoice, synthesizeVoice } from './voice.js'
import { buildTimeline, readTimeline, saveTimeline } from './timeline.js'
import { assembleMix, measureLoudness, normalizeLoudness, toMixFormat } from './audio.js'
import { buildTimelineAsset } from './compose.js'
import { encodeFramesToVideo, prepareTemplateWorkspace, renderTemplateFrames } from './template.js'
import { createVersion } from './versions.js'
import { formatShanghaiFull, formatShanghaiShort } from './time.js'

/** 英文版默认参数。 */
export const EN_PRESET = Object.freeze({
  voice: 'en-US-AndrewNeural',
  rate: '+4%',
  pitch: '+0Hz',
  perLineRate: '+8%',
})

/** 画面字可用宽度（px，模板 1080 宽、左右各留白后的可用区）。 */
export const EN_TITLE_MAX_WIDTH = 940

const CJK = /[\u3000-\u9fff\uff00-\uffef]/

/**
 * 估「画面字」宽度：CJK 记 1 个字宽，ASCII 记 0.55，空格 0.3；字宽按 64 px 计。
 * @param {string} text
 * @param {number} [fontPx]
 */
export function estimateWidth(text, fontPx = 64) {
  let width = 0
  for (const char of String(text ?? '')) {
    if (CJK.test(char)) width += fontPx
    else if (char === ' ') width += fontPx * 0.3
    else width += fontPx * 0.55
  }
  return Math.round(width * 10) / 10
}

/** 统计一段文本里 `|` 与 `^` 的数量。 */
export function countMarks(text) {
  const source = String(text ?? '')
  return {
    bars: (source.match(/\|/g) ?? []).length,
    carets: (source.match(/\^/g) ?? []).length,
  }
}

/**
 * 英文稿自动闸门（纯函数）。
 *
 * @param {{key: string, text: string}[]} zhLines
 * @param {{key: string, text: string}[]} enLines
 */
export function checkEnLines(zhLines, enLines) {
  /** @type {{key: string, reason: string, detail: string}[]} */
  const problems = []
  const enByKey = new Map(enLines.map((line) => [line.key, line]))
  const zhKeys = new Set(zhLines.map((line) => line.key))

  for (const zh of zhLines) {
    const en = enByKey.get(zh.key)
    if (!en) {
      problems.push({ key: zh.key, reason: 'missing', detail: '英文稿缺这一句' })
      continue
    }
    const zhMarks = countMarks(zh.text)
    const enMarks = countMarks(en.text)
    if (zhMarks.bars !== enMarks.bars) {
      problems.push({
        key: zh.key,
        reason: 'bar-mismatch',
        detail: `「|」数量不一致：中文 ${zhMarks.bars} / 英文 ${enMarks.bars}`,
      })
    }
    if (zhMarks.carets !== enMarks.carets) {
      problems.push({
        key: zh.key,
        reason: 'caret-mismatch',
        detail: `「^」数量不一致：中文 ${zhMarks.carets} / 英文 ${enMarks.carets}`,
      })
    }
    if (CJK.test(en.text)) {
      problems.push({ key: zh.key, reason: 'cjk-residue', detail: `英文稿里还有中文：${en.text.slice(0, 24)}` })
    }
    // 画面字宽度：按去掉节拍/分隔标记后的纯文本估
    const visible = String(en.text).replace(/[|^]/g, '')
    const width = estimateWidth(visible)
    if (width > EN_TITLE_MAX_WIDTH) {
      problems.push({
        key: zh.key,
        reason: 'too-wide',
        detail: `画面字宽 ${width}px > ${EN_TITLE_MAX_WIDTH}px（「${visible.slice(0, 32)}」）`,
      })
    }
  }
  for (const en of enLines) {
    if (!zhKeys.has(en.key)) problems.push({ key: en.key, reason: 'unknown-key', detail: '中文稿里没有这个 key' })
  }
  return { ok: problems.length === 0, problems, zhCount: zhLines.length, enCount: enLines.length }
}

/**
 * 保存英文稿（过闸门才存）。每句没写 rate 的补默认 +8%。
 *
 * @param {import('./project.js').Project} project
 * @param {{key: string, text: string, rate?: string, pitch?: string}[]} enLines
 */
export async function saveEnCopy(project, enLines) {
  const zh = readCopy(project, { lang: 'zh' })
  const zhLines = zh?.lines ?? []
  if (zhLines.length === 0) throw new Error('还没有中文文案：先完成中文稿，再导英文稿')
  const check = checkEnLines(zhLines, enLines)
  if (!check.ok) {
    const detail = check.problems.slice(0, 8).map((item) => `· ${item.key}：${item.detail}`).join('\n')
    throw new Error(`英文稿没过自动闸门（${check.problems.length} 个问题）：\n${detail}`)
  }
  const normalized = normalizeLines(
    enLines.map((line) => ({
      key: line.key,
      text: line.text,
      silent: null,
      rate: line.rate ?? EN_PRESET.perLineRate,
      pitch: line.pitch ?? EN_PRESET.pitch,
    })),
  )
  const result = await saveCopy(project, normalized, { lang: 'en', note: '英文稿（自动闸门通过）' })
  project.recordHistory({ action: 'run', stage: 'en', version: result?.version ?? null, note: '英文稿通过自动闸门' })
  project.save()
  return { version: result?.version ?? null, check }
}

/**
 * 给英文渲染准备工程：**从中文 src 新拷一份**，再套 en-swaps.json，写 tl-en.json。
 *
 * @param {import('./project.js').Project} project
 * @param {{src: string, swaps?: Record<string, string>}} options
 */
export async function prepareEnWorkspace(project, options) {
  const workspace = prepareTemplateWorkspace(project, { src: options.src })
  const swaps = options.swaps ?? readJson(join(options.src, 'en-swaps.json'), null) ?? {}
  const swapCount = applySwaps(workspace, swaps)

  // 英文时间线 → tl-en.json（文案用英文稿；节拍沿用同一套 |/^ 规则）
  const enCopy = readCopy(project, { lang: 'en' })
  const copyLines = new Map((enCopy?.lines ?? []).map((line) => [line.key, String(line.text ?? '')]))
  const timeline = readTimeline(project, { lang: 'en' })
  if (!timeline.version) throw new Error('还没有英文时间线：先跑 `vwb en-build` 或 `vwb timeline --lang en`')
  const voice = readVoice(project, { lang: 'en' })
  /** @type {Map<string, any>} */
  const wordMap = new Map()
  for (const line of voice.lines ?? []) {
    if (!line.words) continue
    const file = join(project.dir, 'stages', 'voice', voice.version, line.words)
    if (!existsSync(file)) continue
    const doc = readJson(file, null)
    if (doc?.words?.length) wordMap.set(line.key, doc)
  }
  const shape = readJson(join(workspace, 'assets', 'tl-en.json'), null)?.beats ?? {}
  const asset = buildTimelineAsset(timeline, copyLines, shape, wordMap)
  writeJson(join(workspace, 'assets', 'tl-en.json'), asset)

  writeJson(join(workspace, 'en-guide.json'), {
    createdAt: formatShanghaiFull(),
    swaps: swapCount,
    scenes: Object.keys(asset.scenes).length,
    subs: asset.subs.length,
    note: '英文工程：从中文 src 新拷 + 套 en-swaps + 写 tl-en.json',
  })
  return { workspace, swaps: swapCount, assetVersion: null }
}

/**
 * 把 en-swaps 套到工作区的文本文件上（index.html / episode.json 里的中文串替换成英文）。
 * 返回真正替换到的条数。
 *
 * @param {string} workspace
 * @param {Record<string, string>} swaps
 */
export function applySwaps(workspace, swaps) {
  const entries = Object.entries(swaps ?? {}).filter(([from, to]) => from && typeof to === 'string' && to !== '')
  if (entries.length === 0) return 0
  let count = 0
  for (const file of ['index.html', 'episode.json']) {
    const path = join(workspace, file)
    if (!existsSync(path)) continue
    let text = readJsonText(path)
    for (const [from, to] of entries) {
      if (!text.includes(from)) continue
      const before = text
      text = text.split(from).join(to)
      if (text !== before) count += 1
    }
    writeFileSync(path, text, 'utf8')
  }
  return count
}

/**
 * 英文版端到端：配音 → 时间线 → 混音 → 工程准备 → 逐帧渲染 → 编码。
 *
 * @param {import('./project.js').Project} project
 * @param {object} options
 * @param {string} options.src 中文 TEMPLATE src（每次从这里新拷）
 * @param {boolean} [options.which]
 * @param {(line: string) => void} [options.onLog]
 * @param {any} [options.roots]
 */
export async function buildEn(project, options) {
  const log = options.onLog ?? (() => {})
  const lang = 'en'

  if (readCopy(project, { lang }).lines.length === 0) {
    throw new Error('还没有英文稿：先 `vwb en-apply <项目> --file <en-lines.json>`（会自动闸门）')
  }

  log('配音（英文）…')
  await synthesizeVoice(project, { lang, roots: options.roots, onProgress: () => {} })

  log('时间线（英文）…')
  const built = buildTimeline(project, { lang })
  await saveTimeline(project, built.scenes, { lang, note: '英文版时间线' })

  log('混音（英文）…')
  const mixInfo = await buildEnMix(project, { roots: options.roots })

  log('工程准备（从中文 src 新拷 + en-swaps + tl-en.json）…')
  const prepared = await prepareEnWorkspace(project, { src: options.src })

  log('逐帧渲染（英文）…')
  const frames = await renderTemplateFrames({
    workspace: prepared.workspace,
    lang,
    which: options.which ?? 'all',
    onLog: () => {},
    roots: options.roots,
  })

  const stamp = formatShanghaiShort().replace(/[: ]/g, '-')
  const fileName = `breaking-sci-${project.slug}-en-1080x1920-${stamp}.mp4`
  const outFile = join(project.dir, 'out', fileName)
  log(`编码 ${frames.frames} 帧（英文）…`)
  const encoded = await encodeFramesToVideo({
    framesDir: frames.framesDir,
    audioFile: mixInfo.file,
    outFile,
    fps: frames.fps,
    durationSeconds: mixInfo.durationSeconds,
    roots: options.roots,
  })

  const meta = {
    createdAt: formatShanghaiFull(),
    file: `out/${fileName}`,
    name: fileName,
    lang,
    width: 1080,
    height: 1920,
    fps: frames.fps,
    frames: frames.frames,
    durationSeconds: mixInfo.durationSeconds,
    mode: 'template-frames-en',
    note: '英文版：中文 src 新拷 + en-swaps + 英文稿/配音/时间线/混音，逐帧重渲',
    audio: { file: 'out/mix-en.wav', lufs: mixInfo.lufs, truePeak: mixInfo.truePeak },
    swaps: prepared.swaps,
    sizeBytes: encoded.bytes,
  }
  writeJson(join(project.dir, 'out', 'final-en.meta.json'), meta)
  const version = await createVersion(project, 'en', (dir) => writeJson(join(dir, 'final-en.json'), meta), {
    note: `英文成片 ${fileName}`,
  })
  project.completeStage('en')
  project.recordHistory({ action: 'run', stage: 'en', version: version.id, note: `英文成片 ${fileName}` })
  project.save()
  return { version: version.id, ...meta, path: outFile, framesDir: frames.framesDir }
}

/** 英文混音：把英文配音按英文时间线拼起来并做响度归一。 */
export async function buildEnMix(project, options = {}) {
  const lang = 'en'
  const timeline = readTimeline(project, { lang })
  if (!timeline.version) throw new Error('还没有英文时间线')
  const voice = readVoice(project, { lang })
  const outDir = join(project.dir, 'out')
  mkdirSync(outDir, { recursive: true })
  const scratch = join(outDir, '.mix-en')
  mkdirSync(scratch, { recursive: true })
  /** @type {Map<string, string>} */
  const voiceFiles = new Map()
  for (const line of voice.lines) {
    if (line.silent || !line.file) continue
    const source = join(project.dir, 'stages', 'voice', voice.version, line.file)
    if (!existsSync(source)) continue
    voiceFiles.set(line.key, await toMixFormat(source, { roots: options.roots, cacheDir: scratch }))
  }
  const dry = join(outDir, 'mix-en.dry.wav')
  const assembled = assembleMix({ scenes: timeline.scenes, voiceFiles, totalSeconds: timeline.totalSeconds }, dry)
  const target = join(outDir, 'mix-en.wav')
  const normalized = await normalizeLoudness(dry, { roots: options.roots, outFile: target })
  if (!normalized.normalized) throw new Error(`英文混音响度归一失败：${normalized.error ?? '未知原因'}`)
  const measured = await measureLoudness(target, { roots: options.roots })
  rmSync(dry, { force: true })
  return {
    file: target,
    durationSeconds: assembled.durationSeconds,
    lufs: measured.integratedLufs,
    truePeak: measured.truePeakDbfs,
  }
}

function readJsonText(path) {
  return readFileSync(path, 'utf8')
}
