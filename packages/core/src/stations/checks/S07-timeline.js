/**
 * W9 工位检查器：S07-timeline（时间线，自动 + 模型判定）。
 *
 * 逐条实现 `stations/S07-timeline/STATION.md` §7.1 的机器检查：
 *  voice-version / duration / frames / tag / lead-tail-floor / beats-count /
 *  beats-order / minafter-ref / minafter-met / minafter-needed / minafter-sec /
 *  abcut / version / backfill / backup。
 *
 * 口径：
 *  - 真实产物在项目 `assets/tl-zh.json`（卡结构：duration/scenes/voice/subs/beats/
 *    frames/cuts/timelineVersion/voiceVersion）与 `timing.json`；
 *    老结构 `stages/timeline/<v>/tl-zh.json`（scenes 是数组）走 readTimeline 兼容。
 *  - `timelineVersion` 按 README §5 重算：sha256(排序紧凑 JSON 的
 *    duration/scenes/voice/subs/beats) 前 16 位。工具是 Python，浮点会写成 `0.0`
 *    而不是 `0`，所以按 Python 浮点口径重算；同时接受 JS 紧凑口径（自家工具产出）。
 *  - 上游缺失（S03 storyboard / S06 配音）→ 一条 `upstream` fail，不崩。
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { readJson } from '../../atomic.js'
import { readTimeline } from '../../timeline.js'
import { readVoice } from '../../voice.js'
import { applyLevels, beatCount, fail, pass, readOut, summarize, upstreamJson, warn } from './_shared.js'

export const stationId = 'S07-timeline'

const HASH_FIELDS = ['duration', 'scenes', 'voice', 'subs', 'beats']
const TYPE_BEAT_RE = /演完|真实速度|回正|下\s*[→>-]?\s*停\s*[→>-]?\s*回|实速[^。]{0,8}一轮|播一轮/

function readFirstJson(files) {
  for (const file of files) {
    if (!file) continue
    const doc = readJson(file, null)
    if (doc && typeof doc === 'object') return doc
  }
  return null
}

function round3(value) {
  return Math.round(Number(value) * 1000) / 1000
}

function walkFiles(root, options = {}) {
  const maxDepth = options.maxDepth ?? 4
  const skip = new Set(options.skip ?? ['node_modules', '.git', 'out', 'media', 'stages', 'stations-run'])
  const files = []
  const walk = (dir, depth) => {
    if (depth > maxDepth) return
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (skip.has(entry.name) || entry.name.startsWith('.')) continue
        walk(full, depth + 1)
      } else {
        files.push(full)
      }
    }
  }
  if (existsSync(root)) walk(root, 0)
  return files
}

/** Python json.dumps 的浮点写法：整数也补 `.0`（0.0 / 78.6）。 */
function pythonNumber(value) {
  if (Object.is(value, -0)) return '-0.0'
  if (Number.isInteger(value)) return `${value}.0`
  return String(value)
}

/** 排序键、紧凑 JSON；保留数字（Python 口径）。 */
function compactSorted(value, numberWriter) {
  if (value === null) return 'null'
  if (typeof value === 'number') return numberWriter(value)
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (Array.isArray(value)) return `[${value.map((item) => compactSorted(item, numberWriter)).join(',')}]`
  const keys = Object.keys(value).sort()
  return `{${keys.map((key) => `${JSON.stringify(key)}:${compactSorted(value[key], numberWriter)}`).join(',')}}`
}

function sha16(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16)
}

/** 重算 timelineVersion（两种口径）。 */
function timelineVersions(tl) {
  const picked = {}
  for (const field of HASH_FIELDS) picked[field] = tl[field]
  return {
    python: sha16(compactSorted(picked, pythonNumber)),
    javascript: sha16(compactSorted(picked, (value) => (Object.is(value, -0) ? '0' : JSON.stringify(value)))),
  }
}

function normalizeScenes(raw) {
  if (Array.isArray(raw)) {
    const map = {}
    for (const scene of raw) {
      if (!scene || typeof scene !== 'object') continue
      const key = String(scene.key ?? '')
      if (!key) continue
      map[key] = [Number(scene.start), Number(scene.end)]
    }
    return map
  }
  if (raw && typeof raw === 'object') {
    const map = {}
    for (const [key, value] of Object.entries(raw)) {
      if (!Array.isArray(value) || value.length < 2) continue
      map[key] = [Number(value[0]), Number(value[1])]
    }
    return map
  }
  return {}
}

