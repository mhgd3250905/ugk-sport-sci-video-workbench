/**
 * 视频模板库（Hark 2026-12-09，开哥：「这个黑色背景和文字模板是我们的科普视频模板，这个模板其实并非固定的。
 * 已经成熟的模板可以选择复用（这个模板算是一种经验，而不是一定要完完全全照着做），也应该提供让我用 AI 制作新的模板，然后选用。」）
 *
 * 模板 = 风格包：只有视觉参数（style）+ 一段经验说明（guidance），不含引擎代码。
 *  - style 字段与 TEMPLATE/engine/shots-engine.js 的 DEFAULT_STYLE 一一对应，引擎从 assets/style.json 读；
 *  - guidance 是写稿/分镜时给 AI 参考的经验，不是硬规则。
 *
 * 模板库放在项目之外（<projectsRoot>/.workbench/templates/<id>/template.json），跨项目复用；
 * 内置成熟模板 breaking-science 不落盘也可用（落盘的同 id 文件只用来存预览图等补充）。
 * 删除只软删（写 deletedAt）。
 */
import { existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readJson, writeJson } from './atomic.js'
import { isoShanghai } from './time.js'

export const DEFAULT_TEMPLATE_ID = 'breaking-science'

/** 与引擎 DEFAULT_STYLE 一致（测试里逐字段比对）。 */
export const DEFAULT_STYLE = Object.freeze({
  palette: { white: '#F6F3EE', teal: '#4FF0D8', coral: '#FF6B4A', red: '#FF3B3B', grey: '#8E949E', green: '#7CF06A', yellow: '#FFD23F' },
  dimAlpha: 0.62,
  bg: '#060708',
  ink: '#0b0c0e',
  fonts: { cn: 'WP', en: 'AN' },
  glow: { on: true, strength: 1 },
  grid: { on: true, color: '#4FF0D8', alpha: 0.07 },
  grain: 0.07,
  scanlines: 0.12,
  sweep: { on: true, color: '#4FF0D8' },
  vignette: 0.72,
  frame: { on: true, color: 'teal' },
  header: { series: '', seriesColor: 'teal', epColor: 'coral', timecode: true, titleBar: true, accent: 'coral' },
  brand: { on: true, kicker: 'BREAKING', sub: '科普', color: 'coral' },
  caption: { y: 1400, size: 88, color: 'white', hotColor: 'coral', band: 0.6 },
  chip: { radius: 14, glow: 16 },
})

export const PALETTE_NAMES = Object.freeze(['white', 'teal', 'coral', 'red', 'grey', 'green', 'yellow'])

/** 可选字体（引擎 FONT_FAMILIES 同口径）。WP/AN 是模板自带字体文件，其余走系统字体。 */
export const FONT_OPTIONS = Object.freeze({
  cn: [
    { id: 'WP', label: '模板黑体（粗）' },
    { id: 'noto-sans', label: '思源黑体' },
    { id: 'noto-serif', label: '思源宋体' },
    { id: 'kai', label: '楷体' },
  ],
  en: [
    { id: 'AN', label: 'Anton 窄粗' },
    { id: 'WP', label: '同中文字体' },
    { id: 'sans', label: '无衬线' },
    { id: 'serif', label: '衬线' },
    { id: 'mono', label: '等宽' },
  ],
})

/** 风格字段说明（给 AI 的 schema 摘要，也给界面用）。 */
export const STYLE_SCHEMA_TEXT = `style 对象字段（全部可选，没给的用默认）：
- palette: { white 主文字色, teal 辅助色, coral 强调色, red 错误色, grey 灰, green 正确色, yellow 提示色 }，都是 #RRGGBB
- dimAlpha: 次要文字透明度 0.3–0.9
- bg: 背景底色 #RRGGBB；ink: 实心 chip 上的文字色 #RRGGBB
- fonts: { cn: ${FONT_OPTIONS.cn.map((f) => f.id).join(' | ')}, en: ${FONT_OPTIONS.en.map((f) => f.id).join(' | ')} }
- glow: { on: 布尔, strength: 0–2 } 背景中心辉光
- grid: { on, color: #RRGGBB, alpha: 0–0.3 } 底部透视网格
- grain: 颗粒 0–0.2；scanlines: 扫描线 0–0.3；sweep: { on, color } 扫光；vignette: 暗角 0–0.9
- frame: { on, color: 调色板名 } 四角取景框
- header: { series: 页头系列名（≤16 字，空=用本期设置）, seriesColor, epColor, accent: 调色板名, timecode: 布尔, titleBar: 布尔 }
- brand: { on, kicker: 片头大字（≤12 字符）, sub: 片头小字（≤8 字）, color: 调色板名 }
- caption: { y: 字幕基线 1200–1600, size: 字号 60–110, color: 调色板名, hotColor: 调色板名, band: 字幕底条浓度 0–1 }
- chip: { radius: 0–40, glow: 0–30 }
（调色板名只能是 ${PALETTE_NAMES.join(' / ')}）`

