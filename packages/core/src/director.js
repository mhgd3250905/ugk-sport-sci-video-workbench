/**
 * 成片导演（Hark 2026-12-09，开哥：「④分镜只是草稿/骨架，动效、转场、具体构图在成片时由 AI 基于草稿再发挥——是视频不是 PPT」）。
 *
 * ⑤画面渲染前自动跑一步（不设关卡）：读草稿（台词/画面要点/素材/意图）+ 模板视觉语言（look）+ 每镜时长，
 * 产出 director.json：每镜构图、入场/退场、镜头运动、字幕动效、强调时刻、到下一镜的转场、一句导演说明。
 *
 * - 只能用逐镜引擎真能画的原语（下面的枚举 = TEMPLATE/engine/shots-engine.js 的 DIRECTOR 实现口径）；
 * - 模型输出先过 validateDirector：不认识的字段丢掉、非法值回落规则导演给的值，并记 fixes；
 * - 同一构图不连续超过 2 镜（第 3 镜自动换）；
 * - 没有模型 / mock → 规则导演 ruleDirector（同一套口径，确定性）。
 * 落盘：<project>/stages/picture/v###/director.json（只增不删；最新 = 当前）。
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { isoShanghai } from './time.js'
import { findBannedWords } from './video-templates.js'

export const DIRECTOR_LAYOUTS = Object.freeze(['boxed-center', 'full-bleed', 'split', 'poster'])
export const DIRECTOR_CAMERAS = Object.freeze(['none', 'push-in', 'pull-out', 'pan-left', 'pan-right', 'drift-up'])
export const DIRECTOR_ENTERS = Object.freeze(['none', 'fade', 'pop', 'slide-up'])
export const DIRECTOR_EXITS = Object.freeze(['none', 'fade'])
export const DIRECTOR_CAPTIONS = Object.freeze(['static', 'pop', 'typewriter', 'punch'])
export const DIRECTOR_EMPHASIS = Object.freeze(['zoom', 'shake', 'flash'])
export const DIRECTOR_TRANSITIONS = Object.freeze(['cut', 'slide', 'zoom-dissolve'])
export const DIRECTOR_DECOR = Object.freeze(['sticker', 'texture', 'block', 'outline'])
export const DIRECTOR_INTENTS = Object.freeze(['hook', 'demo', 'compare', 'points', 'outro'])
export const MAX_SAME_LAYOUT_RUN = 2

export const LABELS = Object.freeze({
  layout: { 'boxed-center': '居中框', 'full-bleed': '满屏', split: '上下分屏', poster: '大字报' },
  camera: { none: '机位不动', 'push-in': '缓推', 'pull-out': '缓拉', 'pan-left': '左摇', 'pan-right': '右摇', 'drift-up': '上移' },
  enter: { none: '直接出现', fade: '淡入', pop: '弹入', 'slide-up': '下方滑入' },
  exit: { none: '', fade: '淡出' },
  caption: { static: '静态字幕', pop: '逐字弹出', typewriter: '打字', punch: '关键词放大' },
  emphasis: { zoom: '放大', shake: '抖动', flash: '闪白' },
  transition: { cut: '硬切', slide: '滑入', 'zoom-dissolve': '缩放溶解' },
  decor: { sticker: '贴纸', texture: '纹理', block: '色块', outline: '描边框' },
  intent: { hook: '开场抓眼', demo: '动作演示', compare: '对比/原因', points: '要点', outro: '收尾' },
})

/** 意图 → 构图偏好顺序 */
const INTENT_LAYOUTS = {
  hook: ['poster', 'full-bleed', 'split', 'boxed-center'],
  demo: ['full-bleed', 'boxed-center', 'split', 'poster'],
  compare: ['split', 'boxed-center', 'full-bleed', 'poster'],
  points: ['boxed-center', 'split', 'poster', 'full-bleed'],
  outro: ['poster', 'boxed-center', 'split', 'full-bleed'],
}

