/**
 * 文案（口播稿）的读写、实时检查与版本对比。
 *
 * 版式：一个版本目录里放 `lines/<lang>.json`（每句 `{key,text,silent?}`）。
 * 保存 = 新建版本，**永不覆盖**；"当前版本"只是 project.json 里的指针。
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { checkCopy } from './stages/copy-check.js'
import { createVersion, currentVersionDir, listVersionIds } from './versions.js'
import { formatShanghaiShort } from './time.js'

/** 缺省语言。 */
export const DEFAULT_LANG = 'zh'

/**
 * 把各种输入规整成标准行结构。
 *
 * 保留可选的逐句 `rate` / `pitch`：HANDBOOK 的 lines.json 里每句可以有自己的语速/音高，
 * 配音时逐句覆盖默认值（Hark 2026-12-08 定的口径 A1），所以这里不能把它们丢掉。
 *
 * @param {unknown} raw
 * @returns {{key: string, text: string, silent: number|null, rate?: string, pitch?: string}[]}
 */
export function normalizeLines(raw) {
  if (!Array.isArray(raw)) throw new Error('文案必须是数组')
  /** @type {{key: string, text: string, silent: number|null, rate?: string, pitch?: string}[]} */
  const out = []
  raw.forEach((item, index) => {
    if (typeof item === 'string') {
      out.push({ key: `L${index + 1}`, text: item, silent: null })
      return
    }
    if (!item || typeof item !== 'object') throw new Error(`第 ${index + 1} 句格式不对`)
    const key = typeof item.key === 'string' && item.key.trim() !== '' ? item.key.trim() : `L${index + 1}`
    const text = typeof item.text === 'string' ? item.text : ''
    const silent = typeof item.silent === 'number' && item.silent > 0 ? item.silent : null
    const line = { key, text, silent }
    if (typeof item.rate === 'string' && item.rate.trim() !== '') line.rate = item.rate.trim()
    if (typeof item.pitch === 'string' && item.pitch.trim() !== '') line.pitch = item.pitch.trim()
    out.push(line)
  })
  return out
}

/**
 * 实时分析：指标 + 问题清单（不落盘，编辑器每次输入都调）。
 * @param {{key: string, text: string, silent: number|null}[]} lines
 * @param {Record<string, unknown>} [options]
 */
export function analyzeCopy(lines, options = {}) {
  const normalized = normalizeLines(lines)
  const result = checkCopy(normalized, options)
  /** @type {{key: string, level: 'error'|'warn', code: string, message: string}[]} */
  const problems = []
  for (const row of result.rows) {
    for (const problem of row.problems) {
      if (problem.includes('禁词')) {
        problems.push({ key: row.key, level: 'error', code: 'banned', message: problem })
      } else if (problem.includes('含数字')) {
        problems.push({ key: row.key, level: 'warn', code: 'number', message: problem })
      } else if (problem.includes('偏长')) {
        problems.push({ key: row.key, level: 'warn', code: 'long-line', message: problem })
      } else {
        problems.push({ key: row.key, level: 'warn', code: 'style', message: problem })
      }
    }
  }
  const metrics = {
    chars: result.totals.chars,
    lines: result.totals.spokenLines,
    silentLines: normalized.filter((line) => typeof line.silent === 'number' && line.silent > 0).length,
    spokenSeconds: result.totals.spokenSeconds,
    demoActions: result.totals.demoActions,
    demoSec: result.options.demoSec,
    estimatedSeconds: result.totals.estimatedSeconds,
    maxSec: result.options.maxSec,
    maxChars: result.options.maxChars,
    ok: result.ok,
    overChars: result.totals.overChars,
    overSeconds: result.totals.overSeconds,
  }
  return { metrics, problems }
}

/**
 * 读当前版本的文案。
 * @param {import('./project.js').Project} project
 * @param {{lang?: string}} [options]
 */
export function readCopy(project, options = {}) {
  const lang = options.lang ?? DEFAULT_LANG
  const dir = currentVersionDir(project, 'copy')
  if (!dir) {
    return { version: null, lang, lines: [], metrics: analyzeCopy([]).metrics, problems: [] }
  }
  const file = join(dir, 'lines', `${lang}.json`)
  const raw = readJson(file, null) ?? readJson(join(dir, 'lines', 'zh.json'), null) ?? []
  const lines = normalizeLines(raw)
  const { metrics, problems } = analyzeCopy(lines)
  return { version: project.stage('copy').version, lang, lines, metrics, problems }
}

/**
 * 从任意文件导入成新版本（给"补登别人写的稿"用）。
 * @param {import('./project.js').Project} project
 * @param {{key: string, text: string, silent?: number|null}[]} lines
 * @param {{note?: string, lang?: string}} [options]
 */
