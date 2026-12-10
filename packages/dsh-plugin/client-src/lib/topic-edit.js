/**
 * 选题卡「只改被 @ 的字段」（Hark 2026-12-09，开哥：「我分明是@修改受众但是直接当做是改选题了」）。
 *
 * - parseFieldMentions：认出输入里的 @audience / @受众 等字段引用；
 * - latestTopicCard：取本阶段最近一张可解析的选题卡（未定题的卡也算）；
 * - mergeTopicCard：AI 回来的新卡只采用被 @ 字段（questions 跟新卡），其余字段一律用旧卡原值兜底，
 *   这样就算模型越界重写了钩子/论点/结构/App，界面上也不会变。
 */

export const TOPIC_FIELDS = ['title', 'audience', 'hook', 'claim', 'style', 'app', 'assets']

export const TOPIC_FIELD_LABEL = {
  title: '标题',
  audience: '受众',
  hook: '钩子',
  claim: '论点',
  structure: '结构',
  style: '语言风格',
  app: '片尾App',
  assets: '素材',
}

const ALIASES = {
  title: ['title', '标题', '题目'],
  audience: ['audience', '受众', '观众', '人群'],
  hook: ['hook', '钩子', '开头', '开头句'],
  claim: ['claim', '论点', '观点'],
  structure: ['structure', '结构'],
  style: ['style', '语言风格', '风格'],
  app: ['app', '片尾app', '片尾', '片尾 app'],
  assets: ['assets', '素材', '动作库素材', '动作'],
}

const LOOKUP = new Map()
for (const [field, names] of Object.entries(ALIASES)) {
  for (const name of names) LOOKUP.set(name.toLowerCase().replace(/\s+/g, ''), field)
}

/** 输入文字里的 @字段 → 字段 id 列表（去重，按出现顺序）。 */
export function parseFieldMentions(text) {
  const out = []
  const re = /[@＠]\s*([A-Za-z]+|[\u4e00-\u9fa5A-Za-z]{1,6})/g
  let match = re.exec(String(text ?? ''))
  while (match) {
    const raw = match[1].toLowerCase()
    // 中文后面可能直接跟正文（@受众因为工作…）：从长到短试前缀
    let field = null
    for (let len = raw.length; len >= 1 && !field; len -= 1) field = LOOKUP.get(raw.slice(0, len)) ?? null
    if (field && !out.includes(field)) out.push(field)
    match = re.exec(String(text ?? ''))
  }
  return out
}

/** 最近一张可解析的选题卡的值（没有就 null）。 */
export function latestTopicCard(messages) {
  const list = Array.isArray(messages) ? messages : []
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const blocks = list[i]?.blocks ?? []
    for (let j = blocks.length - 1; j >= 0; j -= 1) {
      const block = blocks[j]
      if (block?.type === 'card' && block.value && typeof block.value === 'object' && !block.error) return block.value
    }
  }
  return null
}

/** 新卡只采用 fields 里的字段（+ questions），其余照旧卡。 */
export function mergeTopicCard(previous, next, fields) {
  if (!previous || typeof previous !== 'object') return next
  if (!next || typeof next !== 'object') return previous
  const allow = new Set((fields ?? []).filter((f) => TOPIC_FIELDS.includes(f)))
  if (allow.size === 0) return next
  const merged = { ...previous }
  for (const field of allow) if (next[field] !== undefined) merged[field] = next[field]
  merged.questions = Array.isArray(next.questions) ? next.questions : previous.questions ?? []
  if (!merged.type) merged.type = 'topic'
  return merged
}

/** 两张卡里哪些字段变了（给卡片标「已改」用）。 */
export function changedTopicFields(previous, next) {
  if (!previous || !next) return []
  return TOPIC_FIELDS.filter((f) => JSON.stringify(previous[f] ?? null) !== JSON.stringify(next[f] ?? null))
}
