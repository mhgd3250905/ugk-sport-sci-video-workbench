/**
 * W9 工位检查器：S13-english（英文版）。
 *
 * 逐条实现 stations/S13-english/STATION.md §9.1：
 *  keys / beats / nospace / rate / silent-tag / words-total / words-line(提醒) /
 *  banned-en / cjk-left / text-coverage / text-short / text-width / duration(重跑后)
 *
 * 口径（卡 §5.2 / §5.3）：
 *  - script-en.json 的 key 与中文 script.json 同序同名，每句 `|`+`^` 段数相等；
 *  - 硬线 = 全稿词数 ≤ 中文 tl speech 总秒 × 3.6；单句 2.7×1.12 只 warn；
 *  - 模型产物只从 ctx.versionDir 读（不回落项目目录）。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson } from '../../atomic.js'
import { readTimeline } from '../../timeline.js'
import { readVoice } from '../../voice.js'
import {
  applyLevels,
  fail,
  findBannedEn,
  hasCjk,
  pass,
  summarize,
  upstreamJson,
  warn,
} from './_shared.js'

export const stationId = 'S13-english'

const RATE_SET = new Set(['+8%', '+16%', '+22%'])
const HARD_WPS = 3.6
const SOFT_WPS = 2.7
const LONG_FACTOR = 1.12
const WORD_RE = /[A-Za-z0-9][A-Za-z0-9'’-]*/g
const ARROW_RE = /[←→↖↗↘↙⇢⇠↑↓⟵⟶]/g
const MARKER_NOSPACE_RE = /\S[|^]\S/
/** text-width 估算用的字号（工作台没有真实字体度量，按模板默认字号估）：chip 50 / 标题条 34。 */
const FONT_SIZE = Object.freeze({ chip: 50, title: 34, stamp: 120, label: 38 })
/** Montserrat / Anton 平均字宽 ≈ 0.6 em。 */
const GLYPH_EM = 0.6
const CHIP_MAX_PX = 900
const TITLE_MAX_PX = 770
const jsonCache = new Map()

function json(file) {
  if (!file) return null
  if (jsonCache.has(file)) return jsonCache.get(file)
  let value = null
  try {
    value = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    value = null
  }
  jsonCache.set(file, value)
  return value
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(Number(value) * factor) / factor
}

/** 卡口径：len(re.split('[|^]', text))（含空段，与 check_lines.py 一致）。 */
function beatSegments(text) {
  return String(text ?? '').split(/[|^]/).length
}

