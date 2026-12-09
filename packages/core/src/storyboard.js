/**
 * 分镜表的解析、渲染与版本化。
 *
 * 同时兼容两种表头：
 *  1. TEMPLATE 的「# | 时间 (s) | 口播 | 画面（全部连续动画） | 槽位 / 素材 | 状态」
 *  2. 工作台自己的「场景 | 口播 | 画面 | 素材 | 时长（秒）」
 * 这样从模板播种过来的分镜能直接进编辑器，而不是变成一堆看不懂的文本。
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { writeText, readJson as readJsonFile } from './atomic.js'
import { createVersion, currentVersionDir, listVersionIds } from './versions.js'
import { formatShanghaiShort } from './time.js'

/**
 * @typedef {object} StoryboardRow
 * @property {number} index
 * @property {string} scene   场景 / key
 * @property {string} copy    对应口播
 * @property {string} picture 画面
 * @property {string} asset   素材 id（空 = 缺素材）
 * @property {number} seconds 时长（秒）
 * @property {string} [intent] 大致意图提示（hook/demo/compare/points/outro，可空；只给成片导演参考，不绑定）
 * @property {string} [notes]  开哥批注（想要的特效/细节；不是关卡内容，改了只让成片导演过期）
 */

export const SHOT_INTENTS = Object.freeze(['hook', 'demo', 'compare', 'points', 'outro'])
export const INTENT_LABELS = Object.freeze({ hook: '开场抓眼', demo: '动作演示', compare: '对比/原因', points: '要点', outro: '收尾' })

const COLUMN_HINTS = Object.freeze({
  index: ['#', '序', 'no'],
  scene: ['场景', 'key', '槽位名'],
  time: ['时间', 'time'],
  seconds: ['时长', '秒', 'seconds'],
  copy: ['口播', '台词', 'copy'],
  picture: ['画面', 'picture', 'visual'],
  asset: ['素材', '槽位', 'asset', '资源'],
  status: ['状态', 'status'],
})

/**
 * 解析 Markdown 分镜表。
 * @param {string} markdown
 * @returns {StoryboardRow[]}
 */
export function parseStoryboardMarkdown(markdown) {
  const lines = String(markdown ?? '').split(/\r?\n/)
  /** @type {string[] | null} */
  let header = null
  /** @type {Record<string, number>} */
  let columnOf = {}
  /** @type {StoryboardRow[]} */
  const rows = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('|')) {
      if (header && rows.length > 0 && trimmed === '') continue
      continue
    }
    const cells = splitRow(trimmed)
    if (!header) {
      // 跳过表头分隔行
      if (cells.every((cell) => /^:?-{2,}:?$/.test(cell) || cell === '')) continue
      header = cells
      columnOf = mapColumns(cells)
      continue
    }
    if (cells.every((cell) => /^:?-{2,}:?$/.test(cell) || cell === '')) continue

    const get = (name) => {
      const index = columnOf[name]
      return index === undefined ? '' : (cells[index] ?? '').trim()
    }

    const rawIndex = get('index')
    const sceneFromIndex = /^\d+\s+(.+)$/.exec(rawIndex)?.[1] ?? ''
    const sceneWord = /^[a-z][a-z0-9_-]{0,23}$/i.test(rawIndex) ? rawIndex.toLowerCase() : ''
    const scene = get('scene') || sceneFromIndex || sceneWord || `scene-${rows.length + 1}`
    const secondsCell = get('seconds')
    const timeCell = get('time')
    const seconds = secondsCell !== '' ? toNumber(secondsCell) : parseTimeRange(timeCell)

    const assetCell = get('asset')
    const statusCell = get('status')
    const asset = extractAssetId(assetCell) || (statusCell.includes('现成') ? '现成素材' : '')

    rows.push({
      index: rows.length + 1,
      scene,
      copy: get('copy'),
      picture: get('picture'),
      asset,
      seconds: seconds || 0,
    })
  }
  return rows
}

/**
 * 渲染回 Markdown（保存版本时同时写一份人可读的 md）。
 * @param {StoryboardRow[]} rows
 * @param {{title?: string}} [meta]
 */