function beatIndex(value) {
  const match = String(value ?? '').match(/^b?(\d+)$/i)
  return match ? Number(match[1]) : null
}

/** MINAFTER 值：["b3", 2.25] 或 {beat:"b3", sec:2.25}。 */
function minafterOf(value) {
  if (Array.isArray(value) && value.length >= 2) return { beat: value[0], sec: Number(value[1]) }
  if (value && typeof value === 'object') {
    return { beat: value.beat ?? value.at ?? value[0], sec: Number(value.sec ?? value.seconds ?? value[1]) }
  }
  return null
}

function linesByKey(linesDoc, script) {
  const map = new Map()
  const lines = Array.isArray(linesDoc?.lines)
    ? linesDoc.lines
    : Array.isArray(linesDoc)
      ? linesDoc
      : Array.isArray(script?.lines)
        ? script.lines
        : []
  for (const line of lines) {
    if (line?.key) map.set(String(line.key), String(line.text ?? ''))
  }
  return map
}

function clipsOf(mediaDoc) {
  if (!mediaDoc) return []
  if (Array.isArray(mediaDoc.clips)) return mediaDoc.clips
  if (mediaDoc.items && typeof mediaDoc.items === 'object') {
    return Object.entries(mediaDoc.items).map(([id, item]) => ({ id, ...item }))
  }
  if (mediaDoc.actions && typeof mediaDoc.actions === 'object') {
    return Object.entries(mediaDoc.actions).map(([id, item]) => ({ id, ...item }))
  }
  return []
}

/** 该 key 的素材 sections（media/index.json 优先，S04 assets.json 兜底）。 */
function sectionsForKey(key, storyboard, clips, assetsDoc) {
  const row = (Array.isArray(storyboard?.keys) ? storyboard.keys : []).find((item) => item?.key === key)
  const assets = (row?.assets ?? []).filter((asset) => asset && (asset.id || asset.new))
  const ordered = [...assets].sort((a, b) => (String(a.role) === 'B' ? -1 : 0) - (String(b.role) === 'B' ? -1 : 0))
  for (const asset of ordered) {
    const id = String(asset?.id ?? '')
    if (!id) continue
    const clip = clips.find((item) => String(item?.id ?? '') === id)
    if (clip && Array.isArray(clip.sections) && clip.sections.length) return clip.sections
  }
  const entries = Array.isArray(assetsDoc?.assets) ? assetsDoc.assets : []
  for (const entry of entries) {
    if (!Array.isArray(entry?.keys) || !entry.keys.includes(key)) continue
    if (Array.isArray(entry?.new?.sections) && entry.new.sections.length) return entry.new.sections
  }
  return null
}

/** 从「回」段（或最后一个非尾静段）到素材末帧的秒数。 */
function tailSecondsOf(sections) {
  if (!Array.isArray(sections) || sections.length === 0) return null
  const isQuiet = (phase) => /尾静|^尾$/.test(String(phase ?? ''))
  const returning = sections.find((item) => /回|抬回|回正|复位|回中立/.test(String(item?.phase ?? '')))
  const target = returning ?? [...sections].reverse().find((item) => !isQuiet(item?.phase))
  if (!target) return null
  const start = Number(target.startFrame)
  const end = Number(target.endFrame)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null
  return (end - start + 1) / 30
}

