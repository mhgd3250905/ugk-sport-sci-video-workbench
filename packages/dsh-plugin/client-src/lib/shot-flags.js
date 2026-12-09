/**
 * 分镜页镜级标记与计数（P3）：需重看 = 最近补丁命中的镜 ∪ 口播已变的镜。
 */
export function needsReviewIds(items) {
  const list = Array.isArray(items) ? items : []
  return list.filter((item) => item?.needsReview === true || item?.sayChanged === true).map((item) => item.id)
}

/** 头部计数文案：需重看 N 镜（去重）。 */
export function countNeedsReview(items) {
  return new Set(needsReviewIds(items)).size
}

/** 镜卡口播展示：tag/静音/占位「（无口播）」统一显示「（静音）」。 */
export function shotSayLabel(item) {
  const raw = String(item?.say ?? '').trim()
  if (item?.id === 'tag') return { text: '（静音）', silent: true }
  if (Number(item?.silent) > 0) return { text: '（静音）', silent: true }
  if (raw === '' || /^[（(]?无口播[)）]?$/.test(raw)) return { text: '（静音）', silent: true }
  return { text: raw, silent: false }
}
