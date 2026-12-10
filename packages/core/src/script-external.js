/**
 * ② 口播稿 · 外部生成（开哥 2026-12-10）：
 *  - 点「外部生成说明」→ 新建一个带时间的文件夹 <项目>/script/external/<id>/，写入 说明.md；
 *    说明里带已定的选题卡、口播规则、输出格式，只让外部 AI 把稿子写进这个文件夹的 口播稿.json；
 *  - 界面「刷新」扫所有外部文件夹，解析、检查；开哥点「用这一版」→ 存成口播稿的新版本（不覆盖任何已有版本）。
 *  - 每次生成一个文件夹，互不覆盖；导入记录写在该文件夹的 .imported.json。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { ensureDir, readJson, writeJson, writeText } from './atomic.js'
import { analyzeCopy, normalizeLines, saveCopy } from './copy.js'

const STYLE_FILE = new URL('../prompts/style.md', import.meta.url)
const SCRIPT_SKILL = new URL('../prompts/skills/script.md', import.meta.url)
export const SCRIPT_EXTERNAL_FILE = '口播稿.json'
const BRIEF_FILE = '说明.md'
const FIELD_LABEL = { title: '标题', audience: '受众', hook: '钩子', claim: '论点', structure: '结构', app: '片尾 App', style: '语言风格' }

export function scriptExternalRoot(project) {
  return join(project.dir, 'script', 'external')
}

function readBrief(project) {
  const version = project.stage('brief')?.version
  return version ? readJson(join(project.dir, 'stages', 'brief', version, 'brief.json'), null) : null
}

function fieldText(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(fieldText).filter(Boolean).join('、')
  if (typeof value === 'object') return [value.name, value.feature].map(fieldText).filter(Boolean).join('：')
  return String(value)
}

/** 从口播技能里只取外部 AI 用得上的段（时长、节拍标记），不带补丁/关卡那些对话坞专用规则。 */
function skillSections(text) {
  const parts = String(text).split(/\n(?=## )/)
  return parts.filter((part) => /^## (写得顺|时长)/.test(part)).join('\n\n').trim()
}

function readText(url) {
  return existsSync(url) ? readFileSync(url, 'utf8') : ''
}

function newId(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  // 上海时间命名，开哥看得懂
  const t = new Date(now.getTime() + 8 * 3600_000)
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}-${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}${pad(t.getUTCSeconds())}`
}

/** 拼外部生成说明全文（不落盘）。 */
export function renderScriptExternalBrief(project, dirAbs) {
  const brief = readBrief(project) ?? {}
  const card = Object.entries(FIELD_LABEL)
    .map(([key, label]) => [label, fieldText(brief[key]).trim()])
    .filter(([, value]) => value !== '')
    .map(([label, value]) => `- ${label}：${value}`)
    .join('\n')
  const target = join(dirAbs, SCRIPT_EXTERNAL_FILE)
  return [
    `# 口播稿外部生成说明 · ${project.data.episode ?? ''} ${project.data.title ?? ''}`.trim(),
    '',
    '请按下面已定的选题卡，写一版可以直接配音的竖屏短视频口播稿。',
    '',
    '## 已定的选题卡（照这个写，钩子和结构顺序不要改）',
    card || '- （选题卡为空）',
    '',
    '## 口播规则',
    readText(STYLE_FILE).trim(),
    '',
    skillSections(readText(SCRIPT_SKILL)),
    '',
    '## 输出（必须照做）',
    `把稿子写成一个 UTF-8 的 JSON 文件，保存到：\n${target}`,
    '只写这一个文件，不要改这个文件夹以外的任何东西。文件内容是一个数组，每段一项，按播出顺序：',
    '```json',
    '[',
    '  {"key":"hook","text":"开口第一句，接着说下去。"},',
    '  {"key":"cause","text":"……"},',
    '  {"key":"ex1","text":"……"},',
    '  {"key":"tag","text":"","silent":2.6}',
    ']',
    '```',
    '- key 用英文字母数字（hook、cause、ex1、ex2、outro…），不重复；最后一项固定是 tag（text 空、silent 2.6）。',
    '- **text 就写正常说话的句子，用正常标点，不要加 `|` `^` 这类标记**（字幕切点工作台导入时按标点自动切，画面节拍到分镜再定）。先保证一口气念下来顺、像人说话。',
    '- 篇幅：全稿 280–340 字（约 60–75 秒），宁短勿满；一段最多一个专业词，并紧跟一句大白话。',
    '- 每个动作段的写法别套同一个模板（不要每段都「别……那是……对的是……」），错误示范最多挑一个最常见的说。',
    '- 不要在 JSON 里加注释。',
    '',
  ].join('\n')
}

/** 新建一个外部生成文件夹 + 说明.md，返回说明全文（界面复制用）。每次都是新文件夹，不覆盖。 */
export function createScriptExternal(project, { now = new Date() } = {}) {
  const root = scriptExternalRoot(project)
  ensureDir(root)
  let id = newId(now)
  let n = 1
  while (existsSync(join(root, id))) id = `${newId(now)}-${++n}`
  const dir = join(root, id)
  ensureDir(dir)
  const text = renderScriptExternalBrief(project, dir)
  writeText(join(dir, BRIEF_FILE), text)
  return { id, dirAbs: dir, fileAbs: join(dir, SCRIPT_EXTERNAL_FILE), text }
}

/** 没打 `|` 的段，按标点自动切字幕块（标点后切，段尾不切）。已打过标记的段原样保留。 */
export function autoBeats(text) {
  const raw = String(text ?? '')
  if (raw.trim() === '' || /[|^]/.test(raw)) return raw
  return raw.replace(/([，。？！；：,?!;])(?=\S)/g, '$1|').replace(/\|+$/, '')
}

/** 解析外部稿：优先 JSON 数组；退回「key: 文本」逐行。 */
export function parseExternalScript(raw) {
  return parseExternalScriptRaw(raw).map((line) => ({ ...line, text: autoBeats(line.text) }))
}

function parseExternalScriptRaw(raw) {
  const text = String(raw ?? '').replace(/^\uFEFF/, '').trim()
  if (text === '') throw new Error('文件是空的')
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text)
  const body = fenced ? fenced[1].trim() : text
  if (body.startsWith('[')) {
    const data = JSON.parse(body)
    return normalizeLines(data)
  }
  if (body.startsWith('{')) {
    const data = JSON.parse(body)
    if (Array.isArray(data?.lines)) return normalizeLines(data.lines)
    throw new Error('JSON 里没有段落数组')
  }
  const lines = []
  for (const row of body.split(/\r?\n/)) {
    const m = /^\s*([A-Za-z][\w-]{0,23})\s*[:：]\s*(.*)$/.exec(row)
    if (m) lines.push(m[1] === 'tag' && m[2].trim() === '' ? { key: 'tag', text: '', silent: 2.6 } : { key: m[1], text: m[2].trim() })
  }
  if (lines.length === 0) throw new Error('认不出段落（要 JSON 数组，或每行「key: 文本」）')
  return normalizeLines(lines)
}