const BANNED_TEMPLATE_WORDS = Object.freeze([
  '医疗', '医学', '治疗', '疗效', '治愈', '根治', '康复', '复健', '理疗', '缓解', '止痛', '镇痛', '消炎',
  '防伤', '预防受伤', '防止受伤', '避免受伤', '诊断', '处方', '药物', '保证有效', '横叉', '一字马',
])

/** 文本里出现的禁词（模板名 / 经验说明 / 片头字都查）。 */
export function findBannedWords(text) {
  const value = String(text ?? '')
  return BANNED_TEMPLATE_WORDS.filter((word) => value.includes(word))
}

const BUILTIN_GUIDANCE = [
  '适合：动作讲解、原因科普、错误/正确对比这类「一个点讲透」的竖屏短片，60–90 秒。',
  '版式：黑底 + 四角取景框，页头放系列名、集号与本期标题；画面中段放 3D 人体动作，大字幕压在下三分之一。',
  '口播：一句只说一件事，口语但不油；专业概念后面紧跟一句大白话。关键词（动作标准名）在字幕里用强调色。',
  '画面：全部是连续的 3D 动画，不用静图切换；对比镜同机位、只差一个部位，错的要夸张到一眼可见。',
  'chip/印章只放标题、关键词和方向提示，一屏不超过两处强调；片尾留约 2.6 秒给 App Tag。',
].join('\n')

/** 内置成熟模板。 */
export function builtinTemplates() {
  return [
    {
      id: DEFAULT_TEMPLATE_ID,
      name: 'Breaking 科普 · 黑底',
      description: '黑底霓虹、四角取景框、大字幕；EP.01–EP.06 一直在用的科普观感。',
      kind: 'mature',
      builtin: true,
      style: clone(DEFAULT_STYLE),
      guidance: BUILTIN_GUIDANCE,
      createdAt: '2026-12-01T00:00:00+08:00',
      createdBy: '内置',
      preview: 'preview.jpg',
    },
  ]
}

/** 内置模板预览图所在目录（仓库 TEMPLATE/templates/<id>/）。 */
export function builtinTemplateDir(id) {
  return fileURLToPath(new URL(`../../../TEMPLATE/templates/${id}/`, import.meta.url))
}

/** 模板库根：<projectsRoot>/.workbench/templates */
export function templatesRoot(projectsRoot) {
  return join(String(projectsRoot), '.workbench', 'templates')
}

const ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/
export function isValidTemplateId(id) {
  return ID_RE.test(String(id ?? ''))
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

// ── 颜色 / 对比度 ─────────────────────────────────────────────────────────

const HEX_RE = /^#[0-9a-fA-F]{6}$/
function normHex(value) {
  const raw = String(value ?? '').trim()
  if (HEX_RE.test(raw)) return raw
  const short = /^#?([0-9a-fA-F])([0-9a-fA-F])([0-9a-fA-F])$/.exec(raw)
  if (short) return ('#' + short[1] + short[1] + short[2] + short[2] + short[3] + short[3]).toUpperCase()
  const bare = /^([0-9a-fA-F]{6})$/.exec(raw)
  if (bare) return ('#' + bare[1]).toUpperCase()
  return null
}
function rgbOf(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function luminance(hex) {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG 对比度。 */
export function contrastRatio(a, b) {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}
function mix(hex, target, k) {
  const a = rgbOf(hex)
  const b = rgbOf(target)
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * k))
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()
}
/** 把 fg 往黑或白推，直到与 bg 对比度 ≥ min。 */
function ensureContrast(fg, bg, min = 4.5) {
  if (contrastRatio(fg, bg) >= min) return fg
  const target = luminance(bg) > 0.4 ? '#000000' : '#FFFFFF'
  for (let k = 0.1; k <= 1.0001; k += 0.1) {
    const next = mix(fg, target, k)
    if (contrastRatio(next, bg) >= min) return next
  }
  return target
}

// ── style 校验与纠正 ─────────────────────────────────────────────────────

/**
 * 校验并纠正一个（可能来自 AI 的）style。
 * 不认识的字段丢掉；格式错的回默认；数值夹到范围；字幕文字与背景对比度 < 4.5 自动提亮/压暗。
 * @returns {{style: typeof DEFAULT_STYLE, fixes: string[], ok: boolean}} ok=false 表示有纠正
 */
export function validateStyle(input) {
  const fixes = []
  const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  if (input != null && src !== input) fixes.push('style 不是对象，已用默认')
  const out = clone(DEFAULT_STYLE)
  const known = new Set(Object.keys(DEFAULT_STYLE))
  for (const key of Object.keys(src)) if (!known.has(key)) fixes.push(`不认识的字段 ${key}，已忽略`)

  const color = (value, def, label) => {
    if (value === undefined) return def
    const hex = normHex(value)
    if (!hex) {
      fixes.push(`${label} 颜色 ${JSON.stringify(value)} 格式不对，已用默认 ${def}`)
      return def
    }
    return hex
  }
  const num = (value, def, lo, hi, label) => {
    if (value === undefined) return def
    const n = Number(value)
    if (!Number.isFinite(n)) {
      fixes.push(`${label} 不是数字，已用默认 ${def}`)
      return def
    }
    if (n < lo || n > hi) {
      const c = Math.min(hi, Math.max(lo, n))
      fixes.push(`${label} ${n} 超出 ${lo}–${hi}，已改成 ${c}`)
      return c
    }
    return n
  }
  const bool = (value, def) => (value === undefined ? def : Boolean(value))
  const pname = (value, def, label) => {
    if (value === undefined) return def
    if (PALETTE_NAMES.includes(String(value))) return String(value)
    fixes.push(`${label} 只能用调色板名（${PALETTE_NAMES.join('/')}），${JSON.stringify(value)} 已改回 ${def}`)
    return def
  }
  const text = (value, def, max, label) => {
    if (value === undefined) return def
    let s = String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim()
    const banned = findBannedWords(s)
    if (banned.length) {
      fixes.push(`${label} 含禁词（${banned.join('、')}），已去掉`)
      for (const word of banned) s = s.split(word).join('')
    }
    if ([...s].length > max) {
      fixes.push(`${label} 超过 ${max} 字，已截断`)
      s = [...s].slice(0, max).join('')
    }
    return s
  }
  const sub = (key) => (src[key] && typeof src[key] === 'object' && !Array.isArray(src[key]) ? src[key] : {})

  const pal = sub('palette')
  for (const name of PALETTE_NAMES) out.palette[name] = color(pal[name], DEFAULT_STYLE.palette[name], `palette.${name}`)
  out.dimAlpha = num(src.dimAlpha, DEFAULT_STYLE.dimAlpha, 0.3, 0.9, 'dimAlpha')
  out.bg = color(src.bg, DEFAULT_STYLE.bg, 'bg')
  out.ink = color(src.ink, DEFAULT_STYLE.ink, 'ink')

  const fonts = sub('fonts')
  const cnIds = FONT_OPTIONS.cn.map((f) => f.id)
  const enIds = FONT_OPTIONS.en.map((f) => f.id)
  out.fonts.cn = fonts.cn === undefined ? 'WP' : cnIds.includes(fonts.cn) ? fonts.cn : (fixes.push(`中文字体 ${JSON.stringify(fonts.cn)} 不在可用字体里，已用模板黑体`), 'WP')
  out.fonts.en = fonts.en === undefined ? 'AN' : enIds.includes(fonts.en) ? fonts.en : (fixes.push(`英文字体 ${JSON.stringify(fonts.en)} 不在可用字体里，已用 Anton`), 'AN')

  const glow = sub('glow')
  out.glow = { on: bool(glow.on, true), strength: num(glow.strength, 1, 0, 2, 'glow.strength') }
  const grid = sub('grid')
  out.grid = { on: bool(grid.on, true), color: color(grid.color, DEFAULT_STYLE.grid.color, 'grid.color'), alpha: num(grid.alpha, 0.07, 0, 0.3, 'grid.alpha') }
  out.grain = num(src.grain, 0.07, 0, 0.2, 'grain')
  out.scanlines = num(src.scanlines, 0.12, 0, 0.3, 'scanlines')
  const sweep = sub('sweep')
  out.sweep = { on: bool(sweep.on, true), color: color(sweep.color, DEFAULT_STYLE.sweep.color, 'sweep.color') }
  out.vignette = num(src.vignette, 0.72, 0, 0.9, 'vignette')
  const frame = sub('frame')
  out.frame = { on: bool(frame.on, true), color: pname(frame.color, 'teal', 'frame.color') }
  const header = sub('header')
  out.header = {
    series: text(header.series, '', 16, 'header.series'),
    seriesColor: pname(header.seriesColor, 'teal', 'header.seriesColor'),
    epColor: pname(header.epColor, 'coral', 'header.epColor'),
    timecode: bool(header.timecode, true),
    titleBar: bool(header.titleBar, true),
    accent: pname(header.accent, 'coral', 'header.accent'),
  }
  const brand = sub('brand')
  out.brand = {
    on: bool(brand.on, true),
    kicker: text(brand.kicker, 'BREAKING', 12, 'brand.kicker'),
    sub: text(brand.sub, '科普', 8, 'brand.sub'),
    color: pname(brand.color, 'coral', 'brand.color'),
  }
  const caption = sub('caption')
  out.caption = {
    y: num(caption.y, 1400, 1200, 1600, 'caption.y'),
    size: num(caption.size, 88, 60, 110, 'caption.size'),
    color: pname(caption.color, 'white', 'caption.color'),
    hotColor: pname(caption.hotColor, 'coral', 'caption.hotColor'),
    band: num(caption.band, 0.6, 0, 1, 'caption.band'),
  }
  const chip = sub('chip')
  out.chip = { radius: num(chip.radius, 14, 0, 40, 'chip.radius'), glow: num(chip.glow, 16, 0, 30, 'chip.glow') }

  // 对比度：字幕常规色 / 强调色 对 背景 ≥ 4.5:1（按调色板实色算）
  for (const [field, label] of [['color', '字幕文字'], ['hotColor', '字幕强调色']]) {
    const name = out.caption[field]
    const fg = out.palette[name]
    const ratio = contrastRatio(fg, out.bg)
    if (ratio < 4.5) {
      const fixed = ensureContrast(fg, out.bg, 4.5)
      out.palette[name] = fixed
      fixes.push(`${label}（${name} ${fg}）与背景 ${out.bg} 对比度只有 ${ratio.toFixed(2)}:1，已调成 ${fixed}（${contrastRatio(fixed, out.bg).toFixed(2)}:1）`)
    }
  }
  return { style: out, fixes, ok: fixes.length === 0 }
}

/** 经验说明：去禁词、限长。 */
export function sanitizeGuidance(text, max = 1200) {
  let value = String(text ?? '').trim()
  const banned = findBannedWords(value)
  for (const word of banned) value = value.split(word).join('')
  if ([...value].length > max) value = [...value].slice(0, max).join('')
  return { guidance: value, removed: banned }
}

// ── 模板库读写 ──────────────────────────────────────────────────────────

function templateFile(root, id) {
  return join(root, id, 'template.json')
}

/** 规范化一份模板记录（读盘 / 存盘都过一遍）。 */
export function normalizeTemplate(raw, { builtin = false } = {}) {
  const { style } = validateStyle(raw?.style ?? {})
  const { guidance } = sanitizeGuidance(raw?.guidance ?? '')
  return {
    id: String(raw?.id ?? ''),
    name: String(raw?.name ?? '').trim().slice(0, 40) || '未命名模板',
    description: String(raw?.description ?? '').trim().slice(0, 200),
    kind: raw?.kind === 'mature' ? 'mature' : 'ai',
    builtin: Boolean(builtin || raw?.builtin),
    style,
    guidance,
    createdAt: String(raw?.createdAt ?? isoShanghai()),
    createdBy: String(raw?.createdBy ?? ''),
    preview: raw?.preview ? String(raw.preview) : null,
    ...(raw?.prompt ? { prompt: String(raw.prompt).slice(0, 500) } : {}),
    ...(raw?.deletedAt ? { deletedAt: String(raw.deletedAt) } : {}),
  }
}

/**
 * 模板列表：内置在前，其余按创建时间新→旧；软删的不列（includeDeleted 时列）。
 * 每项带 previewFile（绝对路径，没有就 null）。
 */
export function listTemplates(root, { includeDeleted = false } = {}) {
  const out = []
  for (const tpl of builtinTemplates()) {
    const disk = existsSync(templateFile(root, tpl.id)) ? readJson(templateFile(root, tpl.id), null) : null
    const merged = { ...tpl, ...(disk?.preview ? { preview: disk.preview } : {}) }
    out.push(withPreviewFile(root, normalizeTemplate(merged, { builtin: true })))
  }
  const custom = []
  if (existsSync(root)) {
    for (const name of readdirSync(root)) {
      if (!isValidTemplateId(name) || builtinTemplates().some((t) => t.id === name)) continue
      const doc = readJson(templateFile(root, name), null)
      if (!doc) continue
      const tpl = normalizeTemplate({ ...doc, id: name })
      if (tpl.deletedAt && !includeDeleted) continue
      custom.push(withPreviewFile(root, tpl))
    }
  }
  custom.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  return [...out, ...custom]
}

function withPreviewFile(root, tpl) {
  let previewFile = null
  if (tpl.preview) {
    const own = join(root, tpl.id, tpl.preview)
    if (existsSync(own)) previewFile = own
    else if (tpl.builtin && existsSync(join(builtinTemplateDir(tpl.id), tpl.preview))) previewFile = join(builtinTemplateDir(tpl.id), tpl.preview)
  }
  return { ...tpl, previewFile }
}

/** 读一个模板（软删的也能读到，带 deletedAt）；没有返回 null。 */
export function readTemplate(root, id) {
  const key = String(id ?? '')
  return listTemplates(root, { includeDeleted: true }).find((tpl) => tpl.id === key) ?? null
}

/** 生成新模板 id：ai-<yyyymmdd-hhmmss>-<4 位>。 */
export function newTemplateId(now = new Date()) {
  const s = isoShanghai(now).replace(/[-:T]/g, '').slice(0, 14)
  return `ai-${s.slice(0, 8)}-${s.slice(8, 14)}-${Math.random().toString(36).slice(2, 6)}`
}

/**
 * 存模板（新建或覆盖自定义模板；内置模板只允许存 preview）。
 * @param {string} root
 * @param {object} input
 * @param {{previewFrom?: string}} [options] 把这张图拷成 templates/<id>/preview.png
 */
export function saveTemplate(root, input, options = {}) {
  const id = input?.id && isValidTemplateId(input.id) ? input.id : newTemplateId()
  const builtin = builtinTemplates().some((t) => t.id === id)
  const dir = join(root, id)
  mkdirSync(dir, { recursive: true })
  let preview = input?.preview ?? null
  if (options.previewFrom && existsSync(options.previewFrom)) {
    const ext = (/\.(png|jpe?g|webp)$/i.exec(options.previewFrom)?.[0] ?? '.png').toLowerCase()
    preview = 'preview' + ext
    copyFileSync(options.previewFrom, join(dir, preview))
  }
  if (builtin) {
    writeJson(templateFile(root, id), { id, preview })
    return readTemplate(root, id)
  }
  const record = normalizeTemplate({ ...input, id, preview, createdAt: input?.createdAt ?? isoShanghai() })
  delete record.builtin
  writeJson(templateFile(root, id), record)
  return readTemplate(root, id)
}

/** 软删：写 deletedAt；内置模板不能删。 */
export function deleteTemplate(root, id) {
  if (builtinTemplates().some((t) => t.id === id)) throw new Error('内置模板不能删除')
  const file = templateFile(root, id)
  const doc = readJson(file, null)
  if (!doc) throw new Error(`找不到模板「${id}」`)
  writeJson(file, { ...doc, deletedAt: isoShanghai() })
  return { id, deletedAt: readJson(file, {}).deletedAt }
}

// ── 项目选用 ────────────────────────────────────────────────────────────

/** 项目当前模板 id（没设 = breaking-science）。 */
export function projectTemplateId(project) {
  const id = project?.data?.templateId
  return typeof id === 'string' && id ? id : DEFAULT_TEMPLATE_ID
}

/** 项目里已有的草稿样帧 key（assets/frames/<key>-draft.png）。 */
export function listDraftFrameKeys(projectDir) {
  const dir = join(projectDir, 'assets', 'frames')
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((name) => /-draft\.png$/.test(name)).map((name) => name.replace(/-draft\.png$/, '')).sort()
}

/**
 * 切换项目模板。
 *  - storyboardLocked（分镜已定稿）且没 confirm → 不改，返回 needsConfirm；
 *  - 改了：记 templateId，已有草稿样帧全部标过期（data.templateStale = {templateId, keys}），写历史。
 * 调用方负责保存后把 style.json 写进渲染根（writeStyleAsset）。
 */
export function setProjectTemplate(project, template, { confirm = false, storyboardLocked = false, by = 'user' } = {}) {
  if (!template || !template.id) throw new Error('模板不存在')
  if (template.deletedAt) throw new Error(`模板「${template.name}」已删除，不能选用`)
  const from = projectTemplateId(project)
  if (from === template.id) return { changed: false, templateId: from, staleKeys: project.data.templateStale?.keys ?? [] }
  if (storyboardLocked && !confirm) {
    return { changed: false, needsConfirm: true, templateId: from, message: '分镜已定稿，切换模板会让成片画面变化。确定要换吗？' }
  }
  const keys = listDraftFrameKeys(project.dir)
  project.data.templateId = template.id
  project.data.templateStale = { templateId: template.id, at: isoShanghai(), keys }
  project.recordHistory?.({ action: 'template', note: `模板：${from} → ${template.id}（${template.name}）${storyboardLocked ? '，分镜已定稿后切换' : ''}`, by })
  project.save()
  return { changed: true, templateId: template.id, from, staleKeys: keys }
}

/** 一镜按新模板重出后，从过期列表里去掉。 */
export function clearTemplateStale(project, key) {
  const stale = project.data.templateStale
  if (!stale || !Array.isArray(stale.keys) || !stale.keys.includes(key)) return false
  stale.keys = stale.keys.filter((k) => k !== key)
  project.save()
  return true
}

/** 把 style 写进某个引擎素材目录（<dir>/style.json）。 */
export function writeStyleAsset(assetsDir, template) {
  mkdirSync(assetsDir, { recursive: true })
  const file = join(assetsDir, 'style.json')
  writeJson(file, { templateId: template.id, name: template.name, style: template.style })
  return file
}

/** 项目里所有存在的引擎素材目录（正式渲染根）。 */
export function projectStyleTargets(projectDir) {
  return [join(projectDir, 'render', 'template', 'src', 'assets'), join(projectDir, 'render', 'template', 'assets')].filter((dir) => existsSync(dirname(dir)) && existsSync(dir))
}

// ── AI 新建 ─────────────────────────────────────────────────────────────

/** mock / 无模型演示用的固定示例（霓虹紫 · 训练笔记）。 */
export const MOCK_AI_TEMPLATE = Object.freeze({
  name: '霓虹紫 · 训练笔记',
  description: '深紫底、粉紫霓虹、思源黑体 + 等宽英文，圆角 chip，偏实验室笔记感。',
  style: {
    palette: { white: '#F5F0FF', teal: '#B388FF', coral: '#FF4FA3', red: '#FF5370', grey: '#9A93B5', green: '#69F0AE', yellow: '#FFE45C' },
    bg: '#0D0820',
    ink: '#120A26',
    fonts: { cn: 'noto-sans', en: 'mono' },
    glow: { on: true, strength: 1.4 },
    grid: { on: true, color: '#B388FF', alpha: 0.12 },
    grain: 0.04,
    scanlines: 0.05,
    sweep: { on: true, color: '#FF4FA3' },
    vignette: 0.55,
    frame: { on: true, color: 'coral' },
    header: { series: 'LAB NOTES', seriesColor: 'teal', epColor: 'yellow', accent: 'yellow', timecode: false, titleBar: true },
    brand: { on: true, kicker: 'LAB', sub: '训练笔记', color: 'teal' },
    caption: { y: 1420, size: 82, color: 'white', hotColor: 'yellow', band: 0.75 },
    chip: { radius: 30, glow: 22 },
  },
  guidance: '适合：偏理性拆解的动作讲解，一期一个结论。\n版式：页头写「LAB NOTES」，关键数字和动作名用黄色强调，圆角 chip 只放关键词。\n口播：像记实验笔记，先结论后原因，句子短。',
})

/** 拼 AI 新建模板的提示词。previous = 上一版 {name, style, guidance}（「再改一句」时带上）。 */
export function buildTemplatePrompt({ description, refImage = '', previous = null } = {}) {
  const system = [
    '你是竖屏科普短视频（1080×1920）的视觉设计师，为「出片工作台」设计视频模板（风格包）。',
    '模板只调视觉参数，不写代码。画面中段是 3D 人体动作，下三分之一是大字幕，页头有系列名/集号/标题。',
    STYLE_SCHEMA_TEXT,
    '要求：字幕文字色与背景对比度至少 4.5:1；配色 3–5 个主色就够；字体只能从上面列的 id 里选。',
    `经验说明（guidance）写 3–5 行：什么题材适合、版式要点、口播/画面建议；是参考经验不是硬规则；不能出现这些词：${BANNED_TEMPLATE_WORDS.join('、')}。`,
    '只输出一个 JSON 对象，不要解释，不要 Markdown：{"name": "≤12 字的模板名", "description": "一句话", "style": {...}, "guidance": "..."}',
  ].join('\n\n')
  const parts = [`开哥想要的模板：${String(description ?? '').trim() || '（没写，按科普短视频设计一个新风格）'}`]
  if (refImage) parts.push(`参考图：${refImage}（看不到图时按文件名和描述理解）`)
  if (previous) parts.push(`上一版（在它基础上按上面这句修改，没提到的保持不变）：\n${JSON.stringify({ name: previous.name, style: previous.style, guidance: previous.guidance })}`)
  return { system, messages: [{ role: 'user', content: parts.join('\n\n') }] }
}

/** 从模型回复里抠 JSON。 */
export function parseTemplateReply(text) {
  const raw = String(text ?? '').trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw)
  const body = fenced ? fenced[1] : raw
  const start = body.indexOf('{')
  const end = body.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('AI 没给出模板 JSON')
  let doc
  try {
    doc = JSON.parse(body.slice(start, end + 1))
  } catch (cause) {
    throw new Error('AI 给的模板 JSON 解析不了：' + String(cause?.message ?? cause).slice(0, 120))
  }
  return doc
}