/** 卡口径：len(text.replace('|',' ').replace('^',' ').split()) 的词数。 */
function wordCount(text) {
  return String(text ?? '')
    .replace(/[|^]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length
}

/** 方向提示词数（不计箭头符号）。 */
function wordsWithoutArrows(text) {
  const cleaned = String(text ?? '')
    .replace(ARROW_RE, ' ')
    .replace(/[^\p{L}\p{N}\s'’-]/gu, ' ')
    .trim()
  return cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0
}

/** 中文字段里的文字（口播文本去掉 | ^）。 */
function zhSpeeches(ctx) {
  const doc = (() => {
    const version = ctx.project.stage('timeline')?.version
    const candidates = []
    if (version) candidates.push(join(ctx.project.dir, 'stages', 'timeline', version, 'tl-zh.json'))
    candidates.push(join(ctx.project.dir, 'assets', 'tl-zh.json'))
    for (const file of candidates) {
      const value = json(file)
      if (value) return value
    }
    return null
  })()
  const byKey = new Map()
  if (Array.isArray(doc?.voice)) {
    for (const entry of doc.voice) {
      const key = String(entry?.key ?? '').trim()
      if (!key) continue
      let seconds = Number(entry?.duration)
      if (Array.isArray(entry?.speech) && entry.speech.length >= 2) {
        seconds = Number(entry.speech[1]) - Number(entry.speech[0])
      }
      if (Number.isFinite(seconds) && seconds > 0) byKey.set(key, seconds)
    }
  }
  if (byKey.size === 0) {
    const scenes = readTimeline(ctx.project, { lang: 'zh' }).scenes ?? []
    for (const scene of scenes) {
      const key = String(scene?.key ?? '')
      if (!key || scene?.silent) continue
      const seconds = Number(scene.duration ?? Number(scene.end) - Number(scene.start))
      if (Number.isFinite(seconds) && seconds > 0) byKey.set(key, seconds)
    }
  }
  if (byKey.size === 0) {
    const voice = readVoice(ctx.project, { lang: 'zh' })
    for (const line of voice.lines ?? []) {
      if (line?.silent || line?.status === 'empty') continue
      const seconds = Number(line?.durationSeconds)
      if (Number.isFinite(seconds) && seconds > 0) byKey.set(String(line.key), seconds)
    }
  }
  const total = [...byKey.values()].reduce((sum, value) => sum + value, 0)
  return { byKey, total, source: doc ? 'tl-zh.json' : 'timeline/voice' }
}

function lineKey(line) {
  return String(line?.key ?? '').trim()
}

/** 递归收集可译的画面文字（shots.json 的 section.title / overlays / tiles / compare / app.cta）。 */
function shotsTexts(shots) {
  const found = []
  const push = (key, where, value) => {
    if (typeof value === 'string' && value.trim() && hasCjk(value)) found.push({ key, where, zh: value.trim() })
  }
  const rows = Array.isArray(shots?.keys) ? shots.keys : []
  for (const row of rows) {
    const key = String(row?.key ?? '')
    for (const [name, item] of Object.entries(row?.names ?? {})) {
      push(key, `names.${name}.name`, item?.name)
      push(key, `names.${name}.short`, item?.short)
    }
    for (const shot of Array.isArray(row?.shots) ? row.shots : []) {
      push(key, 'section.title', shot?.title)
      push(key, 'app.cta', shot?.cta)
      push(key, 'compare.labelWrong', shot?.labelWrong)
      push(key, 'compare.labelRight', shot?.labelRight)
      for (const item of Array.isArray(shot?.items) ? shot.items : []) push(key, 'tiles.items.label', item?.label)
      for (const overlay of Array.isArray(shot?.overlays) ? shot.overlays : []) {
        push(key, 'overlays.text', overlay?.text)
        push(key, 'overlays.label', overlay?.label)
      }
    }
  }
  return found
}

function entryKind(entry) {
  const kind = String(entry?.kind ?? '').trim().toLowerCase()
  if (kind) return kind
  if (String(entry?.field ?? '') === 'label') return 'arc-arrow'
  if (String(entry?.field ?? '') === 'text') return 'chip'
  return ''
}

function estimateWidth(text, size) {
  const glyphs = [...String(text ?? '').replace(ARROW_RE, '')].length
  return glyphs * GLYPH_EM * size
}

// ── 逐条检查 ───────────────────────────────────────────────────────────────

function checkKeys(scriptEn, zhScript) {
  const enLines = Array.isArray(scriptEn?.lines) ? scriptEn.lines : []
  const zhLines = Array.isArray(zhScript?.lines) ? zhScript.lines : []
  if (enLines.length === 0) return fail('keys', 'script-en.json 的 lines 为空', '按中文逐句写 lines（key 同序同名）')
  if (zhLines.length === 0) return fail('keys', '找不到中文 script.json，无法核对 key', '先让 S02 交件（script.json）')
  const enKeys = enLines.map(lineKey)
  const zhKeys = zhLines.map(lineKey)
  const problems = []
  if (enKeys.length !== zhKeys.length) problems.push(`${enKeys.length} 句 ≠ 中文 ${zhKeys.length} 句`)
  const firstDiff = (() => {
    const limit = Math.max(enKeys.length, zhKeys.length)
    for (let index = 0; index < limit; index += 1) {
      if (enKeys[index] !== zhKeys[index]) return `第 ${index + 1} 句 ${enKeys[index] ?? '（缺）'} ≠ ${zhKeys[index] ?? '（多）'}`
    }
    return null
  })()
  if (firstDiff) problems.push(firstDiff)
  if (problems.length > 0) {
    return fail('keys', `key 列表与中文不一致：${problems.join('；')}`, '补/删/调序：key 与中文同序同名，不合并句不拆句')
  }
  return pass('keys', `${zhKeys.length} 句 key 与中文完全一致`)
}

function checkBeats(scriptEn, zhScript) {
  const zhLines = Array.isArray(zhScript?.lines) ? zhScript.lines : []
  if (zhLines.length === 0) return fail('beats', '找不到中文 script.json，无法核对拍数', '先让 S02 交件')
  const enByKey = new Map((Array.isArray(scriptEn?.lines) ? scriptEn.lines : []).map((line) => [lineKey(line), line]))
  const problems = []
  for (const zhLine of zhLines) {
    if (zhLine?.silent) continue
    const key = lineKey(zhLine)
    const enLine = enByKey.get(key)
    if (!enLine) {
      problems.push(`${key} 缺英文句`)
      continue
    }
    const expected = beatSegments(zhLine.text)
    const actual = beatSegments(enLine.text)
    if (expected !== actual) problems.push(`${key} ${actual}/${expected} 拍`)
  }
  if (problems.length > 0) {
    return fail('beats', `拍数与中文不一致：${problems.slice(0, 6).join('、')}`, '调切点，不改拍数（画面驱动、箭头、A→B 切点都挂第 n 拍）')
  }
  return pass('beats', '每句 |+^ 段数与中文相等')
}

function checkNospace(scriptEn) {
  const bad = []
  for (const line of Array.isArray(scriptEn?.lines) ? scriptEn.lines : []) {
    const match = MARKER_NOSPACE_RE.exec(String(line?.text ?? ''))
    if (match) bad.push(`${lineKey(line)}（…${match[0]}…）`)
  }
  if (bad.length > 0) return fail('nospace', `标记前后没空格：${bad.slice(0, 6).join('、')}`, '写成 word |next / word ^next（不能 word|next）')
  return pass('nospace', '标记前后都有空格')
}

function checkRate(scriptEn) {
  const lines = (Array.isArray(scriptEn?.lines) ? scriptEn.lines : []).filter((line) => !line?.silent)
  const missing = lines.filter((line) => !String(line?.rate ?? '').trim()).map(lineKey)
  const badValues = lines
    .filter((line) => String(line?.rate ?? '').trim() && !RATE_SET.has(String(line.rate).trim()))
    .map((line) => `${lineKey(line)}=${line.rate}`)
  const problems = []
  if (missing.length > 0) problems.push(`没写 rate：${missing.join('、')}`)
  if (badValues.length > 0) problems.push(`rate 取值不对：${badValues.join('、')}`)
  if (problems.length > 0) return fail('rate', problems.join('；'), '按卡 §5.2 第 4 条：讲解 +8%，叫卖 +16%，有口播的 tag +22%')
  return pass('rate', `${lines.length} 句都有合法 rate`)
}

function checkSilentTag(scriptEn, zhScript) {
  const zhTag = (Array.isArray(zhScript?.lines) ? zhScript.lines : []).find((line) => lineKey(line) === 'tag')
  const enTag = (Array.isArray(scriptEn?.lines) ? scriptEn.lines : []).find((line) => lineKey(line) === 'tag')
  if (!zhTag) return pass('silent-tag', '中文没有 tag 段（跳过）')
  if (!enTag) return fail('silent-tag', '英文稿缺 tag 句', '原样拷中文 tag：{"key":"tag","text":"","silent":<同中文>}')
  const problems = []
  if (String(enTag.text ?? '') !== '') problems.push('text 不是空串')
  if (Number(enTag.silent) !== Number(zhTag.silent)) problems.push(`silent ${enTag.silent} ≠ 中文 ${zhTag.silent}`)
  if (problems.length > 0) return fail('silent-tag', `tag 句不对：${problems.join('；')}`, '原样拷中文 tag（静音 tag 没有配音）')
  return pass('silent-tag', `tag 静音 ${zhTag.silent}s 原样保留`)
}

function checkWordsTotal(scriptEn, speeches) {
  const lines = (Array.isArray(scriptEn?.lines) ? scriptEn.lines : []).filter((line) => !line?.silent)
  const total = lines.reduce((sum, line) => sum + wordCount(line?.text), 0)
  if (!(speeches.total > 0)) {
    return fail('words-total', '算不出中文口播总秒数（tl-zh 没 voice/speech，时间线/配音也空）', '先有 S07 时间线（含 speech 区间）再写英文稿')
  }
  const budget = speeches.total * HARD_WPS
  if (total > budget) {
    return fail('words-total', `${total} 词 > 中文口播 ${round(speeches.total)}s × ${HARD_WPS} = ${round(budget, 1)} 词`, '删词（先删修饰语，不删拍）')
  }
  return pass('words-total', `${total} 词 ≤ ${round(budget, 1)} 词（中文口播 ${round(speeches.total)}s × ${HARD_WPS}）`)
}

function checkWordsLine(scriptEn, speeches) {
  const lines = (Array.isArray(scriptEn?.lines) ? scriptEn.lines : []).filter((line) => !line?.silent)
  if (!(speeches.total > 0)) return pass('words-line', '没有中文口播秒数，跳过单句提醒')
  const long = []
  for (const line of lines) {
    const key = lineKey(line)
    const zhSeconds = speeches.byKey.get(key)
    if (!(zhSeconds > 0)) continue
    const words = wordCount(line?.text)
    const budget = zhSeconds * SOFT_WPS
    if (words > budget * LONG_FACTOR) long.push(`${key}(${words} > ${round(budget * LONG_FACTOR, 1)})`)
  }
  if (long.length > 0) {
    return warn('words-line', `${long.length} 句超过 2.7 词/秒 ×1.12：${long.slice(0, 6).join('、')}`, '只提醒不退回；看能否缩（EP.03/05 en 大部分句 LONG，成片照样比中文短）')
  }
  return pass('words-line', '没有超 2.7 词/秒 ×1.12 的单句')
}

function checkBannedEn(scriptEn, textEn, episode) {
  const strings = []
  for (const line of Array.isArray(scriptEn?.lines) ? scriptEn.lines : []) strings.push(String(line?.text ?? ''))
  for (const item of Array.isArray(textEn?.texts) ? textEn.texts : []) {
    if (item?.en !== undefined) strings.push(String(item.en))
    for (const rejected of Array.isArray(item?.rejected) ? item.rejected : []) strings.push(String(rejected))
  }
  for (const value of collectValues(textEn?.episode ?? {})) strings.push(value)
  for (const value of collectValues(episode ?? {})) strings.push(value)
  const hits = findBannedEn(strings.join('\n'))
  if (hits.length > 0) return fail('banned-en', `英文禁词：${hits.join('、')}`, '换说法（pain→stiff，heal→recover 以外用 sleep/warm-up 等）')
  return pass('banned-en', '英文文字没有禁词')
}

function collectValues(value, out = []) {
  if (typeof value === 'string') {
    out.push(value)
    return out
  }
  if (Array.isArray(value)) {
    for (const item of value) collectValues(item, out)
    return out
  }
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectValues(item, out)
  }
  return out
}

function checkCjkLeft(scriptEn, textEn) {
  const problems = []
  for (const line of Array.isArray(scriptEn?.lines) ? scriptEn.lines : []) {
    if (hasCjk(String(line?.text ?? ''))) problems.push(`script-en ${lineKey(line)}`)
  }
  for (const item of Array.isArray(textEn?.texts) ? textEn.texts : []) {
    if (item?.en !== undefined && hasCjk(String(item.en))) problems.push(`text-en ${item.key}/${item.field ?? 'text'}`)
  }
  for (const value of collectValues(textEn?.episode ?? {})) {
    if (hasCjk(value)) problems.push(`episode「${value.slice(0, 16)}」`)
  }
  if (problems.length > 0) return fail('cjk-left', `${problems.length} 处残留中文：${problems.slice(0, 6).join('、')}`, '把中文残留翻译成英文（英文版画面不许有中文字）')
  return pass('cjk-left', 'script-en / text-en / episode 英文字段没有中文残留')
}

function checkTextCoverage(ctx, textEn) {
  const shots = upstreamJson(ctx, 'S08-shots', 'shots.json')
  if (!shots) return fail('text-coverage', '找不到 shots.json，无法核对画面字覆盖', '先让 S08 交件')
  const wanted = shotsTexts(shots)
  if (wanted.length === 0) return pass('text-coverage', 'shots.json 没有含中文的文字字段')
  const entries = Array.isArray(textEn?.texts) ? textEn.texts : []
  if (entries.length === 0) return fail('text-coverage', `text-en.json 的 texts 为空（shots 里 ${wanted.length} 条中文画面字）`, '逐条补中→英画面字')
  const zhSet = new Set(entries.map((item) => String(item?.zh ?? '').trim()).filter(Boolean))
  const missing = wanted.filter((item) => !zhSet.has(item.zh))
  if (missing.length > 0) {
    const detail = [...new Set(missing.map((item) => `${item.key}.${item.where}=「${item.zh}」`))].slice(0, 6)
    return fail('text-coverage', `缺 ${missing.length} 条英文：${detail.join('、')}`, 'shots.json 里每条中文都要在 text-en.json 有一条（zh 原句 + en 译文）')
  }
  return pass('text-coverage', `${wanted.length} 条中文画面字都有对应英文`)
}

function checkTextShort(textEn) {
  const entries = Array.isArray(textEn?.texts) ? textEn.texts : []
  const problems = []
  const limits = { 'arc-arrow': 2, stamp: 1, chip: 3, label: 2, 'muscle-label': 3 }
  for (const entry of entries) {
    const kind = entryKind(entry)
    const limit = limits[kind]
    if (!limit) continue
    const words = wordsWithoutArrows(entry?.en)
    if (words > limit) problems.push(`${kind}「${String(entry.en).slice(0, 18)}」${words} 词 > ${limit}`)
  }
  for (const [key, item] of Object.entries(textEn?.episode?.names ?? {})) {
    const words = wordCount(item?.short)
    if (words > 2) problems.push(`动作 short ${key}「${item.short}」${words} 词 > 2`)
  }
  if (problems.length > 0) {
    return fail('text-short', problems.slice(0, 6).join('；'), '缩短：方向提示 ≤2 词（"Press ↘"）、印章 1 词、chip ≤3 词、动作 short ≤2 词')
  }
  return pass('text-short', '方向提示 / 印章 / chip / 动作 short 都够短')
}

function checkTextWidth(textEn) {
  const entries = Array.isArray(textEn?.texts) ? textEn.texts : []
  const problems = []
  for (const entry of entries) {
    const kind = entryKind(entry)
    const text = String(entry?.en ?? '').replace(ARROW_RE, '').trim()
    if (!text) continue
    if (kind === 'chip' || kind === 'section-chip') {
      const width = estimateWidth(text, FONT_SIZE.chip) + FONT_SIZE.chip * 1.2
      if (width > CHIP_MAX_PX) problems.push(`chip「${text.slice(0, 16)}」估 ${Math.round(width)} px > ${CHIP_MAX_PX}`)
    }
  }
  const title = String(textEn?.episode?.title ?? '').trim()
  if (title) {
    const width = estimateWidth(title, FONT_SIZE.title)
    if (width > TITLE_MAX_PX) problems.push(`标题「${title.slice(0, 20)}」估 ${Math.round(width)} px > ${TITLE_MAX_PX}`)
  }
  if (problems.length > 0) {
    return fail('text-width', problems.slice(0, 6).join('；'), '缩短文案或缩字号（chip ≤900 px、页头标题 ≤770 px）')
  }
  return pass('text-width', 'chip / 标题估算宽度都在限制内')
}

function zhTimelineDuration(ctx) {
  const version = ctx.project.stage('timeline')?.version
  const candidates = []
  if (version) candidates.push(join(ctx.project.dir, 'stages', 'timeline', version, 'tl-zh.json'))
  candidates.push(join(ctx.project.dir, 'assets', 'tl-zh.json'))
  for (const file of candidates) {
    const doc = json(file)
    const value = Number(doc?.duration ?? doc?.totalSeconds)
    if (Number.isFinite(value) && value > 0) return value
  }
  return Number(readTimeline(ctx.project, { lang: 'zh' }).totalSeconds ?? 0)
}

function checkRerunDuration(ctx, speeches) {
  const doc = (() => {
    const version = ctx.project.stage('timeline')?.version
    const candidates = []
    if (version) candidates.push(join(ctx.project.dir, 'stages', 'timeline', version, 'tl-en.json'))
    candidates.push(join(ctx.project.dir, 'assets', 'tl-en.json'))
    for (const file of candidates) {
      const value = json(file)
      if (value) return value
    }
    return null
  })()
  const enTimeline = doc ? Number(doc.duration ?? doc.totalSeconds) : null
  if (!doc || !Number.isFinite(enTimeline)) {
    return warn('duration', '还没重跑英文版（没有 tl-en.json），没法核对英文成片时长', '重跑 S06–S12(en) 后再跑一次 S13 检查')
  }
  const zhTimeline = zhTimelineDuration(ctx)
  const problems = []
  if (enTimeline > 90 + 0.25) problems.push(`英文时间线 ${round(enTimeline)}s > 90s`)
  if (zhTimeline > 0 && enTimeline > zhTimeline + 0.05) problems.push(`英文 ${round(enTimeline)}s > 中文 ${round(zhTimeline)}s`)
  if (problems.length > 0) return fail('duration', problems.join('；'), '删词（英文时间线要 ≤ 中文，且 ≤90s）')
  return pass('duration', `英文时间线 ${round(enTimeline)}s ≤ 中文 ${round(zhTimeline)}s，≤90s`)
}

// ── 入口 ───────────────────────────────────────────────────────────────────

export async function runChecks(ctx) {
  jsonCache.clear()
  const scriptEn = json(join(ctx.versionDir, 'script-en.json'))
  const textEn = json(join(ctx.versionDir, 'text-en.json'))
  const zhScript = upstreamJson(ctx, 'S02-script', 'script.json')
  const episode = json(join(ctx.versionDir, 'episode-en.json')) ?? textEn?.episode ?? null
  const speeches = zhSpeeches(ctx)

  const results = []
  if (!scriptEn) {
    for (const id of ['keys', 'beats', 'nospace', 'rate', 'silent-tag', 'words-total', 'words-line']) {
      results.push(fail(id, '交件目录里没有 script-en.json', '把英文口播写成 script-en.json 交到工位版本目录'))
    }
  } else {
    results.push(checkKeys(scriptEn, zhScript))
    results.push(checkBeats(scriptEn, zhScript))
    results.push(checkNospace(scriptEn))
    results.push(checkRate(scriptEn))
    results.push(checkSilentTag(scriptEn, zhScript))
    results.push(checkWordsTotal(scriptEn, speeches))
    results.push(checkWordsLine(scriptEn, speeches))
  }
  // banned-en 扫 script-en + text-en + episode 英文字段
  if (!scriptEn && !textEn) results.push(fail('banned-en', '没有 script-en.json / text-en.json，无法扫英文', '先交英文产物'))
  else results.push(checkBannedEn(scriptEn, textEn, episode))
  // cjk-left
  if (!scriptEn && !textEn) results.push(fail('cjk-left', '没有 script-en.json / text-en.json，无法扫中文残留', '先交英文产物'))
  else results.push(checkCjkLeft(scriptEn, textEn))
  // text 类
  if (!textEn) {
    for (const id of ['text-coverage', 'text-short', 'text-width']) {
      results.push(fail(id, '交件目录里没有 text-en.json', '把画面字逐条中→英写成 text-en.json（texts[] + episode）'))
    }
  } else {
    results.push(checkTextCoverage(ctx, textEn))
    results.push(checkTextShort(textEn))
    results.push(checkTextWidth(textEn))
  }
  // duration（重跑后）
  results.push(checkRerunDuration(ctx, speeches))
  // LEVELS.json 运行时读：后段 S06–S14 的 hard id 即使检查器给 WARN 也按 FAIL（Hark 审）
  return summarize(applyLevels(stationId, results))
}