/** 扫所有外部生成文件夹（新的在前）。 */
export function scanScriptExternal(project) {
  const root = scriptExternalRoot(project)
  if (!existsSync(root)) return []
  const out = []
  for (const id of readdirSync(root)) {
    const dir = join(root, id)
    try {
      if (!statSync(dir).isDirectory()) continue
    } catch {
      continue
    }
    const imported = readJson(join(dir, '.imported.json'), null)
    const file = pickScriptFile(dir)
    const item = { id, dirAbs: dir, fileAbs: join(dir, SCRIPT_EXTERNAL_FILE), file: file ? file.name : null, ready: false, imported, lines: [], metrics: null, problems: [], error: '' }
    if (file) {
      try {
        const lines = parseExternalScript(readFileSync(file.abs, 'utf8'))
        const keys = new Set()
        const dup = lines.map((l) => l.key).filter((k) => (keys.has(k) ? true : (keys.add(k), false)))
        const analysis = analyzeCopy(lines)
        item.lines = lines
        item.metrics = analysis.metrics
        item.problems = analysis.problems
        if (dup.length) item.error = `段 key 重复：${[...new Set(dup)].join('、')}`
        item.ready = !item.error && lines.some((l) => String(l.text ?? '').trim() !== '')
        item.mtime = file.mtime
      } catch (error) {
        item.error = `解析失败：${String(error?.message ?? error)}`
      }
    }
    out.push(item)
  }
  out.sort((a, b) => b.id.localeCompare(a.id))
  return out
}

function pickScriptFile(dir) {
  const names = readdirSync(dir).filter((n) => !n.startsWith('.') && n !== BRIEF_FILE && /\.(json|md|txt)$/i.test(n))
  if (names.length === 0) return null
  const preferred = names.includes(SCRIPT_EXTERNAL_FILE) ? SCRIPT_EXTERNAL_FILE : names.sort()[0]
  const abs = join(dir, preferred)
  return { name: preferred, abs, mtime: statSync(abs).mtime.toISOString() }
}

/** 「用这一版」：存成口播稿新版本（进待确认），记下导入记录。 */
export async function importScriptExternal(project, id) {
  const item = scanScriptExternal(project).find((x) => x.id === String(id ?? ''))
  if (!item) throw new Error(`没有这个外部稿：${id}`)
  if (!item.file) throw new Error('这个文件夹里还没有稿子')
  if (!item.ready) throw new Error(item.error || '稿子是空的')
  const saved = await saveCopy(project, item.lines, { note: `外部生成稿（${item.id}/${item.file}）`, review: true })
  const record = { version: saved.version, at: new Date().toISOString(), file: item.file }
  writeJson(join(item.dirAbs, '.imported.json'), record)
  return { id: item.id, version: saved.version, metrics: saved.metrics, problems: saved.problems }
}