export async function runChecks(ctx) {
  const results = []
  const upstreamProblems = []
  const srcRoot = join(ctx.project.dir, 'src')

  // ── 读时间线（卡结构 assets/tl-zh.json → core stages 兜底）─────────────
  const tlFiles = [
    join(ctx.versionDir, 'assets', 'tl-zh.json'),
    join(ctx.project.dir, 'assets', 'tl-zh.json'),
    join(srcRoot, 'assets', 'tl-zh.json'),
  ]
  const tlFile = tlFiles.find((file) => existsSync(file)) ?? null
  let tlDoc = tlFile ? readJson(tlFile, null) : null
  let layout = 'card'
  if (!tlDoc || (!Array.isArray(tlDoc.scenes) && !(tlDoc.scenes && typeof tlDoc.scenes === 'object'))) {
    try {
      const legacy = readTimeline(ctx.project)
      if (legacy.scenes.length > 0) {
        tlDoc = {
          duration: legacy.totalSeconds,
          scenes: Object.fromEntries(legacy.scenes.map((scene) => [scene.key, [scene.start, scene.end]])),
          voice: [],
          subs: [],
          beats: {},
          _legacy: true,
        }
        layout = 'legacy'
      }
    } catch {
      /* 没有时间线 */
    }
  } else if (Array.isArray(tlDoc.scenes)) {
    layout = 'legacy'
  }
  if (!tlDoc || typeof tlDoc.scenes !== 'object') {
    return summarize([
      fail(
        'duration',
        '还没有时间线（assets/tl-zh.json 与 stages/timeline 都没有可读的 tl-zh.json）',
        '按配音重建时间线（vwb timeline --build / python timeline.py zh）',
      ),
    ])
  }
  const sceneMap = normalizeScenes(tlDoc.scenes)
  const sceneKeys = Object.keys(sceneMap)
  const beats = tlDoc.beats && typeof tlDoc.beats === 'object' ? tlDoc.beats : {}
  const cuts = tlDoc.cuts && typeof tlDoc.cuts === 'object' ? tlDoc.cuts : {}
  const duration = Number(tlDoc.duration ?? tlDoc.totalSeconds ?? sceneMap[sceneKeys[sceneKeys.length - 1]]?.[1])
  const cardLayout = layout === 'card'

  const storyboard = readFirstJson([
    join(ctx.project.dir, 'storyboard.json'),
    join(srcRoot, 'storyboard.json'),
    join(ctx.versionDir, 'storyboard.json'),
  ]) ?? upstreamJson(ctx, 'S03-storyboard', 'storyboard.json')
  const sbRows = Array.isArray(storyboard?.keys) ? storyboard.keys.filter((row) => row && typeof row === 'object') : []
  if (sbRows.length === 0) {
    upstreamProblems.push('S03 的 storyboard.json（state 里没有通过的 S03-storyboard 版本，或文件坏了）')
  }
  const linesDoc = readFirstJson([join(srcRoot, 'lines', 'zh.json'), join(ctx.project.dir, 'lines', 'zh.json')])
  const script = upstreamJson(ctx, 'S02-script', 'script.json')
  const textByKey = linesByKey(linesDoc, script)
  const timing = readFirstJson([
    join(ctx.versionDir, 'timing.json'),
    join(ctx.project.dir, 'timing.json'),
    join(srcRoot, 'timing.json'),
  ])
  const voiceReport = readFirstJson([
    join(ctx.versionDir, 'voice-report.json'),
    join(srcRoot, 'voice-report.json'),
    join(ctx.project.dir, 'voice-report.json'),
  ])
  let coreVoice = { version: null, lines: [] }
  try {
    coreVoice = readVoice(ctx.project)
  } catch {
    /* 没有 core voice 阶段 */
  }
  if (!voiceReport && !coreVoice.version && !(Array.isArray(tlDoc.voice) && tlDoc.voice.length)) {
    upstreamProblems.push('S06 配音产物（voice-report.json / voice/zh，或 tl-zh.json.voice）')
  }
  const mediaDoc = readOut(ctx, 'media/index.json') ?? readOut(ctx, 'assets/pose.json')
  const clips = clipsOf(mediaDoc)
  const assetsDoc = upstreamJson(ctx, 'S04-assets', 'assets.json')

  // ── voice-version ───────────────────────────────────────────────────────
  const reportVersion = String(voiceReport?.version ?? coreVoice.version ?? '')
  if (!tlDoc.voiceVersion) {
    results.push(
      cardLayout
        ? fail('voice-version', 'tl-zh.json 没写 voiceVersion，没法判断时间线是不是用最新配音算的', '用最新 voice-report.version 重算时间线')
        : warn('voice-version', '老结构 tl-zh.json 没有 voiceVersion，跳过配音版本核对'),
    )
  } else if (!reportVersion) {
    results.push(
      warn(
        'voice-version',
        `tl-zh.json 记的是 ${tlDoc.voiceVersion}，但找不到 voice-report.json / stages/voice 的版本，无法核对`,
        '先让 S06 通过（写 voice-report.json）再交时间线',
      ),
    )
  } else {
    const strip = (value) => String(value).replace(/^v/i, '')
    const same = strip(tlDoc.voiceVersion) === strip(reportVersion)
    results.push(
      same
        ? pass('voice-version', `时间线用的配音版本 ${reportVersion}`)
        : fail('voice-version', `配音已更新（report ${reportVersion} ≠ tl ${tlDoc.voiceVersion}），重算时间线`, '配音已更新，按新配音重算时间线'),
    )
  }

  // ── duration ────────────────────────────────────────────────────────────
  if (!Number.isFinite(duration) || duration <= 0) {
    results.push(fail('duration', '时间线 duration 不是正数（tl-zh.json 缺 duration/scenes）', '用时间线工具重算并写 duration'))
  } else {
    results.push(
      duration <= 90 + 1e-9
        ? pass('duration', `总长 ${duration.toFixed(3)}s ≤ 90s`)
        : fail('duration', `总长 ${duration.toFixed(3)}s > 90s（超 ${(duration - 90).toFixed(2)}s）`, '退 S02 删句，不许压 LEAD/TAIL 或提语速'),
    )
  }

  // ── frames ──────────────────────────────────────────────────────────────
  const expectedFrames = Math.round(duration * 30)
  // 卡/参考：按秒算 |duration − round(duration×30)/30| < 0.001（不是按帧）
  const durationIsFrameGrid = Math.abs(duration - expectedFrames / 30) < 0.001
  if (Number.isFinite(tlDoc.frames)) {
    results.push(
      Number(tlDoc.frames) === expectedFrames && durationIsFrameGrid
        ? pass('frames', `frames=${tlDoc.frames} = round(${duration.toFixed(3)}×30)`)
        : fail(
            'frames',
            `frames=${tlDoc.frames} ≠ round(${duration.toFixed(3)}×30)=${expectedFrames}${durationIsFrameGrid ? '' : '；duration 不是 1/30 的整数倍'}`,
            'frames = round(duration×30)，duration 取 1/30 的整数倍',
          ),
    )
  } else if (cardLayout && !durationIsFrameGrid) {
    results.push(
      fail('frames', `duration ${duration.toFixed(3)} 不是 1/30 的整数倍`, 'frames = round(duration×30)，duration 取 1/30 的整数倍'),
    )
  } else if (cardLayout) {
    // golden：没写 frames 字段只看 duration 在帧格上（参考检查器 "frames" not in tl → 只判 on_grid）
    results.push(pass('frames', `没写 frames；duration 在帧格上，${expectedFrames} 帧`))
  } else {
    results.push(pass('frames', `老结构没写 frames；按 duration 算 ${expectedFrames} 帧`))
  }

  // ── tag ─────────────────────────────────────────────────────────────────
  const tagScene = sceneMap.tag
  if (!tagScene) {
    results.push(warn('tag', '时间线没有 tag 段（可接受）'))
  } else {
    const span = tagScene[1] - tagScene[0]
    const overEnd = tagScene[1] - duration
    const problems = []
    if (!(span <= 3.0 + 1e-6)) problems.push(`tag 时长 ${span.toFixed(3)}s > 3.0s`)
    if (!(overEnd <= 0.034)) problems.push(`tag 结束 ${tagScene[1].toFixed(3)} 比 duration ${duration.toFixed(3)} 多 ${overEnd.toFixed(3)}s > 0.034`)
    results.push(
      problems.length === 0
        ? pass('tag', `tag ${span.toFixed(3)}s ≤ 3.0s，结束与 duration 差 ${overEnd.toFixed(3)}s`)
        : fail('tag', problems.join('；'), 'tag 太长：shorter tag（≤3s，通常 silent 2.6）'),
    )
  }

  // ── lead-tail-floor ─────────────────────────────────────────────────────
  if (!timing) {
    results.push(
      cardLayout
        ? fail('lead-tail-floor', '缺少 timing.json（模型写的节奏参数），没法核对 LEAD/TAIL', '写 timing.json 再交件（LEAD/TAIL/MINAFTER/ABCUT）')
        : warn('lead-tail-floor', '老结构没有 timing.json，跳过 LEAD/TAIL 下限核对'),
    )
  } else {
    const problems = []
    for (const [key, value] of Object.entries(timing.LEAD ?? {})) {
      const number = Number(value)
      if (!Number.isFinite(number) || number === 0) problems.push(`LEAD.${key}=${value}（不许是 0）`)
      else if (key !== 'tag' && number < 0.08 - 1e-9) problems.push(`LEAD.${key}=${number} < 0.08`)
    }
    for (const [key, value] of Object.entries(timing.TAIL ?? {})) {
      const number = Number(value)
      if (!Number.isFinite(number) || number === 0) problems.push(`TAIL.${key}=${value}（不许是 0）`)
      else if (key !== 'tag' && number < 0.15 - 1e-9) problems.push(`TAIL.${key}=${number} < 0.15`)
    }
    results.push(
      problems.length === 0
        ? pass('lead-tail-floor', 'LEAD ≥ 0.08 / TAIL ≥ 0.15，没有压到 0')
        : fail('lead-tail-floor', `节奏参数被压到默认以下：${problems.slice(0, 6).join('、')}`, '不许压到默认以下（除 tag 外 LEAD ≥ 0.08、TAIL ≥ 0.15，任何值 ≠ 0）'),
    )
  }

  // ── beats-count / beats-order ───────────────────────────────────────────
  if (cardLayout) {
    const missingBeats = sceneKeys.filter((key) => key !== 'tag' && !Array.isArray(beats[key]))
    if (missingBeats.length) {
      results.push(fail('beats-count', `tl-zh.json 缺 beats：${missingBeats.slice(0, 6).join('、')}`, '用时间线工具重算 beats（words.json 对不上的话查 S06）'))
    } else {
      const problems = []
      for (const key of sceneKeys) {
        if (key === 'tag') continue
        const text = textByKey.get(key)
        if (text === undefined) {
          problems.push(`${key}(找不到该句文本)`)
          continue
        }
        const expected = beatCount(text)
        const actual = beats[key].length
        if (actual !== expected) problems.push(`${key}(beats ${actual} ≠ 文本 ${expected} 拍)`)
      }
      results.push(
        problems.length === 0
          ? pass('beats-count', `${sceneKeys.length - 1} 段拍数 = 该句 | 与 ^ 个数 + 1`)
          : fail('beats-count', `拍数对不上：${problems.slice(0, 6).join('、')}`, 'beats 长度 = 该句 | 与 ^ 个数 + 1（空块不算）；查 S06 words.json'),
      )
    }
    const orderProblems = []
    for (const [key, list] of Object.entries(beats)) {
      if (!Array.isArray(list) || list.length === 0) {
        orderProblems.push(`${key}(空 beats)`)
        continue
      }
      const scene = sceneMap[key]
      let previous = -Infinity
      for (let index = 0; index < list.length; index += 1) {
        const value = Number(list[index])
        if (!Number.isFinite(value)) {
          orderProblems.push(`${key}[b${index}](不是数字)`)
          break
        }
        if (!(value > previous)) {
          orderProblems.push(`${key}[b${index}] 不递增`)
          break
        }
        if (scene && (value < scene[0] - 0.001 || value > scene[1] + 0.001)) {
          orderProblems.push(`${key}[b${index}]=${value} 不在场景 [${scene[0]}, ${scene[1]}] 内`)
          break
        }
        previous = value
      }
    }
    results.push(
      orderProblems.length === 0
        ? pass('beats-order', 'beats 严格递增、都在 scenes 内')
        : fail('beats-order', `beats 顺序/范围不对：${orderProblems.slice(0, 6).join('、')}`, '每拍严格递增，且都落在 scenes[k] 内'),
    )
  } else {
    results.push(warn('beats-count', '老结构 tl-zh.json 没有 beats，跳过拍数核对'))
    results.push(warn('beats-order', '老结构 tl-zh.json 没有 beats，跳过拍序核对'))
  }

  // ── minafter-ref / minafter-met ─────────────────────────────────────────
  const minafter = timing?.MINAFTER && typeof timing.MINAFTER === 'object' ? timing.MINAFTER : null
  if (!timing) {
    results.push(warn('minafter-ref', '没有 timing.json，跳过 MINAFTER 核对'))
    results.push(warn('minafter-met', '没有 timing.json，跳过 MINAFTER 核对'))
  } else if (!minafter || Object.keys(minafter).length === 0) {
    results.push(pass('minafter-ref', '没有写 MINAFTER'))
    results.push(pass('minafter-met', '没有写 MINAFTER'))
  } else {
    const refProblems = []
    const metProblems = []
    for (const [key, value] of Object.entries(minafter)) {
      const entry = minafterOf(value)
      const list = Array.isArray(beats[key]) ? beats[key] : null
      if (!entry) {
        refProblems.push(`${key}(MINAFTER 格式不是 ["b<i>", 秒])`)
        continue
      }
      const index = beatIndex(entry.beat)
      if (index === null || !list) refProblems.push(`${key}(${entry.beat}：没有 beats)`)
      else if (!(index < list.length)) refProblems.push(`${key}:${entry.beat}（越界，只有 ${list.length} 拍）`)
      else if (!Number.isFinite(entry.sec) || entry.sec <= 0) refProblems.push(`${key}(秒数不是正数)`)
      if (index === null || !list || !(index < list.length) || !Number.isFinite(entry.sec)) continue
      const scene = sceneMap[key]
      if (!scene) {
        metProblems.push(`${key}(MINAFTER 的 key 不在 scenes 里)`)
        continue
      }
      const needed = Number(list[index]) + entry.sec - 0.001
      if (!(scene[1] >= needed)) metProblems.push(`${key}(场景结束 ${scene[1]} < ${entry.beat}+${entry.sec}=${needed.toFixed(3)})`)
    }
    results.push(
      refProblems.length === 0
        ? pass('minafter-ref', 'MINAFTER 拍号都在 beats 范围内')
        : fail('minafter-ref', `拍号越界：${refProblems.slice(0, 6).join('、')}`, '删/加 | ^ 后重数拍号（b<i> 从 b0 起）'),
    )
    results.push(
      metProblems.length === 0
        ? pass('minafter-met', 'MINAFTER 的留白都满足（场景结束 ≥ 拍 + 秒）')
        : fail('minafter-met', `演示时间不足：${metProblems.slice(0, 6).join('、')}`, '给演示动作多留时间：场景结束 ≥ beats[k][i] + 秒 − 0.001'),
    )
  }

  // ── minafter-needed ─────────────────────────────────────────────────────
  if (sbRows.length === 0) {
    results.push(warn('minafter-needed', '没有 S03 storyboard，无法核对哪些 key 必须写 MINAFTER'))
  } else {
    const needed = []
    for (const row of sbRows) {
      const key = String(row.key ?? '')
      if (!key || key === 'tag') continue
      const events = Array.isArray(row.events) ? row.events : []
      const eventNeeds = events.some((event) => TYPE_BEAT_RE.test(String(event?.what ?? '')) || TYPE_BEAT_RE.test(String(event?.beat ?? '')))
      const hasB = (row.assets ?? []).some((asset) => String(asset?.role ?? '') === 'B')
      if (eventNeeds || hasB) needed.push(key)
    }
    const written = minafter ? Object.keys(minafter) : []
    const missing = needed.filter((key) => !written.includes(key))
    results.push(
      missing.length === 0
        ? pass('minafter-needed', needed.length ? `${needed.length} 个要演完动作的 key 都写了 MINAFTER` : '没有必须写 MINAFTER 的 key')
        : fail('minafter-needed', `${missing.length} 个 key 要写 MINAFTER：${missing.slice(0, 6).join('、')}`, '<key> 要写 MINAFTER（events 有「演完/下停回」或 role 有 B 近景）'),
    )
  }

  // ── minafter-sec ────────────────────────────────────────────────────────
  if (!minafter || Object.keys(minafter).length === 0) {
    results.push(pass('minafter-sec', '没有写 MINAFTER'))
  } else {
    const problems = []
    const notes = []
    for (const [key, value] of Object.entries(minafter)) {
      const entry = minafterOf(value)
      if (!entry || !Number.isFinite(entry.sec)) continue
      const sections = sectionsForKey(key, storyboard, clips, assetsDoc)
      const tail = tailSecondsOf(sections)
      if (tail === null) {
        notes.push(`${key} 找不到素材 sections`)
        continue
      }
      const required = tail + 0.2
      if (!(entry.sec >= required - 1e-9)) {
        problems.push(`${key}(MINAFTER ${entry.sec}s < 素材回段 ${tail.toFixed(2)}s + 0.2 = ${required.toFixed(2)}s)`)
      }
    }
    results.push(
      problems.length === 0
        ? pass('minafter-sec', `MINAFTER 秒数 ≥ 对应素材段秒数 + 0.2${notes.length ? `（${notes.length} 个素材缺 sections 未核）` : ''}`)
        : fail('minafter-sec', `秒数不够动作回正：${problems.slice(0, 6).join('、')}`, '秒数 = 从对应段到末帧的秒数（按 media/index.json sections）+ 0.2'),
    )
  }

  // ── abcut ───────────────────────────────────────────────────────────────
  const abcutNeeded = sbRows
    .filter((row) => {
      const roles = (row.assets ?? []).map((asset) => String(asset?.role ?? ''))
      return roles.includes('A') && roles.includes('B')
    })
    .map((row) => String(row.key ?? ''))
  if (!timing) {
    results.push(warn('abcut', '没有 timing.json，跳过 ABCUT 核对'))
  } else if (!cardLayout) {
    results.push(warn('abcut', '老结构 tl-zh.json 没有 cuts，跳过 ABCUT 核对'))
  } else {
    const problems = []
    const abc = timing.ABCUT && typeof timing.ABCUT === 'object' ? timing.ABCUT : {}
    for (const key of abcutNeeded) {
      if (!abc[key]) problems.push(`${key}(storyboard 有 A+B 但 timing.ABCUT 没写)`)
      if (!cuts[key]) problems.push(`${key}(tl-zh.json 没有 cuts.${key})`)
    }
    for (const [key, cut] of Object.entries(cuts)) {
      const scene = sceneMap[key]
      const list = Array.isArray(beats[key]) ? beats[key] : null
      const nameIndex = beatIndex(cut?.nameBeat ?? abc[key]?.nameBeat)
      const downIndex = beatIndex(cut?.downBeat ?? abc[key]?.downBeat)
      if (!scene || !list) {
        problems.push(`${key}(没有 scene 或 beats)`)
        continue
      }
      if (nameIndex === null || downIndex === null) {
        problems.push(`${key}(nameBeat/downBeat 写法不对)`)
        continue
      }
      if (!(nameIndex < list.length) || !(downIndex < list.length)) {
        problems.push(`${key}(nameBeat/downBeat 越界)`)
        continue
      }
      const s0 = scene[0]
      const nameTime = Number(list[nameIndex])
      const downTime = Number(list[downIndex])
      const timingCut = abc[key]
      if (timingCut) {
        const sameName = beatIndex(timingCut.nameBeat) === nameIndex
        const sameDown = beatIndex(timingCut.downBeat) === downIndex
        if (!sameName || !sameDown) {
          problems.push(`${key}(cuts 的 nameBeat/downBeat 与 timing.ABCUT 不一致，时间线没重算)`)
        }
      }
      const expectedTc = Math.min(downTime - 0.15, Math.max(s0 + 1.5, nameTime + 0.8))
      const tc = Number(cut?.tc)
      if (!Number.isFinite(tc) || Math.abs(tc - expectedTc) > 0.002) {
        problems.push(`${key}(tc=${cut?.tc} ≠ 公式重算 ${expectedTc.toFixed(3)})`)
      }
      const aHold = Number(cut?.aHold)
      const expectedHold = (Number.isFinite(tc) ? tc : expectedTc) - s0
      if (!Number.isFinite(aHold) || Math.abs(aHold - expectedHold) > 0.002) {
        problems.push(`${key}(aHold=${cut?.aHold} ≠ tc−s0=${expectedHold.toFixed(3)})`)
      } else if (!(aHold >= 1.0 - 1e-9 && aHold <= 2.0 + 1e-9)) {
        problems.push(`${key}(aHold=${aHold.toFixed(3)} 不在 1.0–2.0 s)`)
      }
    }
    results.push(
      problems.length === 0
        ? pass('abcut', `ABCUT 切点按公式重算一致，aHold 都在 1.0–2.0 s${abcutNeeded.length ? '' : '（没有 A+B 段）'}`)
        : fail('abcut', `ABCUT 不对：${problems.slice(0, 6).join('、')}`, 'tc = min(downBeat−0.15, max(s0+1.5, nameBeat+0.8))，1.0 ≤ aHold ≤ 2.0；超了报 S02/S03'),
    )
  }

  // ── version（timelineVersion 重算）──────────────────────────────────────
  if (!cardLayout) {
    results.push(warn('version', '老结构 tl-zh.json 没有 timelineVersion，跳过重算'))
  } else {
    const missing = HASH_FIELDS.filter((field) => tlDoc[field] === undefined)
    if (missing.length) {
      results.push(fail('version', `tl-zh.json 缺字段 ${missing.join('、')}，没法重算 timelineVersion`, '用时间线工具重算（写全 duration/scenes/voice/subs/beats + timelineVersion）'))
    } else {
      const recorded = String(tlDoc.timelineVersion ?? '')
      const computed = timelineVersions(tlDoc)
      if (!recorded) {
        results.push(fail('version', `tl-zh.json 缺 timelineVersion（应为 ${computed.python}）`, '用时间线工具重算并写 timelineVersion'))
      } else if (recorded === computed.python) {
        results.push(pass('version', `timelineVersion ${recorded} 按公式重算一致（Python 浮点口径）`))
      } else if (recorded === computed.javascript) {
        results.push(pass('version', `timelineVersion ${recorded} 按公式重算一致（JS 紧凑口径）`))
      } else {
        results.push(
          fail(
            'version',
            `timelineVersion 对不上：记录 ${recorded}，重算 ${computed.python}（Python 口径）/ ${computed.javascript}（JS 口径）`,
            '按 README §5 重算：sha256(排序紧凑 JSON 的 duration/scenes/voice/subs/beats) 前 16 位',
          ),
        )
      }
    }
  }

  // ── backfill ────────────────────────────────────────────────────────────
  if (sbRows.length === 0) {
    results.push(warn('backfill', '没有 S03 storyboard，无法核对 time 回填'))
  } else {
    const problems = []
    let checked = 0
    for (const row of sbRows) {
      const key = String(row.key ?? '')
      const scene = sceneMap[key]
      if (!scene) continue
      checked += 1
      const time = row.time
      if (!Array.isArray(time) || time.length < 2) {
        problems.push(`${key}(没回填 time)`)
        continue
      }
      if (Math.abs(round3(scene[0]) - Number(time[0])) > 0.0006 || Math.abs(round3(scene[1]) - Number(time[1])) > 0.0006) {
        problems.push(`${key}(time=${JSON.stringify(time)} ≠ ${JSON.stringify([round3(scene[0]), round3(scene[1])])})`)
      }
    }
    results.push(
      problems.length === 0
        ? pass('backfill', `storyboard ${checked} 个 key 的 time 已回填 = scenes`)
        : fail('backfill', `回填不对：${problems.slice(0, 6).join('、')}`, '把 scenes 的起止（3 位小数）回填到 storyboard.json 的 time'),
    )
  }

  // ── backup ──────────────────────────────────────────────────────────────
  const stationVersions = (() => {
    try {
      return readdirSync(join(ctx.project.dir, 'stations', 'S07-timeline'), { withFileTypes: true })
        .filter((item) => item.isDirectory() && /^v\d{3,}$/.test(item.name))
        .map((item) => Number(item.name.slice(1)))
    } catch {
      return []
    }
  })()
  const stageVersions = (() => {
    try {
      return readdirSync(join(ctx.project.dir, 'stages', 'timeline'), { withFileTypes: true })
        .filter((item) => item.isDirectory() && /^v\d{3,}$/.test(item.name))
        .map((item) => Number(item.name.slice(1)))
    } catch {
      return []
    }
  })()
  const hasPrevious = stationVersions.length > 1 || stageVersions.length > 1
  if (!hasPrevious) {
    results.push(pass('backup', '第一次算时间线，不需要留档'))
  } else {
    const archived = []
    for (const base of [join(ctx.project.dir, 'assets'), join(srcRoot, 'assets'), ctx.project.dir, dirname(ctx.versionDir)]) {
      for (const file of walkFiles(base, { maxDepth: 3, skip: ['node_modules', '.git', 'out', 'media', 'stages'] })) {
        if (/tl-zh-v[\w.]+\.json$/i.test(file)) archived.push(file)
      }
    }
    results.push(
      archived.length > 0
        ? pass('backup', `上一版已留档（${archived.length} 个 tl-zh-v*.json）`)
        : fail('backup', '有上一版时间线，但找不到留档 assets/tl-zh-vN.json', '先留档：把上一版 tl-zh.json 存成 assets/tl-zh-vN.json'),
    )
  }

  if (upstreamProblems.length) {
    results.unshift(fail('upstream', `上游缺失：${upstreamProblems.join('；')}`, '先让上游通过（S03 分镜、S06 配音）再算时间线'))
  }
  // LEVELS.json 运行时读（Hark 审：原来 S07/S12 没接，后续给本站加 soft 不生效）
  return summarize(applyLevels(stationId, results))
}
