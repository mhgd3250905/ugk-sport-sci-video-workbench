/**
 * 工位检查器共享工具（W9 检查器实现用）。
 *
 * 口径来自 stations/README.md §5 与各卡「合格标准」：
 *  - 计数规则同 check_copy.py：汉字 1、英文词/数字串 1、标点与 | ^ 不计
 *  - 字 = 汉字；句 = 以 。？！ 结尾的片段；字幕块 = 去掉 ^ 后按 | 切开
 *  - 拍数 = 把 ^ 换成 | 后按 | 切开的非空块数
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { readJson } from '../../atomic.js'
import { stationsDir } from '../loader.js'

export const BANNED_ZH = [
  '医疗', '医学', '治疗', '疗效', '治愈', '根治', '康复', '复健', '理疗', '缓解',
  '止痛', '镇痛', '消炎', '防伤', '预防受伤', '防止受伤', '避免受伤', '预防损伤', '修复损伤',
  '诊断', '处方', '药物', '保证有效', '包治', '横叉', '一字马',
]

export const BANNED_EN_RE = /\b(medical|medicine|treat(ment|s|ing)?|cure[sd]?|therap\w*|injur\w*|rehab\w*|reliev\w*|relief|pain\w*|heal\w*|prevent\w*|diagnos\w*|doctor|recover\w*)\b/gi

const CJK_RE = /[\u4e00-\u9fff]/g
const LATIN_RE = /[A-Za-z0-9]+/g

/** 去 | ^ 与空白（口播原文）。 */
export function spoken(text) {
  return String(text ?? '').replace(/[|^]/g, '').replace(/\s+/g, ' ').trim()
}

/** 去标点（保留汉字/英文/数字）。 */
export function stripPunct(text) {
  return String(text ?? '').replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '')
}

/** 计数：汉字 1、英文词/数字串 1（check_copy 口径）。 */
export function countChars(text) {
  const source = String(text ?? '')
  const cjk = (source.match(CJK_RE) ?? []).length
  const words = (source.match(LATIN_RE) ?? []).length
  return cjk + words
}

/** 「句」：以 。？！； 结尾切分（S02 卡 2026-12-08 口径）。 */
export function sentences(text) {
  return String(text ?? '')
    .replace(/[|^]/g, '')
    .split(/(?<=[。？！；])/)
    .map((item) => item.trim())
    .filter(Boolean)
}

