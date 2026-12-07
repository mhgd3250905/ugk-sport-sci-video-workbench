/**
 * 阶段状态标签：全局唯一的状态色/文案来源（UI-SPEC §2）。
 * 文案优先用接口给的 stateLabel，只有兜底时才用本地映射，避免两边不一致。
 */
import React from 'react'
import { STATE_TONE } from './Utils.jsx'

export const STATE_META = {
  todo: { label: '待定', tone: 'todo' },
  running: { label: '进行中', tone: 'run' },
  needs_review: { label: '待开哥确认', tone: 'warn' },
  done: { label: '已定', tone: 'ok' },
  failed: { label: '失败', tone: 'bad' },
}

export function stateTone(state) {
  return STATE_TONE[state] ?? 'todo'
}

export default function StatusPill({ state, label, className = '' }) {
  const meta = STATE_META[state] ?? STATE_META.todo
  return (
    <span
      className={`vwb-pill ${className}`}
      data-tone={meta.tone}
      title={`状态：${label || meta.label}`}
    >
      <span className="vwb-pill-dot" aria-hidden="true" />
      {label || meta.label}
    </span>
  )
}
