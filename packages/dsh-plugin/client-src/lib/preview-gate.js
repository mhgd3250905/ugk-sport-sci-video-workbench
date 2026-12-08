/**
 * P3 分镜预览：逐镜进度与「预览通过」门控（纯函数，可单测）。
 */

/** 从 GET /chat/progress 的结果推导界面进度。 */
export function derivePreviewProgress(progress) {
  const total = Number(progress?.total) || 0
  const shots = progress?.shots && typeof progress.shots === 'object' ? progress.shots : {}
  const fromShots = Object.values(shots).filter((shot) => shot?.ok === true).length
  const passed = Object.keys(shots).length > 0 ? fromShots : Number(progress?.passed) || 0
  const allPassed = progress?.allPassed === true || (total > 0 && passed === total)
  return {
    total,
    passed,
    allPassed,
    pending: Math.max(0, total - passed),
    label: total === 0 ? '还没有分镜' : `${passed}/${total} 逐镜通过`,
    gateEnabled: total > 0 && allPassed,
  }
}

/** 「预览通过」按钮状态：只有全部逐镜通过才可点。 */
export function canClickPreviewGate(progress) {
  return derivePreviewProgress(progress).gateEnabled
}

/** 单镜状态文案。 */
export function shotStateLabel(shot) {
  if (!shot) return '待看'
  if (shot.ok === true) return '已通过'
  if (shot.ok === false) return '要改'
  return '待看'
}