/** 字幕块：去掉 ^ 后按 | 切。 */
export function captionBlocks(text) {
  return String(text ?? '')
    .replace(/\^/g, '')
    .split('|')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

/** 拍数：把 ^ 换成 | 后按 | 切开的非空块数。 */
export function beatCount(text) {
  return String(text ?? '')
    .replace(/\^/g, '|')
    .split('|')
    .filter((item) => item.trim().length > 0).length
}

/** 拍文字数组（^→| 后切块）。 */
export function beatTexts(text) {
  return String(text ?? '')
    .replace(/\^/g, '|')
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function findBannedZh(text) {
  const source = String(text ?? '')
  return BANNED_ZH.filter((word) => source.includes(word))
}

export function findBannedEn(text) {
  const matches = String(text ?? '').match(BANNED_EN_RE) ?? []
  return [...new Set(matches.map((item) => item.toLowerCase()))]
}

export function hasCjk(text) {
  return CJK_RE.test(String(text ?? ''))
}

/** 结果构造。 */
export function pass(id, msg, level) {
  return { id, ok: true, msg, ...(level ? { level } : {}) }
}
export function fail(id, msg, fix) {
  return { id, ok: false, msg, fix }
}
export function warn(id, msg, fix) {
  return { id, ok: true, level: 'warn', msg, fix }
}

/** 后段工位（S06–S14）：LEVELS 的硬标准收紧，hard 里的 id 即使检查器给 WARN 也按 FAIL。 */
const STRICT_STATION_RE = /^S(?:0[6-9]|1[0-4])(?:-|$)/

/** 工位是否属于「后段」（S06–S14，开哥 2026-12-08 23:42：后半段全部硬标准）。 */
export function isStrictStation(stationId) {
  return STRICT_STATION_RE.test(String(stationId ?? ''))
}

/**
 * 按 stations/LEVELS.json 分级（运行时读，不写死）：
 *  - soft 里的 id：FAIL 降成 WARN（只提示，不挡流程；前后段都生效）。
 *  - 后段（S06–S14）hard 里的 id：检查器给 WARN 也一律按 FAIL（开哥「后半段严格」）。
 *  - 前段（S01–S03）保持常态：只做 soft 降级。
 * 新加的检查 id 若 LEVELS.json 没列，按检查器自己的结论走（检查器判 FAIL 就是 FAIL）；
 * Hark 之后给后段补 hard 列表时，这里自动生效，不需要改代码。
 */
export function applyLevels(stationId, results) {
  const levelsFile = join(stationsDir(), 'LEVELS.json')
  if (!existsSync(levelsFile)) return results
  let levels = null
  try {
    levels = readJson(levelsFile, null)
  } catch {
    return results
  }
  const entry = levels?.[stationId] ?? {}
  const soft = new Set(entry.soft ?? [])
  const hard = new Set(entry.hard ?? [])
  const strict = isStrictStation(stationId)
  return results.map((item) => {
    if (soft.has(item.id) && item.ok === false) return { ...item, ok: true, level: 'warn', msg: item.msg }
    if (strict && hard.has(item.id) && item.ok === true && item.level === 'warn') {
      return {
        id: item.id,
        ok: false,
        msg: `[后段硬标准] ${item.msg}`,
        fix: item.fix || `后段（S06–S14）${item.id} 不能只提示；按卡改到通过（见 stations/LEVELS.json hard）`,
      }
    }
    return item
  })
}

/**
 * Python json.dumps 的数字写法：整数值的浮点也写 `.0`（0.0 / 78.6）。
 * 与 stations/_ref/ref_check_timeline.py 的 timelineVersion 口径一致。
 */
function pythonNumber(value) {
  if (Object.is(value, -0)) return '-0.0'
  if (Number.isInteger(value)) return `${value}.0`
  return String(value)
}

/** 键按字典序、紧凑分隔符的 JSON（Python sort_keys=True, separators=(',',':'), ensure_ascii=False）。 */
function pythonJson(value) {
  if (value === null) return 'null'
  if (typeof value === 'number') return pythonNumber(value)
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (Array.isArray(value)) return `[${value.map(pythonJson).join(',')}]`
  const keys = Object.keys(value).sort()
  return `{${keys.map((key) => `${JSON.stringify(key)}:${pythonJson(value[key])}`).join(',')}}`
}

/**
 * timelineVersion（Python 口径）：sha256(json.dumps({duration,scenes,voice,subs,beats},
 * sort_keys=True, separators=(',',':'), ensure_ascii=False)) 前 16 位。
 * Hark 审 2026-12-09：S10/S11/S12 只认 Python 口径，不再兼容 JS JSON.stringify 口径，
 * 并且 totalSeconds 不参与（卡结构没有这个字段）。
 */
export function pythonTimelineVersion(doc) {
  if (!doc || typeof doc !== 'object') return null
  const subset = {}
  for (const key of ['duration', 'scenes', 'voice', 'subs', 'beats']) {
    if (doc[key] !== undefined) subset[key] = doc[key]
  }
  return createHash('sha256').update(pythonJson(subset), 'utf8').digest('hex').slice(0, 16)
}

export function summarize(results) {
  const bad = results.filter((item) => !item.ok)
  return {
    ok: bad.length === 0,
    results,
    message: bad.length ? bad.map((item) => `${item.id}：${item.msg}`).join('；') : undefined,
  }
}

/** 读工位版本目录里的 JSON/text（先版本目录，后项目目录）。 */
export function readOut(ctx, rel, fallback = null) {
  const inVersion = join(ctx.versionDir, rel)
  if (existsSync(inVersion)) return readJson(inVersion, fallback)
  return readJson(join(ctx.project.dir, rel), fallback)
}

export function readOutText(ctx, rel) {
  const inVersion = join(ctx.versionDir, rel)
  if (existsSync(inVersion)) return readFileSync(inVersion, 'utf8')
  const projectFile = join(ctx.project.dir, rel)
  return existsSync(projectFile) ? readFileSync(projectFile, 'utf8') : null
}

export function outExists(ctx, rel) {
  return existsSync(join(ctx.versionDir, rel)) || existsSync(join(ctx.project.dir, rel))
}

/** 上游某站产物目录（按 state 里的版本号）。 */
export function upstreamDir(ctx, stationId) {
  const version = ctx.state?.stations?.[stationId]?.version
  if (!version) return null
  const dir = join(ctx.project.dir, 'stations', stationId, version)
  return existsSync(dir) ? dir : null
}

export function upstreamFile(ctx, stationId, filename) {
  const dir = upstreamDir(ctx, stationId)
  if (!dir) return null
  const direct = join(dir, filename)
  if (existsSync(direct)) return direct
  const stack = [dir]
  while (stack.length) {
    const base = stack.pop()
    for (const entry of readdirSync(base, { withFileTypes: true })) {
      const full = join(base, entry.name)
      if (entry.isDirectory()) stack.push(full)
      else if (entry.name === filename) return full
    }
  }
  return null
}

export function upstreamJson(ctx, stationId, filename) {
  const file = upstreamFile(ctx, stationId, filename)
  return file ? readJson(file, null) : null
}

/** 上游某站状态是否通过。 */
export function upstreamPassed(ctx, stationId) {
  return ctx.state?.stations?.[stationId]?.status === 'passed'
}

/** 项目里的 stages/<stage>/<version> 目录（现有 core 版本目录）。 */
export function coreStageDir(project, stageId, rel) {
  const version = project.stage(stageId)?.version
  if (!version) return null
  return join(project.dir, 'stages', stageId, version, rel)
}

export function fileInfo(file) {
  if (!file || !existsSync(file)) return null
  const stat = statSync(file)
  return { file, size: stat.size, mtimeMs: stat.mtimeMs, isDir: stat.isDirectory() }
}

/** 工程 ? 相对路径：找 output 里的文件（给界面/链接）。 */
export function relOf(project, file) {
  return file ? file.slice(project.dir.length + 1).split('\\').join('/') : ''
}

/**
 * 时间线 scenes → [{key,start,end,silent?}]。卡结构 tl-zh.json 的 scenes 是对象 {key:[起,止]}，
 * core 老结构是数组 [{key,start,end}]；两种都认（Hark 审：S10/S11/S12 原来只认数组，卡结构下取不到任何 scene）。
 * 对象结构没有 silent 字段：voice[] 里没有该 key 的段视为静音段。
 */
export function sceneList(doc) {
  const raw = doc?.scenes
  if (Array.isArray(raw)) return raw
  if (!raw || typeof raw !== 'object') return null
  const voiced = Array.isArray(doc?.voice) ? new Set(doc.voice.map((item) => String(item?.key ?? ''))) : null
  return Object.entries(raw)
    .filter(([, span]) => Array.isArray(span) && span.length >= 2)
    .map(([key, span]) => {
      const scene = { key, start: Number(span[0]), end: Number(span[1]) }
      if (voiced && !voiced.has(key)) scene.silent = true
      return scene
    })
    .sort((a, b) => a.start - b.start)
}