/** 推断这一镜的意图（分镜填了 intent 就用；否则按 key / 口播 / 画面要点猜）。 */
export function inferIntent(row, index = 0, total = 1) {
  const given = String(row?.intent ?? '').trim()
  if (DIRECTOR_INTENTS.includes(given)) return given
  const key = String(row?.scene ?? row?.key ?? '').toLowerCase()
  const text = `${row?.copy ?? row?.text ?? ''} ${row?.picture ?? ''}`
  if (index === 0 || /^(hook|intro|open)/.test(key) || /开场|抓眼/.test(text)) return 'hook'
  if (/^(outro|end|tag|cta)/.test(key) || /总结|收尾|关注/.test(text) || (index === total - 1 && total > 2 && /outro|总结/.test(key + text))) return 'outro'
  if (/对比|错|正确|为什么|原因|vs|compare|why|reason/i.test(key + ' ' + text)) return 'compare'
  if (/^(move|ex\d|demo|act)/.test(key) || /动作演示|演示|示范/.test(String(row?.picture ?? ''))) return 'demo'
  if (/第[一二三四五六七八九十]|要点|清单|几个|步骤|组|次数|dose|list|kit|秒/.test(key + ' ' + text)) return 'points'
  return 'demo'
}

/** 关键词：口播里 `^` 后面那一小段（到下一个标点/标记，≤6 字）；没有就取第一小句（≤8 字）。 */
export function shotPoint(copy) {
  const raw = String(copy ?? '')
  const caret = raw.indexOf('^')
  if (caret >= 0) {
    const after = raw.slice(caret + 1).replace(/[|^]/g, ' ')
    const word = /^[^\s，。,.：:；;、！!？?…]+/.exec(after.trim())?.[0] ?? ''
    if (word) return [...word].slice(0, 6).join('')
  }
  const clean = raw.replace(/[|^]/g, '')
  const first = clean.split(/[，。,.：:；;、！!？?…]/).map((s) => s.trim()).find(Boolean) ?? ''
  return [...first].slice(0, 8).join('')
}

function lookOf(template) {
  const look = template?.look ?? {}
  const arr = (value, all, def) => {
    const list = Array.isArray(value) ? value.filter((v) => all.includes(v)) : []
    return list.length ? list : def
  }
  return {
    layouts: arr(look.layouts, DIRECTOR_LAYOUTS, [...DIRECTOR_LAYOUTS]),
    captionAnims: arr(look.captionAnims, DIRECTOR_CAPTIONS, ['static']),
    cameras: arr(look.cameras, DIRECTOR_CAMERAS, ['none', 'push-in', 'pull-out', 'drift-up']),
    transitions: arr(look.transitions, DIRECTOR_TRANSITIONS, ['cut', 'zoom-dissolve']),
    decor: arr(look.decor, DIRECTOR_DECOR, []),
    pace: ['restrained', 'medium', 'fast'].includes(look.pace) ? look.pace : 'restrained',
  }
}

/** 构图连续限制：同一构图不连续超过 MAX_SAME_LAYOUT_RUN 镜；超了按该镜意图偏好换下一个可用构图。 */
export function enforceLayoutRuns(shots, allowed = DIRECTOR_LAYOUTS, fixes = []) {
  let run = 0
  for (let i = 0; i < shots.length; i++) {
    run = i > 0 && shots[i].layout === shots[i - 1].layout ? run + 1 : 1
    if (run > MAX_SAME_LAYOUT_RUN) {
      const prefs = (INTENT_LAYOUTS[shots[i].intent] ?? DIRECTOR_LAYOUTS).filter((l) => allowed.includes(l) && l !== shots[i].layout)
      const next = prefs[0] ?? DIRECTOR_LAYOUTS.find((l) => l !== shots[i].layout)
      fixes.push(`${shots[i].key}：构图「${LABELS.layout[shots[i].layout]}」已连续 ${MAX_SAME_LAYOUT_RUN} 镜，换成「${LABELS.layout[next]}」`)
      shots[i].layout = next
      run = 1
    }
  }
  return shots
}

