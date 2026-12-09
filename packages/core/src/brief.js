/**
 * 选题三件套（阶段 1）。HANDBOOK 阶段 1 的 brief.md 契约的唯一实现。
 *
 * 三个必须问清的东西（EP.01/EP.02 都因为受众后改导致整稿重写）：
 *   1. 受众处在哪个阶段  2. 核心论点一句话  3. 开场钩子（≤3 秒能说完）
 * 外加：片尾挂哪个 App、结构、资料与出处。
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { writeText } from './atomic.js'
import { formatShanghaiFull, isoShanghai } from './time.js'
import { createVersion } from './versions.js'

export const EMPTY = '待补充'

/** brief 的字段顺序，CLI / UI / Markdown 三处共用。 */
export const BRIEF_FIELDS = Object.freeze([
  { key: 'audience', label: '受众', hint: '越具体越好，例如「练托马斯总找不到腰的初学者」' },
  { key: 'thesis', label: '核心论点', hint: '一句话，能被片子证明' },
  { key: 'hook', label: '钩子', hint: '开头 3 秒说什么，≤3 秒能说完' },
  { key: 'app', label: '片尾 App', hint: '图标 / 名称 / 商店' },
  { key: 'structure', label: '结构', hint: '钩子 → 怎么做 → 为什么 → 用在哪些动作 → 要点 → 收尾' },
  { key: 'research', label: '资料与出处', hint: '每条都要带来源；没有就写「无」' },
])

const DEFAULT_STRUCTURE =
  '钩子 → 怎么做 → 为什么（专业概念 + 大白话）→ 用在哪些 breaking 动作 → 要点/练法 → 收尾'

/**
 * 渲染 brief.md。字段缺省写「待补充」，绝不假装填过。
 * @param {object} fields
 * @param {string} fields.episode
 * @param {string} fields.title
 * @param {string} [fields.audience]
 * @param {string} [fields.thesis]
 * @param {string} [fields.hook]
 * @param {string} [fields.app]
 * @param {string} [fields.structure]
 * @param {string} [fields.research]
 * @param {string} [fields.status]
 * @param {string} [fields.generator] 生成方式（auto-draft / manual）
 */
export function renderBrief(fields) {
  const value = (key, fallback = EMPTY) => {
    const raw = fields[key]
    return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : fallback
  }
  const episode = value('episode', 'EP.NN')
  const title = value('title', '（未命名）')
  const checks = checklist(fields)
  return [
    `# ${episode} ${title}`,
    '',
    `- 受众：${value('audience')}`,
    `- 核心论点：${value('thesis')}`,
    `- 钩子：${value('hook')}`,
    `- 片尾 App：${value('app')}`,
    `- 结构（开哥给的或我提议的）：${value('structure', DEFAULT_STRUCTURE)}`,
    `- 资料与出处：${value('research')}`,
    `- 状态：${value('status', '待开哥确认')}（${formatShanghaiFull()}）`,
    fields.generator ? `- 生成方式：${fields.generator}` : null,
    '',
    '## 验收清单',
    '',
    `- [${checks.audience ? 'x' : ' '}] 受众具体到阶段`,
    `- [${checks.thesis ? 'x' : ' '}] 论点一句话`,
    `- [${checks.hook ? 'x' : ' '}] 钩子 ≤ 3 秒能说完`,
    `- [${checks.app ? 'x' : ' '}] 片尾 App 确定`,
    `- [${checks.research ? 'x' : ' '}] 资料都有出处`,
    '',
  ]
    .filter((line) => line !== null)
    .join('\n')
}

/**
 * 自动验收：哪些字段已经填了。
 * @param {object} fields
 */
export function checklist(fields) {
  const filled = (key) => typeof fields[key] === 'string' && fields[key].trim() !== ''
  return {
    audience: filled('audience'),
    thesis: filled('thesis'),
    hook: filled('hook'),
    app: filled('app'),
    research: filled('research'),
    all: ['audience', 'thesis', 'hook', 'app', 'research'].every(filled),
  }
}

/**
 * 解析 brief.md 回字段（看板/编辑器用）。只认 `- 键：值` 这一层，不追求通用 Markdown。
 * @param {string} markdown
 */