export async function saveCopy(project, lines, options = {}) {
  const normalized = normalizeLines(lines)
  const lang = options.lang ?? DEFAULT_LANG
  const version = await createVersion(
    project,
    'copy',
    (dir) => {
      writeJson(join(dir, 'lines', `${lang}.json`), normalized)
    },
    { note: options.note ?? '保存文案新版本' },
  )
  // 文案是确认点（Hark 2026-12-08 #5）：
  //  - 未定稿：有内容 → 进入"待确认"
  //  - 已定稿后被改：**退回"待确认"**，并把下游（配音/时间线/混音/成片/质检/合成）标"过期"
  if (project.stage('copy').state === 'done') {
    project.setStage('copy', { state: 'needs_review', lastError: null })
    project.markStale(['voice', 'timeline', 'mix', 'render', 'qc', 'contact-sheet', 'compose'], {
      reason: `文案已改（${version.id}），需要重新通过并重配`,
      since: version.id,
    })
  } else if (options.review) {
    // AI 写的（对话坞第一版/补丁）：只进「待开哥确认」，口播定稿只认人点（Hark 2026-12-09）
    project.setStage('copy', { state: 'needs_review', lastError: null })
  } else {
    project.completeStage('copy')
  }
  project.recordHistory({
    action: 'run',
    stage: 'copy',
    version: version.id,
    note: options.note ?? `写入 ${normalized.filter((line) => line.silent === null).length} 句`,
  })
  project.save()
  return { version: version.id, dir: version.dir, lines: normalized, ...analyzeCopy(normalized) }
}

/**
 * 版本列表（带每版摘要，供界面下拉与对比）。
 * @param {import('./project.js').Project} project
 */
export function listCopyVersions(project) {
  const record = project.stage('copy')
  const metas = Array.isArray(record.versions) ? record.versions : []
  return listVersionIds(project, 'copy')
    .map((id) => {
      const dir = join(project.dir, 'stages', 'copy', id)
      const raw = readJson(join(dir, 'lines', `${DEFAULT_LANG}.json`), null) ?? []
      let lines = []
      try {
        lines = normalizeLines(raw)
      } catch {
        lines = []
      }
      const { metrics } = analyzeCopy(lines)
      const meta = metas.find((item) => item.id === id) ?? null
      return {
        id,
        current: record.version === id,
        createdAtLabel: meta?.createdAt ? formatShanghaiShort(meta.createdAt) : '',
        chars: metrics.chars,
        lines: metrics.lines,
        ok: metrics.ok,
        note: meta?.note ?? '',
      }
    })
    .reverse()
}

/**
 * 读指定版本的文案（历史只读用；不改变"当前版本"指针）。
 * @param {import('./project.js').Project} project
 * @param {string} versionId
 * @param {{lang?: string}} [options]
 */
export function readCopyVersion(project, versionId, options = {}) {
  const lang = options.lang ?? DEFAULT_LANG
  const ids = listVersionIds(project, 'copy')
  if (!ids.includes(versionId)) throw new Error(`没有这个文案版本：${versionId}`)
  const file = join(project.dir, 'stages', 'copy', versionId, 'lines', `${lang}.json`)
  const raw = readJson(file, null) ?? readJson(join(project.dir, 'stages', 'copy', versionId, 'lines', 'zh.json'), null) ?? []
  const lines = normalizeLines(raw)
  const { metrics, problems } = analyzeCopy(lines)
  return { version: versionId, lang, lines, metrics, problems }
}

/**
 * 逐句对比两个版本。
 * @param {import('./project.js').Project} project
 * @param {string} fromId
 * @param {string} toId
 */
export function diffCopyVersions(project, fromId, toId) {
  const read = (id) => {
    const file = join(project.dir, 'stages', 'copy', id, 'lines', `${DEFAULT_LANG}.json`)
    try {
      return normalizeLines(JSON.parse(readFileSync(file, 'utf8')))
    } catch {
      throw new Error(`读不到版本 ${id} 的文案`)
    }
  }
  const from = read(fromId)
  const to = read(toId)
  /** @type {Map<string, string>} */
  const fromMap = new Map(from.map((line) => [line.key, line.text]))
  /** @type {Map<string, string>} */
  const toMap = new Map(to.map((line) => [line.key, line.text]))
  /** @type {{id: string, key: string, order: number}[]} */
  const keys = []
  to.forEach((line, index) => keys.push({ id: line.key, key: line.key, order: index }))
  from.forEach((line, index) => {
    if (!toMap.has(line.key)) keys.push({ id: line.key, key: line.key, order: to.length + index })
  })

  /** @type {{key: string, from: string|null, to: string|null, change: 'same'|'changed'|'added'|'removed'}[]} */
  const rows = keys.map(({ key }) => {
    const before = fromMap.get(key) ?? null
    const after = toMap.get(key) ?? null
    let change = 'same'
    if (before === null && after !== null) change = 'added'
    else if (before !== null && after === null) change = 'removed'
    else if (before !== after) change = 'changed'
    return { key, from: before, to: after, change }
  })

  const summary = {
    total: rows.length,
    changed: rows.filter((row) => row.change === 'changed').length,
    added: rows.filter((row) => row.change === 'added').length,
    removed: rows.filter((row) => row.change === 'removed').length,
    same: rows.filter((row) => row.change === 'same').length,
  }
  return { from: fromId, to: toId, rows, summary }
}

/**
 * 把模型输出的「1. 口播句」文本转成可保存的 lines（保留原 key 顺序，尽可能对应旧 key）。
 * @param {string} text
 * @param {{key: string}[]} [existing]
 */
export function modelTextToLines(text, existing = []) {
  const parsed = []
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const match = /^\s*(\d{1,3})\s*[.、)]\s*(.+)$/.exec(raw)
    if (match) parsed.push(match[2].trim())
  }
  return parsed.map((value, index) => ({
    key: existing[index]?.key ?? `L${index + 1}`,
    text: value,
    silent: null,
  }))
}
