/**
 * 样帧黑场判定（P3）：用 ffmpeg blackframe 的 pblack（灰度过暗像素占比）判黑场。
 * 实测（EP.05 2.43s）：坏帧 pblack=99，好帧（09-19 成片）pblack=91 → 阈值 95。
 * 不用 YAVG/YMAX 极值：暗主题好帧 YAVG 仅 ~20–33，用 40 会误杀好帧。
 */

/** 从 ffmpeg blackframe 输出里取 pblack（%）。 */
export function parseFramePblack(text) {
  const match = /pblack:(\d+)/.exec(String(text ?? ''))
  return match ? Number(match[1]) : null
}

/** pblack ≥ 95（默认）判黑场；取不到数据时不判黑场（交给后续人工/重试）。 */
export function isBlankFramePblack(pblack, threshold = 95) {
  const value = Number(pblack)
  if (!Number.isFinite(value)) return false
  return value >= threshold
}