/** 一句导演说明（界面显示）。 */
export function directorNote(shot) {
  const parts = [`${LABELS.intent[shot.intent] ?? '镜头'}：${LABELS.layout[shot.layout]}`, LABELS.camera[shot.camera?.move] ?? '', LABELS.enter[shot.enter] ?? '', LABELS.caption[shot.captionAnim]]
  const em = (shot.emphasis ?? [])[0]
  if (em) parts.push(`${em.word ? `「${em.word}」` : '重音处'}${LABELS.emphasis[em.kind]}`)
  if (shot.decor?.length) parts.push(shot.decor.map((d) => LABELS.decor[d]).join('+'))
  return parts.filter(Boolean).join('，') + `；${LABELS.transition[shot.transition]}到下一镜`
}

/**
 * 规则导演：不靠模型，也是模型输出的兜底值。
 * @param {{rows: any[], template?: any, durations?: Record<string, number>, copyLines?: Map<string,string>}} input
 */
export function ruleDirector({ rows, template = null, durations = {}, copyLines = new Map() } = {}) {
  const look = lookOf(template)
  const list = (rows ?? []).map((row) => ({ ...row, key: String(row?.scene ?? row?.key ?? '').trim() })).filter((row) => row.key)
  const fast = look.pace === 'fast'
  const shots = list.map((row, index) => {
    const copy = String(copyLines.get(row.key) ?? row.copy ?? row.text ?? '')
    const intent = inferIntent({ ...row, copy }, index, list.length)
    const layout = (INTENT_LAYOUTS[intent] ?? DIRECTOR_LAYOUTS).find((l) => look.layouts.includes(l)) ?? look.layouts[0]
    const pickCam = (...prefs) => prefs.find((c) => look.cameras.includes(c)) ?? look.cameras[0]
    const camMove = intent === 'demo' ? pickCam(fast && index % 2 ? 'pan-right' : 'push-in', 'push-in', 'drift-up')
      : intent === 'hook' ? pickCam(fast ? 'push-in' : 'pull-out', 'push-in', 'none')
        : intent === 'compare' ? pickCam(fast ? 'pan-left' : 'drift-up', 'drift-up', 'none')
          : pickCam('drift-up', 'push-in', 'none')
    const amount = camMove === 'none' ? 0 : fast ? 0.14 : look.pace === 'medium' ? 0.09 : 0.05
    const captionAnim = intent === 'hook' && look.captionAnims.includes('punch') ? 'punch' : look.captionAnims[index % look.captionAnims.length] === 'punch' && !/\^/.test(copy) && look.captionAnims.length > 1 ? look.captionAnims.find((c) => c !== 'punch') : look.captionAnims[fast ? index % look.captionAnims.length : 0]
    const enter = fast ? (layout === 'poster' ? 'pop' : 'slide-up') : index === 0 ? 'fade' : look.pace === 'medium' ? 'pop' : 'fade'
    const point = shotPoint(copy)
    const dur = Number(durations[row.key]) || 3
    const emphasis = point ? [{ word: point, kind: fast ? 'shake' : 'zoom', ...(copy.includes(point) ? {} : { at: Math.round(dur * 0.45 * 100) / 100 }) }] : []
    const decor = look.decor.filter((d) => d !== 'sticker' || (point && (layout === 'full-bleed' || layout === 'boxed-center')))
    const transition = index === list.length - 1 ? 'cut' : fast ? look.transitions[index % look.transitions.length] : look.transitions.includes('zoom-dissolve') && index % 3 === 2 ? 'zoom-dissolve' : look.transitions[0]
    return { key: row.key, intent, layout, camera: { move: camMove, amount }, enter, exit: 'none', captionAnim, emphasis, decor, point, transition }
  })
  const fixes = []
  enforceLayoutRuns(shots, look.layouts, fixes)
  list.forEach((row, i) => { if (String(row.notes ?? '').trim()) applyNotesRules(shots[i], String(row.notes)) })
  for (const shot of shots) shot.note = directorNote(shot)
  return { shots, fixes }
}