export function renderStoryboardMarkdown(rows, meta = {}) {
  const head = [
    `# ${meta.title ?? '分镜素材表'}`,
    '',
    `> 由工作台生成于 ${formatShanghaiShort()}；改这份表请用工作台的分镜页，手改不会同步回 JSON。`,
    '',
    '| # | 场景 | 口播 | 画面 | 素材 | 时长（秒） |',
    '|---|---|---|---|---|---|',
  ]
  const body = rows.map((row, index) => {
    const cells = [
      String(index + 1),
      row.scene,
      row.copy,
      row.picture,
      row.asset,
      row.seconds ? String(row.seconds) : '',
    ].map(escapeCell)
    return `| ${cells.join(' | ')} |`
  })
  return `${[...head, ...body, ''].join('\n')}`
}

/**
 * 分析：缺素材的行、总时长。
 * @param {StoryboardRow[]} rows
 */
export function analyzeStoryboard(rows) {
  const normalized = normalizeRows(rows)
  const missingAssets = normalized
    .filter((row) => row.asset.trim() === '')
    .map((row) => `第 ${row.index} 行（${row.scene || '未命名'}）`)
  const totalSeconds = Math.round(normalized.reduce((sum, row) => sum + (Number(row.seconds) || 0), 0) * 100) / 100
  return { rows: normalized, missingAssets, totalSeconds, missingCount: missingAssets.length }
}

/**
 * 规整行：补 index、数字字段收敛、字符串去空白。
 * @param {unknown[]} rows
 */
export function normalizeRows(rows) {
  if (!Array.isArray(rows)) throw new Error('分镜必须是数组')
  return rows.map((row, index) => {
    const source = /** @type {any} */ (row ?? {})
    const seconds = Number(source.seconds)
    return {
      index: index + 1,
      scene: String(source.scene ?? '').trim(),
      copy: String(source.copy ?? '').trim(),
      picture: String(source.picture ?? '').trim(),
      asset: String(source.asset ?? '').trim(),
      seconds: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 100) / 100 : 0,
      // 可选字段：只在有值时出现（旧数据/旧测试的行形状不变）
      ...(SHOT_INTENTS.includes(String(source.intent ?? '').trim()) ? { intent: String(source.intent).trim() } : {}),
      ...(String(source.notes ?? '').trim() ? { notes: String(source.notes).replace(/\r\n/g, '\n').trim().slice(0, 1000) } : {}),
    }
  })
}

/**
 * 读当前版本的分镜：优先 storyboard.json，其次解析 storyboard.md。
 * @param {import('./project.js').Project} project
 */
export function readStoryboard(project) {
  const dir = currentVersionDir(project, 'storyboard')
  if (!dir) {
    const empty = analyzeStoryboard([])
    return { version: null, ...empty }
  }
  const jsonFile = join(dir, 'storyboard.json')
  /** @type {StoryboardRow[]} */
  let rows = []
  if (existsSync(jsonFile)) {
    try {
      rows = normalizeRows(JSON.parse(readFileSync(jsonFile, 'utf8')))
    } catch {
      rows = []
    }
  } else {
    const mdFile = join(dir, 'storyboard.md')
    if (existsSync(mdFile)) rows = parseStoryboardMarkdown(readFileSync(mdFile, 'utf8'))
  }
  return { version: project.stage('storyboard').version, ...analyzeStoryboard(rows) }
}

/**
 * 读指定版本的分镜（历史只读用）。
 * @param {import('./project.js').Project} project
 * @param {string} versionId
 */
export function readStoryboardVersion(project, versionId) {
  const ids = listVersionIds(project, 'storyboard')
  if (!ids.includes(versionId)) throw new Error(`没有这个分镜版本：${versionId}`)
  const dir = join(project.dir, 'stages', 'storyboard', versionId)
  /** @type {StoryboardRow[]} */
  let rows = []
  const jsonFile = join(dir, 'storyboard.json')
  if (existsSync(jsonFile)) {
    try {
      rows = normalizeRows(JSON.parse(readFileSync(jsonFile, 'utf8')))
    } catch {
      rows = []
    }
  } else {
    const mdFile = join(dir, 'storyboard.md')
    if (existsSync(mdFile)) rows = parseStoryboardMarkdown(readFileSync(mdFile, 'utf8'))
  }
  return { version: versionId, ...analyzeStoryboard(rows) }
}