export function parseBrief(markdown) {
  /** @type {Record<string,string>} */
  const out = {}
  const fieldMap = {
    受众: 'audience',
    核心论点: 'thesis',
    钩子: 'hook',
    '片尾 App': 'app',
    结构: 'structure',
    资料与出处: 'research',
    状态: 'status',
  }
  for (const line of String(markdown ?? '').split(/\r?\n/)) {
    const match = /^-\s*([^：:]+)[：:]\s*(.*)$/.exec(line.trim())
    if (!match) continue
    const key = fieldMap[match[1].trim()]
    if (key) out[key] = match[2].trim()
  }
  return out
}

/**
 * 写入一个 brief 版本，并把阶段状态推到「待开哥确认」。
 * @param {import('./project.js').Project} project
 * @param {object} fields 见 renderBrief
 * @param {{note?: string, generator?: string}} [options]
 */
export async function writeBrief(project, fields, options = {}) {
  const text = (key) => (typeof fields?.[key] === 'string' ? fields[key].trim() : '')
  // 选题卡（对话坞 vwb-card）用 claim，旧向导用 thesis：两种都认
  const merged = { ...fields }
  if (!text('thesis') && text('claim')) merged.thesis = text('claim')
  if (!text('title')) delete merged.title
  const markdown = renderBrief({
    episode: project.data.episode ?? fields.episode,
    title: project.data.title,
    ...merged,
    generator: options.generator ?? fields.generator,
  })
  // brief.json：① 选题画布（core/chat.js topicRefs）按字段读这一份
  const json = {
    title: text('title') || project.data.title || '',
    audience: text('audience'),
    hook: text('hook'),
    claim: text('claim') || text('thesis'),
    structure: text('structure'),
    app: text('app'),
    style: text('style'),
  }
  const version = await createVersion(
    project,
    'brief',
    (dir) => {
      writeText(join(dir, 'brief.md'), markdown)
      writeText(join(dir, 'brief.json'), `${JSON.stringify(json, null, 2)}\n`)
    },
    { note: options.note ?? '写入选题三件套' },
  )
  project.completeStage('brief')
  project.save()
  return { version: version.id, dir: version.dir, markdown, checks: checklist(fields) }
}

/**
 * 从 TEMPLATE 的 episode.json + 已播种的文案，自动起草一份 brief。
 *
 * 只填**能从现有材料确定**的东西（期号/标题/钩子/片尾 App/结构），
 * 受众与资料出处留「待补充」——这两个只有开哥能给，不能编。
 *
 * @param {{templateDir: string, lines?: {key: string, text: string}[]}} input
 */
export function deriveBriefFromTemplate({ templateDir, lines = [] }) {
  /** @type {any} */
  let episodeJson = {}
  try {
    episodeJson = JSON.parse(readFileSync(join(templateDir, 'src', 'episode.json'), 'utf8'))
  } catch {
    /* 模板没有 episode.json 就只用文案 */
  }
  const app = episodeJson?.app
    ? `${episodeJson.app.name}${episodeJson.app.sub ? `（${episodeJson.app.sub}）` : ''}`
    : ''
  const hookLine = lines.find((line) => typeof line.text === 'string' && line.text.trim() !== '')
  const hook = hookLine ? cleanCopy(hookLine.text).slice(0, 60) : ''
  return {
    episode: episodeJson.ep ?? '',
    title: episodeJson.title ?? '',
    audience: '',
    thesis: '',
    hook,
    app,
    structure: episodeJson.sections && Object.keys(episodeJson.sections).length
      ? Object.keys(episodeJson.sections).join(' → ')
      : DEFAULT_STRUCTURE,
    research: '',
    status: '待开哥确认',
    generator: '自动草稿（来自 TEMPLATE/episode.json + 文案首句；受众与资料出处置空，请开哥补）',
  }
}

/**
 * 把文案行里的字幕切点/画面节拍标记去掉，得到可以直接读的一句话。
 * @param {string} text
 */
export function cleanCopy(text) {
  return String(text ?? '')
    .replace(/[|^]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** brief 的 Markdown 报告头（供 CLI/UI 显示时用）。 */
export function briefHeader(fields) {
  return `选题三件套 · ${fields.episode ?? ''} ${fields.title ?? ''}（${isoShanghai()}）`
}