/** 批注里能直接对上引擎原语的词（规则导演用；模型导演自己理解批注）。 */
const NOTE_RULES = [
  [/满屏|放大人物|铺满/, (s) => { s.layout = 'full-bleed' }, '满屏构图'],
  [/大字报|超大字|大字/, (s) => { s.layout = 'poster' }, '大字报构图'],
  [/分屏|上下分/, (s) => { s.layout = 'split' }, '分屏构图'],
  [/居中/, (s) => { s.layout = 'boxed-center' }, '居中框'],
  [/推近|推镜|推进|慢推/, (s) => { s.camera = { move: 'push-in', amount: Math.max(0.08, s.camera.amount || 0) } }, '推镜'],
  [/拉远|拉镜/, (s) => { s.camera = { move: 'pull-out', amount: Math.max(0.08, s.camera.amount || 0) } }, '拉镜'],
  [/左摇|向左/, (s) => { s.camera = { move: 'pan-left', amount: Math.max(0.1, s.camera.amount || 0) } }, '左摇'],
  [/右摇|向右|平移|摇镜/, (s) => { s.camera = { move: 'pan-right', amount: Math.max(0.1, s.camera.amount || 0) } }, '平移'],
  [/抖|震/, (s) => { s.emphasis = (s.emphasis.length ? s.emphasis : [{ at: 0.5 }]).map((e) => ({ ...e, kind: 'shake' })) }, '重音抖动'],
  [/闪白|闪一下/, (s) => { s.emphasis = (s.emphasis.length ? s.emphasis : [{ at: 0.5 }]).map((e) => ({ ...e, kind: 'flash' })) }, '重音闪白'],
  [/逐字|弹字/, (s) => { s.captionAnim = 'pop' }, '逐字弹出字幕'],
  [/打字/, (s) => { s.captionAnim = 'typewriter' }, '打字字幕'],
  [/关键词放大|重音放大|强调关键词/, (s) => { s.captionAnim = 'punch' }, '关键词放大字幕'],
  [/贴纸/, (s) => { if (!s.decor.includes('sticker')) s.decor.push('sticker') }, '贴纸'],
  [/纹理|做旧|脏/, (s) => { if (!s.decor.includes('texture')) s.decor.push('texture') }, '纹理'],
  [/色块/, (s) => { if (!s.decor.includes('block')) s.decor.push('block') }, '色块'],
  [/描边|边框/, (s) => { if (!s.decor.includes('outline')) s.decor.push('outline') }, '描边框'],
  [/滑入|滑走|推走/, (s) => { s.transition = 'slide' }, '滑入转场'],
  [/溶解|叠化/, (s) => { s.transition = 'zoom-dissolve' }, '缩放溶解转场'],
  [/弹入|蹦出来/, (s) => { s.enter = 'pop' }, '弹入'],
]
export function applyNotesRules(shot, notes) {
  const took = []
  for (const [re, apply, label] of NOTE_RULES) if (re.test(notes)) { apply(shot); took.push(label) }
  shot.notesHandling = took.length
    ? `采纳：${took.join('、')}${/[，,。；;]/.test(notes) && took.length < 2 ? '；其余描述规则导演读不懂，建议用模型导演或导出制作包' : ''}`
    : '规则导演读不懂这条批注（没有对应的引擎原语），已原样写进制作包；用模型导演或渲染机 AI 处理'
  return shot
}

function pickEnum(value, all, def, label, fixes) {
  if (value === undefined || value === null || value === '') return def
  if (all.includes(String(value))) return String(value)
  fixes.push(`${label} ${JSON.stringify(value)} 引擎画不了，回落「${def}」`)
  return def
}

const SHOT_FIELDS = new Set(['key', 'intent', 'layout', 'camera', 'enter', 'exit', 'captionAnim', 'emphasis', 'decor', 'point', 'transition', 'note', 'notesHandling'])

/**
 * 校验（可能来自模型的）导演稿：按 keys 对齐，非法字段回落规则值并记录；同构图连续限制；最后一镜转场强制 cut。
 * @param {any} doc 模型给的 {shots:[...]}
 * @param {{rows: any[], template?: any, durations?: Record<string,number>, copyLines?: Map<string,string>}} ctx
 */