/**
 * 保存成新版本（同时写 json 与 md）。
 * @param {import('./project.js').Project} project
 * @param {StoryboardRow[]} rows
 * @param {{note?: string, title?: string}} [options]
 */
export async function saveStoryboard(project, rows, options = {}) {
  const analysis = analyzeStoryboard(rows)
  const wasLocked = project.stage('storyboard')?.state === 'done'
  const version = await createVersion(
    project,
    'storyboard',
    (dir) => {
      writeText(join(dir, 'storyboard.json'), `${JSON.stringify(analysis.rows, null, 2)}\n`)
      writeText(join(dir, 'storyboard.md'), renderStoryboardMarkdown(analysis.rows, { title: options.title }))
    },
    { note: options.note ?? '保存分镜新版本' },
  )
  // 分镜表**不是确认点**：保存即视为完成（缺素材由界面红条与检查兜，
  // 不需要开哥逐次点头；否则会出现"待确认但没有按钮"的死角）。
  if (options.review) {
    // AI 写的（对话坞第一版/补丁）：只进「待开哥确认」，分镜定稿只认人点（Hark 2026-12-09）
    project.setStage('storyboard', { state: 'needs_review', lastError: null })
  } else if (wasLocked && !options.keepGate) {
    // 定稿后人工改分镜存新版（Hark 2026-12-09 开哥 C）：撤回定稿 → 待确认，画面草稿样帧标过期，需要重新点定稿
    project.setStage('storyboard', { state: 'needs_review', lastError: null })
    const frames = join(project.dir, 'assets', 'frames')
    const keys = existsSync(frames) ? readdirSync(frames).filter((n) => /-draft\.png$/.test(n)).map((n) => n.replace(/-draft\.png$/, '')).sort() : []
    project.data.templateStale = { templateId: project.data.templateId || 'breaking-science', at: new Date().toISOString(), keys, reason: 'storyboard-edited' }
    project.recordHistory({ action: 'gate', stage: 'storyboard', note: '定稿后改分镜：撤回定稿，回到待确认' })
  } else if (project.stage('storyboard').state !== 'done') {
    project.completeStage('storyboard')
  }
  project.recordHistory({
    action: 'run',
    stage: 'storyboard',
    version: version.id,
    note: options.note ?? `写入 ${analysis.rows.length} 行`,
  })
  project.save()
  return { version: version.id, dir: version.dir, ...analysis }
}

/**
 * 分镜版本列表。
 * @param {import('./project.js').Project} project
 */
export function listStoryboardVersions(project) {
  const record = project.stage('storyboard')
  const metas = Array.isArray(record.versions) ? record.versions : []
  return listVersionIds(project, 'storyboard')
    .map((id) => {
      const dir = join(project.dir, 'stages', 'storyboard', id)
      let rows = []
      const jsonFile = join(dir, 'storyboard.json')
      const mdFile = join(dir, 'storyboard.md')
      try {
        if (existsSync(jsonFile)) rows = normalizeRows(JSON.parse(readFileSync(jsonFile, 'utf8')))
        else if (existsSync(mdFile)) rows = parseStoryboardMarkdown(readFileSync(mdFile, 'utf8'))
      } catch {
        rows = []
      }
      const analysis = analyzeStoryboard(rows)
      const meta = metas.find((item) => item.id === id) ?? null
      return {
        id,
        current: record.version === id,
        createdAtLabel: meta?.createdAt ? formatShanghaiShort(meta.createdAt) : '',
        rows: analysis.rows.length,
        seconds: analysis.totalSeconds,
        missing: analysis.missingCount,
        note: meta?.note ?? '',
      }
    })
    .reverse()
}

/** 把模型输出的 Markdown 表转成行。 */
export function modelTableToRows(text) {
  return parseStoryboardMarkdown(text)
}

// ── 内部 ──────────────────────────────────────────────────────────────────

