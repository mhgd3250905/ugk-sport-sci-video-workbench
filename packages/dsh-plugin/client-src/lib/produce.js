/**
 * P4-A ⑤出片页：门控、子页签状态、重任务串行（纯函数，可单测）。
 */

export const PRODUCE_TABS = Object.freeze([
  { key: 'voice', label: '配音', stage: 'voice' },
  { key: 'timeline', label: '时间线', stage: 'timeline' },
  { key: 'render', label: '画面', stage: 'render' },
  { key: 'mix', label: '合成', stage: 'mix' },
])

/** 进入 ⑤ 必须 ④「预览通过」已点（服务端同样强制）。 */
export function canEnterProduce(chat) {
  return chat?.gates?.preview === true
}

/** 子页签状态：待跑 / 进行中 / 已完成 / 出错 / 待确认。 */
export function tabStatus(project, stageId) {
  const stage = (project?.stages ?? []).find((item) => item.id === stageId) ?? null
  if (!stage) return { state: 'idle', label: '待跑', tone: 'idle' }
  const mapping = {
    running: { label: '进行中', tone: 'running' },
    needs_review: { label: '待确认', tone: 'review' },
    done: { label: '已完成', tone: 'done' },
    error: { label: '出错', tone: 'error' },
    idle: { label: '待跑', tone: 'idle' },
  }
  const meta = mapping[stage.state] ?? mapping.idle
  return { state: stage.state, label: stage.label ?? meta.label, tone: meta.tone }
}

/**
 * 重任务串行：同一子页同时只允许一个任务在跑/排队。
 * @param {{stage?: string, status?: string}[]} jobs
 * @param {string} stage
 */
export function hasActiveJob(jobs, stage) {
  return (Array.isArray(jobs) ? jobs : []).some(
    (job) => String(job?.stage ?? '') === stage && ['pending', 'running'].includes(String(job?.status ?? '')),
  )
}

/** 点「单句重配/单镜重渲」前判断：本子页已有任务则拒绝。 */
export function canStartTask(jobs, stage) {
  return !hasActiveJob(jobs, stage)
}

/**
 * ⑤ 页引用结构：配音行 kind=voice id=原句 key；画面行 kind=render id=镜 id。
 * @param {{voiceLines?: any[], shots?: any[]}} input
 */
export function produceRefs(input = {}) {
  const voiceLines = Array.isArray(input.voiceLines) ? input.voiceLines : []
  const shots = Array.isArray(input.shots) ? input.shots : []
  return [
    ...voiceLines.map((line) => ({ kind: 'voice', id: String(line.key ?? ''), text: String(line.text ?? ''), seconds: Number(line.durationSeconds) || 0 })),
    ...shots.map((shot) => ({ kind: 'render', id: String(shot.id ?? ''), text: String(shot.text ?? ''), frameRel: shot.frameRel ?? null })),
  ]
}