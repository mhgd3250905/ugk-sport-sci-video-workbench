/**
 * P4-E 项目列表 UI-V2 口径：6 个阶段 / 5 个关卡。
 * 阶段→工位映射复用 chat.js 的 STAGE_STATION，不另写一套。
 */
import { STAGE_STATION, previewProgress, readChatState } from './chat.js'

export const V2_STAGES = Object.freeze([
  { key: 'topic', name: '选题', stageId: 'brief', gate: '定题' },
  { key: 'script', name: '口播稿', stageId: 'copy', gate: '口播定稿' },
  { key: 'storyboard', name: '分镜', stageId: 'storyboard', gate: '分镜定稿' },
  { key: 'preview', name: '分镜预览', station: STAGE_STATION.preview, gate: '预览通过' },
  { key: 'produce', name: '出片', stageId: 'mux' },
  { key: 'final', name: '成片确认', stageId: 'qc', gate: '成片通过' },
])

const STATE_TEXT = {
  done: '已定',
  needs_review: '待开哥确认',
  running: '进行中',
  failed: '出错',
  todo: '待定',
}

/**
 * 从项目对象算 6 阶段视图。
 * @param {any} project core Project
 * @param {{previewAllPassed?: boolean, previewConfirmed?: boolean}} [overrides] 测试注入
 */
export function projectV2View(project, overrides = {}) {
  const stageState = (stageId) => project?.stage?.(stageId)?.state ?? 'todo'
  const chat = overrides.previewConfirmed === undefined ? readChatState(project) : { previewConfirmed: overrides.previewConfirmed }
  let allPassed = overrides.previewAllPassed
  if (allPassed === undefined) {
    try {
      allPassed = previewProgress(project).allPassed
    } catch {
      allPassed = false
    }
  }
  const previewConfirmed = Boolean(chat?.previewConfirmed)
  const states = V2_STAGES.map((stage) => {
    let state = 'todo'
    if (stage.key === 'preview') {
      state = previewConfirmed ? 'done' : allPassed ? 'needs_review' : 'todo'
    } else if (stage.key === 'produce') {
      const render = stageState('render')
      const mux = stageState('mux')
      if (mux === 'done') state = 'done'
      else if (render === 'failed' || mux === 'failed') state = 'failed'
      else if (render === 'running' || mux === 'running') state = 'running'
      else state = 'todo'
    } else {
      state = stageState(stage.stageId)
      if (state === 'needs_review') state = 'needs_review'
    }
    return { key: stage.key, name: stage.name, gate: stage.gate ?? '', state, stateText: STATE_TEXT[state] ?? '待定' }
  })
  const done = states.filter((stage) => stage.state === 'done').length
  const counts = { done, needs_review: 0, running: 0, failed: 0, todo: 0 }
  for (const stage of states) {
    if (stage.state === 'done') continue
    counts[stage.state] = (counts[stage.state] ?? 0) + 1
  }
  const nextStage = states.find((stage) => stage.state !== 'done') ?? null
  const gateWaiting = nextStage && nextStage.gate && (nextStage.state === 'needs_review' || nextStage.key === 'final' || nextStage.key === 'preview') ? nextStage : null
  const nextText = !nextStage
    ? '6 个阶段已定 · 可以归档'
    : gateWaiting
      ? `等你点：${nextStage.gate}`
      : `下一步：${nextStage.name}`
  const waitingGate = states.find((stage) => stage.state === 'needs_review' && stage.gate)?.gate ?? ''
  return {
    total: V2_STAGES.length,
    done,
    stages: states,
    counts,
    next: nextStage
      ? { kind: gateWaiting ? 'gate' : 'stage', key: nextStage.key, name: nextStage.name, gate: nextStage.gate ?? '', text: nextText }
      : null,
    nextText,
    waitingGate,
    delivered: done === V2_STAGES.length,
  }
}