export function validateDirector(doc, ctx) {
  const base = ruleDirector(ctx)
  const fixes = []
  const given = new Map()
  const src = Array.isArray(doc?.shots) ? doc.shots : Array.isArray(doc) ? doc : []
  if (!Array.isArray(doc?.shots) && !Array.isArray(doc)) fixes.push('导演稿没有 shots 数组，整片用规则导演')
  for (const item of src) if (item && typeof item === 'object' && item.key) given.set(String(item.key), item)
  const keys = new Set(base.shots.map((s) => s.key))
  for (const key of given.keys()) if (!keys.has(key)) fixes.push(`导演稿里的镜 ${key} 不在分镜里，已忽略`)
  const shots = base.shots.map((def) => {
    const ai = given.get(def.key)
    if (!ai) {
      if (src.length) fixes.push(`${def.key}：导演稿漏了这一镜，用规则导演`)
      return { ...def, source: 'rules' }
    }
    const k = def.key
    for (const field of Object.keys(ai)) if (!SHOT_FIELDS.has(field)) fixes.push(`${k}：不认识的字段 ${field}，已忽略`)
    const camIn = ai.camera && typeof ai.camera === 'object' ? ai.camera : typeof ai.camera === 'string' ? { move: ai.camera } : {}
    let amount = camIn.amount === undefined ? def.camera.amount : Number(camIn.amount)
    if (!Number.isFinite(amount)) { fixes.push(`${k}：camera.amount 不是数字，回落 ${def.camera.amount}`); amount = def.camera.amount }
    if (amount < 0 || amount > 0.3) { const c = Math.min(0.3, Math.max(0, amount)); fixes.push(`${k}：camera.amount ${amount} 超出 0–0.3，改成 ${c}`); amount = c }
    const move = pickEnum(camIn.move, DIRECTOR_CAMERAS, def.camera.move, `${k}：镜头运动`, fixes)
    const dur = Number(ctx?.durations?.[k]) || 3
    const copy = String(ctx?.copyLines?.get?.(k) ?? '')
    const emphasis = []
    for (const e of Array.isArray(ai.emphasis) ? ai.emphasis.slice(0, 3) : []) {
      if (!e || typeof e !== 'object') continue
      const kind = pickEnum(e.kind, DIRECTOR_EMPHASIS, 'zoom', `${k}：强调方式`, fixes)
      const word = typeof e.word === 'string' ? [...e.word.replace(/[|^]/g, '').trim()].slice(0, 8).join('') : ''
      const plain = copy.replace(/[|^]/g, '')
      if (word && plain && !plain.includes(word)) {
        fixes.push(`${k}：强调词「${word}」不在这一镜口播里，改按时间点`)
      }
      let at = e.at === undefined ? undefined : Number(e.at)
      if (at !== undefined && (!Number.isFinite(at) || at < 0 || at > dur)) { fixes.push(`${k}：强调时间 ${e.at} 超出本镜 0–${dur}s，改到中点`); at = Math.round(dur * 0.5 * 100) / 100 }
      const okWord = word && (!plain || plain.includes(word))
      if (!okWord && at === undefined) at = Math.round(dur * 0.5 * 100) / 100
      emphasis.push({ kind, ...(okWord ? { word } : {}), ...(at !== undefined ? { at } : {}) })
    }
    const decor = []
    for (const d of Array.isArray(ai.decor) ? ai.decor : []) {
      if (DIRECTOR_DECOR.includes(d)) { if (!decor.includes(d)) decor.push(d) } else fixes.push(`${k}：装饰 ${JSON.stringify(d)} 引擎画不了，已去掉`)
    }
    let point = typeof ai.point === 'string' ? ai.point.replace(/[|^\r\n]/g, '').trim() : def.point
    const banned = findBannedWords(point)
    for (const w of banned) point = point.split(w).join('')
    if (banned.length) fixes.push(`${k}：关键词含禁词（${banned.join('、')}），已去掉`)
    point = [...point].slice(0, 10).join('')
    let note = typeof ai.note === 'string' ? ai.note.replace(/[\r\n]+/g, ' ').trim() : ''
    for (const w of findBannedWords(note)) note = note.split(w).join('')
    const shot = {
      key: k,
      intent: pickEnum(ai.intent, DIRECTOR_INTENTS, def.intent, `${k}：意图`, fixes),
      layout: pickEnum(ai.layout, DIRECTOR_LAYOUTS, def.layout, `${k}：构图`, fixes),
      camera: { move, amount: move === 'none' ? 0 : Math.round(amount * 1000) / 1000 },
      enter: pickEnum(ai.enter, DIRECTOR_ENTERS, def.enter, `${k}：入场`, fixes),
      exit: pickEnum(ai.exit, DIRECTOR_EXITS, def.exit, `${k}：退场`, fixes),
      captionAnim: pickEnum(ai.captionAnim, DIRECTOR_CAPTIONS, def.captionAnim, `${k}：字幕动效`, fixes),
      emphasis: Array.isArray(ai.emphasis) ? emphasis : def.emphasis,
      decor: Array.isArray(ai.decor) ? decor : def.decor,
      point,
      transition: pickEnum(ai.transition, DIRECTOR_TRANSITIONS, def.transition, `${k}：转场`, fixes),
      source: 'model',
    }
    shot.note = [...(note || directorNote(shot))].slice(0, 80).join('')
    const rowNotes = String((ctx?.rows ?? []).find((r) => String(r?.scene ?? r?.key ?? '') === k)?.notes ?? '').trim()
    if (rowNotes) {
      let nh = typeof ai.notesHandling === 'string' ? ai.notesHandling.replace(/[\r\n]+/g, ' ').trim() : ''
      if (!nh) { nh = def.notesHandling ?? ''; fixes.push(`${k}：有批注但导演没写「对批注的处理」，用规则导演的说明`) }
      shot.notesHandling = [...nh].slice(0, 80).join('')
    }
    shot._aiNote = Boolean(note)
    return shot
  })
  const look = lookOf(ctx?.template)
  const runFixes = []
  enforceLayoutRuns(shots, DIRECTOR_LAYOUTS.filter((l) => look.layouts.includes(l)).length ? look.layouts : DIRECTOR_LAYOUTS, runFixes)
  for (const fix of runFixes) {
    fixes.push(fix)
    const key = fix.split('：')[0]
    const shot = shots.find((s) => s.key === key)
    if (shot) shot.note = directorNote(shot)
  }
  if (shots.length && shots[shots.length - 1].transition !== 'cut') shots[shots.length - 1].transition = 'cut'
  for (const shot of shots) delete shot._aiNote
  return { shots, fixes }
}

