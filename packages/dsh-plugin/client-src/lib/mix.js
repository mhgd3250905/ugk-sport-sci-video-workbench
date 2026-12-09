/**
 * P4-B 合成：合成成片 = 混音 → 渲染 → QC 的脚本化顺序，未改的上游不重跑。
 */

export const MIX_STEPS = Object.freeze([
  { key: 'mix', label: '混音' },
  { key: 'render', label: '渲染' },
  { key: 'qc', label: 'QC' },
])

/**
 * 计划合成步骤（skip = 输入版本没变，复用已有产物）。
 * @param {{timeline?: any, mix?: any, render?: any, force?: boolean}} input
 */
export function planMixSteps(input = {}) {
  const timeline = input.timeline ?? {}
  const mix = input.mix ?? {}
  const render = input.render ?? {}
  const timelineVersion = String(timeline.timelineVersion ?? timeline.version ?? '')
  const mixTimelineVersion = String(mix.timelineVersion ?? '')
  const mixVersion = String(mix.version ?? mix.mixVersion ?? '')
  const renderMixVersion = String(render.mixVersion ?? '')
  const renderPictureVersion = String(render.pictureVersion ?? '')
  const pictureVersion = String(input.pictureVersion ?? timeline.pictureVersion ?? '')
  const force = input.force === true
  const mixSame = !force && mixTimelineVersion !== '' && mixTimelineVersion === timelineVersion
  const renderSame =
    !force &&
    renderMixVersion !== '' &&
    renderMixVersion === mixVersion &&
    renderPictureVersion !== '' &&
    renderPictureVersion === pictureVersion
  return MIX_STEPS.map((step) => {
    let action = 'run'
    let reason = ''
    if (step.key === 'mix' && mixSame) {
      action = 'skip'
      reason = `混音已对应当前 timelineVersion（${timelineVersion}），复用不重跑`
    }
    if (step.key === 'render' && renderSame) {
      action = 'skip'
      reason = '渲染的混音/画面版本未变，复用不重跑'
    }
    if (step.key === 'qc' && force !== true) {
      // QC 每次合成后都跑：它是判据，不做版本复用
      action = 'run'
      reason = ''
    }
    return { ...step, action, reason }
  })
}

/**
 * QC 失败 → 问题卡（项目、实测值、阈值、原始英文错误）。
 * @param {{project?: string, checks?: any[], error?: string}} report
 */
export function qcProblemCard(report) {
  const checks = Array.isArray(report?.checks) ? report.checks : []
  const toItem = (check, index) => ({
    kind: 'qc',
    id: String(check.id ?? check.key ?? `check-${index + 1}`),
    project: String(report?.project ?? report?.slug ?? ''),
    label: String(check.label ?? check.id ?? ''),
    measured: String(check.actual ?? ''),
    threshold: String(check.expected ?? ''),
    rawError: String(check.error ?? report?.error ?? check.message ?? ''),
    level: String(check.level ?? (check.ok === false ? 'error' : 'info')),
  })
  const items = checks.filter((check) => check && check.ok === false && String(check.level ?? 'error') === 'error').map(toItem)
  const warnings = checks.filter((check) => check && check.ok === false && String(check.level ?? '') === 'warn').map(toItem)
  return { ok: items.length === 0, items, warnings }
}
