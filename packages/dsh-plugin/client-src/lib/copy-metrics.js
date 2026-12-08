/**
 * 口播稿页的估时与分段（P2-A）。纯函数，可单测；UI 与测试共用。
 */

/** 汉字数：去掉 | ^ 标记与空白后的字符数。 */
export function spokenChars(text) {
  // 只算汉字/字母/数字：去掉 | ^ 标记、空白与标点（标点不占播报时长）
  return String(text ?? '')
    .replace(/[|^]/g, '')
    .replace(/[\s，。！？；：、,.!?;:\u2026—·「」『』“”‘’()（）【】《》]/g, '').length
}

/**
 * 单句估时（秒）：静音 Tag 用其 silent；否则 汉字/5 + 0.35s，最少 0.4s。
 * @param {{text?: string, silent?: number|null}} line
 */
export function estimateLineSeconds(line) {
  const silent = Number(line?.silent)
  if (Number.isFinite(silent) && silent > 0) return silent
  const chars = spokenChars(line?.text)
  if (chars === 0) return 0
  return Math.max(0.4, Math.round((chars / 5 + 0.35) * 10) / 10)
}

/** 整稿总估时（秒）。 */
export function estimateTotalSeconds(lines) {
  const list = Array.isArray(lines) ? lines : []
  return Math.round(list.reduce((sum, line) => sum + estimateLineSeconds(line), 0) * 10) / 10
}

/**
 * 分段：把连续句按每段最多 perSegment 句切成段（段名 第N段），返回
 * [{ index, name, items, seconds }]。
 * @param {Array<{id: string, text?: string, silent?: number|null}>} items
 * @param {number} [perSegment]
 */
export function segmentLines(items, perSegment = 4) {
  const list = Array.isArray(items) ? items : []
  const size = Math.max(1, Math.floor(Number(perSegment) || 4))
  const out = []
  for (let start = 0; start < list.length; start += size) {
    const chunk = list.slice(start, start + size)
    out.push({
      index: out.length + 1,
      name: `第${out.length + 1}段`,
      items: chunk,
      seconds: Math.round(chunk.reduce((sum, line) => sum + estimateLineSeconds(line), 0) * 10) / 10,
    })
  }
  return out
}

/** 估时条颜色：≤90s 绿，>90s 红。 */
export function estimateTone(totalSeconds) {
  return Number(totalSeconds) <= 90 ? 'ok' : 'over'
}