/** 导演提示词。onlyKey = 只重新导演这一镜（其余镜作为上下文）。 */
export function buildDirectorPrompt({ rows, template = null, durations = {}, copyLines = new Map(), onlyKey = '', current = null } = {}) {
  const look = lookOf(template)
  const system = [
    '你是竖屏科普短视频（1080×1920）的成片导演。④分镜只是草稿骨架，你要把它导演成有动势的视频，而不是一页页 PPT。',
    `模板「${template?.name ?? '默认'}」的视觉语言：节奏 ${look.pace}；偏好构图 ${look.layouts.join('/')}；字幕动效倾向 ${look.captionAnims.join('/')}；镜头运动倾向 ${look.cameras.join('/')}；转场倾向 ${look.transitions.join('/')}；装饰 ${look.decor.join('/') || '无'}。倾向是约束不是死规定。`,
    '只能用逐镜引擎真能画的原语（写别的会被丢掉）：',
    `- layout: ${DIRECTOR_LAYOUTS.join(' | ')}（居中框 / 素材满屏+字幕底条 / 上半关键词卡+下半素材 / 关键词超大字占半屏+素材缩小偏右）`,
    `- camera: { move: ${DIRECTOR_CAMERAS.join(' | ')}, amount: 0–0.3 }（ken-burns 推拉 / 平移）`,
    `- enter: ${DIRECTOR_ENTERS.join(' | ')}；exit: ${DIRECTOR_EXITS.join(' | ')}`,
    `- captionAnim: ${DIRECTOR_CAPTIONS.join(' | ')}（静态 / 逐字弹出 / 打字 / 关键词放大）`,
    `- emphasis: [{ word: 本镜口播里的原词, kind: ${DIRECTOR_EMPHASIS.join(' | ')} }]，最多 3 个，时间由配音里这个词的时间点决定`,
    `- decor: [${DIRECTOR_DECOR.join(', ')}]（贴纸标签 / 程序纹理背景 / 色块 / 描边框），可空`,
    `- transition（到下一镜）: ${DIRECTOR_TRANSITIONS.join(' | ')}；point: 这一镜的关键词（≤8 字，大字报/分屏/贴纸用）`,
    '开哥在画面草稿上写的「批注」是对这一镜的明确要求（想要的特效/细节），优先满足；能用上面的原语实现就实现，实现不了就在 notesHandling 里写「无法实现：原因」。有批注的镜必须写 notesHandling（一句话：采纳了什么 / 哪些做不到及原因）。',
    `规则：同一构图不要连续超过 ${MAX_SAME_LAYOUT_RUN} 镜；开场抓眼常用 poster，动作演示常用 full-bleed，对比/原因常用 split，要点常用 boxed-center；note 写一句话导演说明（≤40 字）。`,
    '只输出一个 JSON 对象，不要解释：{"shots": [{"key", "intent", "layout", "camera", "enter", "exit", "captionAnim", "emphasis", "decor", "point", "transition", "note", "notesHandling"}]}',
  ].join('\n')
  const lines = (rows ?? []).map((row) => {
    const key = String(row?.scene ?? row?.key ?? '')
    return `- ${key}（${Number(durations[key] || row?.seconds || 0).toFixed(1)}s，意图 ${row?.intent || '未填'}，素材 ${row?.asset ? '有' : '缺'}）口播：${copyLines.get(key) ?? row?.copy ?? ''}；画面要点：${row?.picture ?? ''}${String(row?.notes ?? '').trim() ? `；开哥批注：${String(row.notes).replace(/\n/g, ' / ')}` : ''}`
  })
  const parts = [`画面草稿（仅供参考，不约束成片）：\n${lines.join('\n')}`]
  if (onlyKey) parts.push(`只重新导演 ${onlyKey} 这一镜（换一种更好的处理），其余镜保持：\n${JSON.stringify(current?.shots ?? [])}\n输出里仍给全部镜。`)
  return { system, messages: [{ role: 'user', content: parts.join('\n\n') }] }
}

