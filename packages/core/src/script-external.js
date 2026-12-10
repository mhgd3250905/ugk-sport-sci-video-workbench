/**
 * ② 口播稿 · 外部生成（开哥 2026-12-10）：
 *  - 点「外部生成说明」→ 新建一个带时间的文件夹 <项目>/script/external/<id>/，写入 说明.md；
 *    说明里只带目的、已定的选题卡、几条硬底线和输出格式（不塞风格规则），只让外部 AI 把稿子写进这个文件夹的 口播稿.json；
 *  - 界面「刷新」扫所有外部文件夹，解析、检查；开哥点「用这一版」→ 存成口播稿的新版本（不覆盖任何已有版本）。
 *  - 每次生成一个文件夹，互不覆盖；导入记录写在该文件夹的 .imported.json。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { ensureDir, readJson, writeJson, writeText } from './atomic.js'
import { analyzeCopy, normalizeLines, saveCopy } from './copy.js'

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

function newId(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  // 上海时间命名，开哥看得懂
  const t = new Date(now.getTime() + 8 * 3600_000)
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}-${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}${pad(t.getUTCSeconds())}`
}

/** 拼外部生成说明全文（不落盘）。
 * 开哥 12-10：「不做限制，只告诉参考草稿和书写目的，按分段格式输出，稍微引导但不干扰大模型自己写文章」。
 * 所以这里不再塞风格规则清单，只给：目的、参考（选题卡）、四条硬底线、输出格式。硬底线导入后由检查再兜底。 */
export function renderScriptExternalBrief(project, dirAbs) {
  const brief = readBrief(project) ?? {}
  const card = Object.entries(FIELD_LABEL)
    .map(([key, label]) => [label, fieldText(brief[key]).trim()])
    .filter(([, value]) => value !== '')
    .map(([label, value]) => `- ${label}：${value}`)
    .join('\n')
  const audience = fieldText(brief.audience).trim()
  const target = join(dirAbs, SCRIPT_EXTERNAL_FILE)
  return [
    `# 口播稿 · ${project.data.episode ?? ''} ${project.data.title ?? ''}`.trim(),
    '',
    '## 要写什么',
    `一条竖屏科普短视频的口播（配 3D 人体动画和大字幕，不超过 90 秒），讲给${audience || '选题卡里的观众'}听。写成一个人对着镜头自然说话的样子，怎么写好听、好懂，按你自己的判断来。`,
    '',
    '## 参考（开哥定的选题卡）',
    card || '- （选题卡为空）',
    '选题卡是方向和素材：钩子尽量沿用原句，大致按结构的顺序讲；其余措辞你自由发挥。',
    '',
    '## 只有这几条必须守',
    '- 全稿不超过 410 字（按每秒约 5 字念，最后留 2.6 秒片尾）。',
    '- 不用医疗类说法：医疗 医学 治疗 疗效 治愈 根治 康复 复健 理疗 缓解 止痛 镇痛 消炎 防伤 预防受伤 诊断 处方 药物 保证有效。',
    '- 动作用标准名；具体数字和研究结论只用选题卡里给了出处的，没有就不说。',
    '- 片尾提到的 App 只说它真有的功能。',
    '',
    '## 输出格式',
    `写成一个 UTF-8 的 JSON 文件，保存到：\n${target}`,
    '只写这一个文件，不动别的。内容是一个数组，按播出顺序每段一项，最后一项固定是片尾：',
    '```json',
    '[',
    '  {"key":"hook","text":"开头这一段要说的话。"},',
    '  {"key":"cause","text":"……"},',
    '  {"key":"ex1","text":"……"},',
    '  {"key":"outro","text":"……"},',
    '  {"key":"tag","text":"","silent":2.6}',
    ']',
    '```',
    '- key 用英文（hook、cause、ex1、ex2、outro…），不重复；分几段按内容自然来。',
    '- text 就是正常说话的句子和标点，不用加任何标记（字幕工作台会自动切）。',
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