/**
 * AI 回复 → 待存模板草稿（校验纠正后）。
 * @returns {{draft: {name, description, style, guidance}, fixes: string[]}}
 */
export function templateDraftFromReply(doc, { previous = null } = {}) {
  const fixes = []
  const base = previous?.style ? previous.style : {}
  const styleIn = doc?.style && typeof doc.style === 'object' ? mergeDeep(base, doc.style) : (fixes.push('AI 没给 style，沿用上一版/默认'), base)
  const checked = validateStyle(styleIn)
  fixes.push(...checked.fixes)
  const g = sanitizeGuidance(doc?.guidance ?? previous?.guidance ?? '')
  if (g.removed.length) fixes.push(`经验说明里的禁词已去掉：${g.removed.join('、')}`)
  let name = String(doc?.name ?? previous?.name ?? '').trim()
  const nameBanned = findBannedWords(name)
  for (const word of nameBanned) name = name.split(word).join('')
  if (!name) name = 'AI 模板'
  return {
    draft: { name: [...name].slice(0, 16).join(''), description: String(doc?.description ?? previous?.description ?? '').trim().slice(0, 200), style: checked.style, guidance: g.guidance },
    fixes,
  }
}

function mergeDeep(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(over)) return base
  const out = { ...(base && typeof base === 'object' ? base : {}) }
  for (const [k, v] of Object.entries(over)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' ? mergeDeep(out[k], v) : v
  }
  return out
}

/** 试帧挑镜：从分镜 key 里均匀挑 n 个（首、中、尾）。 */
export function pickTrialKeys(keys, n = 3) {
  const list = (keys ?? []).filter(Boolean)
  if (list.length <= n) return list
  const out = new Set()
  for (let i = 0; i < n; i++) out.add(list[Math.round((i * (list.length - 1)) / (n - 1))])
  return [...out]
}