function splitRow(line) {
  return line
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

function mapColumns(header) {
  /** @type {Record<string, number>} */
  const map = {}
  header.forEach((raw, index) => {
    const cell = raw.toLowerCase()
    for (const [name, hints] of Object.entries(COLUMN_HINTS)) {
      if (map[name] !== undefined) continue
      if (hints.some((hint) => cell.includes(hint.toLowerCase()))) {
        map[name] = index
        break
      }
    }
  })
  return map
}

function toNumber(value) {
  const match = /-?\d+(?:\.\d+)?/.exec(String(value))
  return match ? Number(match[0]) : 0
}

function parseTimeRange(value) {
  const numbers = [...String(value).matchAll(/(\d+(?:\.\d+)?)/g)].map((match) => Number(match[1]))
  if (numbers.length === 0) return 0
  if (numbers.length === 1) return numbers[0]
  // 只取前两个数字算区间：中文/英文双时长那种行（"zh 50.08–57.05 / en 46.04–52.77"）
  // 后面的数字属于另一个语言的区间，拿最后一个减第一个会得到负数。
  return Math.round(Math.max(0, numbers[1] - numbers[0]) * 100) / 100
}

function extractAssetId(value) {
  const text = String(value ?? '')
  if (text === '') return ''
  // 1) 反引号里的 id 最可信（模板里常写成「可选替换槽：`hook-handstand`」）
  const code = /`([^`]+)`/.exec(text)
  if (code) return code[1].trim()
  // 2) 否则取第一段，并去掉「现成：」前缀与后面紧跟的说明（如 af-q34（带 keypoints））
  const first = text.split(/[，,；;、\s]/).find((part) => part.trim() !== '')
  if (!first) return ''
  return first
    .replace(/^现成[:：]?/, '')
    .split(/[（(]/)[0]
    .trim()
    .slice(0, 60)
}

function escapeCell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}


/**
 * 改某镜的批注 / 意图提示（不出新版本、不动关卡）：直接改当前版本 storyboard.json 里那一行；
 * 改了让成片导演过期（data.directorStale），⑤页提示「有新批注，建议重新导演」。
 * @param {import('./project.js').Project} project
 * @param {string} key 镜 key（scene）
 * @param {{notes?: string, intent?: string}} patch
 */
export function updateShotHints(project, key, patch = {}) {
  const dir = currentVersionDir(project, 'storyboard')
  if (!dir) throw new Error('还没有分镜')
  const file = join(dir, 'storyboard.json')
  let rows
  if (existsSync(file)) rows = normalizeRows(readJsonFile(file, []))
  else rows = existsSync(join(dir, 'storyboard.md')) ? parseStoryboardMarkdown(readFileSync(join(dir, 'storyboard.md'), 'utf8')) : []
  const row = rows.find((r) => r.scene === key)
  if (!row) throw new Error(`分镜里没有镜 ${key}`)
  const before = { notes: row.notes ?? '', intent: row.intent ?? '' }
  if (patch.notes !== undefined) row.notes = String(patch.notes ?? '')
  if (patch.intent !== undefined) row.intent = String(patch.intent ?? '')
  const next = normalizeRows(rows)
  writeText(file, `${JSON.stringify(next, null, 2)}\n`)
  const after = next.find((r) => r.scene === key) ?? {}
  const changed = (after.notes ?? '') !== before.notes || (after.intent ?? '') !== before.intent
  if (changed) {
    const stale = project.data.directorStale && Array.isArray(project.data.directorStale.keys) ? project.data.directorStale : { keys: [] }
    if (!stale.keys.includes(key)) stale.keys.push(key)
    stale.at = new Date().toISOString()
    stale.reason = (after.notes ?? '') !== before.notes ? 'notes' : 'intent'
    project.data.directorStale = stale
    project.recordHistory({ action: 'note', stage: 'storyboard', note: `批注/意图：${key}${(after.notes ?? '') !== before.notes ? '（批注已改）' : ''}` })
    project.save()
  }
  return { key, notes: after.notes ?? '', intent: after.intent ?? '', changed, directorStale: project.data.directorStale ?? null }
}