/** 从模型回复里抠导演 JSON。 */
export function parseDirectorReply(text) {
  const raw = String(text ?? '').trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw)
  const body = fenced ? fenced[1] : raw
  const start = body.indexOf('{')
  const end = body.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('AI 没给出导演 JSON')
  return JSON.parse(body.slice(start, end + 1))
}

// ── 落盘：stages/picture/v###/director.json ──────────────────────────────

export function directorDir(project) {
  return join(project.dir, 'stages', 'picture')
}
export function listDirectorVersions(project) {
  const dir = directorDir(project)
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((name) => /^v\d{3,}$/.test(name) && existsSync(join(dir, name, 'director.json'))).sort()
}
/** 最新导演稿（没有 = null）。 */
export function readDirector(project) {
  const versions = listDirectorVersions(project)
  if (!versions.length) return null
  const version = versions[versions.length - 1]
  const doc = readJson(join(directorDir(project), version, 'director.json'), null)
  return doc ? { ...doc, version } : null
}
export function saveDirector(project, doc) {
  const versions = listDirectorVersions(project)
  const n = versions.length ? Number(versions[versions.length - 1].slice(1)) + 1 : 1
  const version = 'v' + String(n).padStart(3, '0')
  const dir = join(directorDir(project), version)
  mkdirSync(dir, { recursive: true })
  const record = { ...doc, version, createdAt: doc.createdAt ?? isoShanghai() }
  writeJson(join(dir, 'director.json'), record)
  project.recordHistory?.({ action: 'run', stage: 'picture', version, note: `成片导演 ${version}（${record.model || 'rules'}，${record.shots?.length ?? 0} 镜${record.fixes?.length ? `，纠正 ${record.fixes.length} 处` : ''}）` })
  project.save?.()
  return { file: join(dir, 'director.json'), version, record }
}

/**
 * 跑一次导演（整片或单镜），校验后落盘。
 * @param {object} input
 * @param {any} input.project
 * @param {any[]} input.rows 分镜行
 * @param {any} [input.template]
 * @param {Record<string, number>} [input.durations]
 * @param {Map<string,string>} [input.copyLines]
 * @param {string} [input.onlyKey]
 * @param {boolean} [input.mock] 不调模型，用规则导演
 * @param {{complete: Function, getModelStatus: Function}} [input.llm]
 * @param {string} [input.timelineVersion]
 */
