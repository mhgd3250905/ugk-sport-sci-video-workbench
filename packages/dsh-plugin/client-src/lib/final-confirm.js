/**
 * P4-C ⑥ 成片确认：播放器/质检摘要/关卡/时间点→镜头（纯函数，可单测）。
 */

/** 播放器只在「真的成片且非占位画面」时出现（以 final.meta.picture.source 为准）。 */
export function playerState(final) {
  const exists = final?.exists !== false && Boolean(final?.file || final?.name || final?.url)
  const pictureSource = String(final?.picture?.source ?? '')
  const placeholder = /placeholder/i.test(pictureSource) || /placeholder/i.test(String(final?.mode ?? ''))
  const hasPlayer = exists && !placeholder && Boolean(final?.url)
  return {
    hasPlayer,
    placeholder,
    exists,
    reason: !exists ? '还没有成片' : placeholder ? '成片是占位画面（placeholder），不算真画面' : !final?.url ? '成片没有可播放地址' : '',
    file: String(final?.file ?? final?.name ?? ''),
    pictureSource,
    pictureVersion: String(final?.picture?.version ?? ''),
    mixVersion: String(final?.mix?.version ?? ''),
    durationSeconds: Number(final?.durationSeconds) || 0,
  }
}

/**
 * 占位框提示（Hark 2026-12-09）：用户确认后缺素材的镜用占位框出片，⑥要醒目说清是哪几镜。
 * 来源：getFinal 的 placeholders（= final.meta.placeholders），没有就看 final.placeholders / qc.placeholders。
 */
export function placeholderNotice(bundle) {
  const raw = bundle?.placeholders ?? bundle?.final?.placeholders ?? bundle?.qc?.placeholders ?? []
  const keys = Array.isArray(raw) ? raw.map(String).filter(Boolean) : []
  if (keys.length === 0) return null
  return { count: keys.length, keys, text: `本片 ${keys.length} 镜为占位框（${keys.join('、')}）：这几镜缺素材，补齐后重出画面才是正式成片。` }
}

/** 质检摘要行：至少 时长/响度/真峰/字幕/禁词；缺项如实写未提供，不自造。 */
const REQUIRED_QC = [
  { key: 'duration', label: '时长', match: (check) => /duration|时长/i.test(check.id ?? '') || /时长/.test(check.label ?? '') },
  { key: 'loudness', label: '响度', match: (check) => /loud/i.test(check.id ?? '') || /响度/.test(check.label ?? '') },
  { key: 'truePeak', label: '真峰', match: (check) => /peak/i.test(check.id ?? '') || /真峰/.test(check.label ?? '') },
  { key: 'subtitles', label: '字幕', match: (check) => /sub|字幕/.test(`${check.id ?? ''} ${check.label ?? ''}`) },
  { key: 'banned', label: '禁词', match: (check) => /word|banned|禁词/.test(`${check.id ?? ''} ${check.label ?? ''}`) },
]

export function qcSummary(qc) {
  const checks = Array.isArray(qc?.checks) ? qc.checks : []
  const rows = REQUIRED_QC.map((required) => {
    const check = checks.find((item) => required.match(item))
    if (!check) {
      return { key: required.key, label: required.label, ok: null, tone: 'missing', expected: '', actual: '', note: 'QC 报告无此项' }
    }
    const level = String(check.level ?? 'error')
    const tone = check.ok ? 'pass' : level === 'warn' ? 'warn' : 'error'
    return {
      key: required.key,
      label: required.label,
      id: String(check.id ?? ''),
      ok: check.ok === true,
      tone,
      expected: String(check.expected ?? ''),
      actual: String(check.actual ?? ''),
      note: '',
    }
  })
  const errors = checks.filter((check) => check?.ok === false && String(check.level ?? 'error') === 'error')
  const warnings = checks.filter((check) => check?.ok === false && String(check.level ?? '') === 'warn')
  return { exists: qc?.exists === true, ok: qc?.ok, rows, errorCount: errors.length, warningCount: warnings.length, errors, warnings, checks }
}

/** 「成片通过」是否可点：人点 + 无 QC error；已通过则显示已通过。 */
export function filmGateState({ qc, approved }) {
  const summary = qcSummary(qc)
  if (!summary.exists) return { canApprove: false, state: 'no-qc', reason: '还没跑 QC：回⑤合成跑完 QC 再点成片通过' }
  if (summary.errorCount > 0) return { canApprove: false, state: 'qc-error', reason: `QC 有 ${summary.errorCount} 项 error，修到通过后才能点成片通过` }
  if (approved) return { canApprove: false, state: 'approved', reason: '成片已通过（人点过）' }
  return { canApprove: true, state: 'ready', reason: '' }
}

/** 时间点 → 所在镜头 key（用时间线 scenes 真字段 start/end）。 */
export function timeToShot(timelineView, seconds) {
  const at = Number(seconds)
  if (!Number.isFinite(at) || at < 0) return null
  const shots = timelineView?.tracks?.find((track) => track.kind === 'shot')?.segments ?? []
  const hit = shots.find((segment) => at >= segment.start && at < segment.start + segment.duration)
  return hit ? { key: hit.id, start: hit.start, end: hit.start + hit.duration } : null
}

/** 时间点标签：@[mm:ss.cc] 镜 @key */
export function changeTag(seconds, shot) {
  const total = Math.max(0, Number(seconds) || 0)
  const minute = Math.floor(total / 60)
  const rest = (total % 60).toFixed(2).padStart(5, '0')
  const time = `${String(minute).padStart(2, '0')}:${rest}`
  return { time, text: `@[${time}] 镜 @${shot?.key ?? '未知镜'}`, shotKey: shot?.key ?? '' }
}

/**
 * AI 回复只取建议返回哪一阶段：忽略任何关卡动作字段（approve/pass/gate 等）。
 * @param {any} reply
 */
export function stageAdviceFromReply(reply) {
  const raw = typeof reply === 'string' ? reply : String(reply?.text ?? reply?.message ?? '')
  const stage = String(reply?.suggestStage ?? reply?.stage ?? '').trim()
  const ignoredActions = []
  if (reply && typeof reply === 'object') {
    for (const key of Object.keys(reply)) {
      if (/approve|gate|pass|关卡|归档|archive/i.test(key)) ignoredActions.push(key)
    }
  }
  return {
    suggestion: raw,
    stage,
    ignoredActions,
    didApplyGateAction: false,
  }
}