export async function runDirector(input) {
  const { project, rows, template = null, durations = {}, copyLines = new Map(), onlyKey = '', mock = false, llm = null, timelineVersion = '' } = input
  const ctx = { rows, template, durations, copyLines }
  const current = readDirector(project)
  let doc = null
  let model = 'rules'
  let error = ''
  const status = llm?.getModelStatus?.() ?? { available: false }
  if (!mock && process.env.VWB_DIRECTOR_MOCK !== '1' && status.available) {
    try {
      const prompt = buildDirectorPrompt({ ...ctx, onlyKey, current })
      const result = await llm.complete({ system: prompt.system, messages: prompt.messages, maxTokens: 4096, temperature: 0.7, sessionId: 'vwb-' + (project.slug ?? '') + '-director', purpose: 'director' })
      doc = parseDirectorReply(result?.text ?? result?.content ?? '')
      model = result?.model ?? status.model ?? 'model'
    } catch (cause) {
      error = String(cause?.message ?? cause).slice(0, 200)
      doc = null
    }
  }
  const checked = doc ? validateDirector(doc, ctx) : ruleDirector(ctx)
  if (doc === null && error) checked.fixes.unshift(`模型导演失败（${error}），整片用规则导演`)
  let shots = checked.shots
  if (onlyKey && current?.shots) {
    // 单镜重导：其余镜沿用当前导演稿
    const fresh = shots.find((s) => s.key === onlyKey)
    shots = current.shots.map((s) => (s.key === onlyKey && fresh ? fresh : s))
    if (!shots.some((s) => s.key === onlyKey) && fresh) shots.push(fresh)
    if (!doc && fresh) {
      // 规则导演是确定性的：单镜重导时换一个构图/运动，免得「重导了也没变」
      const old = current.shots.find((s) => s.key === onlyKey)
      if (old && old.layout === fresh.layout) {
        const alt = DIRECTOR_LAYOUTS.filter((l) => l !== old.layout && lookOf(template).layouts.includes(l))
        fresh.layout = alt[0] ?? fresh.layout
        fresh.note = directorNote(fresh)
      }
    }
  }
  const record = { templateId: template?.id ?? '', templateName: template?.name ?? '', model, timelineVersion, onlyKey: onlyKey || null, fixes: checked.fixes, shots }
  return saveDirector(project, record)
}

/**
 * 导演稿 → shots.json 行里的 `_dir`（强调时刻换成绝对秒，对齐配音字幕时间）。
 * @param {any} shot 导演稿的一镜
 * @param {{start: number, end: number}} scene
 * @param {[string, number, number, string?][]} subs 时间线字幕（tl.subs）
 */
export function resolveDirectorShot(shot, scene, subs = []) {
  if (!shot) return null
  const start = Number(scene.start)
  const end = Number(scene.end)
  const mine = subs.filter((s) => s[3] === shot.key || (s[1] >= start - 1e-3 && s[2] <= end + 1e-3))
  const emphasis = []
  for (const e of shot.emphasis ?? []) {
    let at = null
    if (e.word) {
      for (const [text, a, b] of mine) {
        const idx = String(text).indexOf(e.word)
        if (idx >= 0) {
          const len = Math.max(1, [...String(text)].length)
          at = a + ((b - a) * idx) / len
          break
        }
      }
    }
    if (at === null && Number.isFinite(Number(e.at))) at = start + Number(e.at)
    if (at === null) at = start + (end - start) * 0.5
    emphasis.push({ kind: e.kind, word: e.word ?? '', t: Math.round(Math.min(end, Math.max(start, at)) * 1000) / 1000 })
  }
  return {
    layout: shot.layout,
    camera: shot.camera,
    enter: shot.enter,
    exit: shot.exit,
    captionAnim: shot.captionAnim,
    emphasis,
    decor: shot.decor ?? [],
    point: shot.point ?? '',
    transition: shot.transition ?? 'cut',
  }
}
