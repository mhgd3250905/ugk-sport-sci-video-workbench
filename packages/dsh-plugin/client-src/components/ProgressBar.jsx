/**
 * 进度可视化：
 *  - SegmentedBar：项目卡上的 14 段条（按各状态数量分配宽度，不伪造阶段顺序）
 *  - StageStrip：看板顶部按真实阶段状态逐段着色
 */
import React from 'react'
import { percent } from './Utils.jsx'

const TONES = ['done', 'needs_review', 'running', 'failed', 'todo']
const TONE_CLASS = { done: 'ok', needs_review: 'warn', running: 'run', failed: 'bad', todo: 'todo' }

export function SegmentedBar({ counts = {}, total = 0, label }) {
  const sum = Object.values(counts).reduce((acc, value) => acc + (Number(value) || 0), 0)
  const segments = TONES.map((key) => ({ key, value: Number(counts[key]) || 0 })).filter(
    (item) => item.value > 0,
  )
  const aria =
    label ??
    `进度：已定 ${counts.done ?? 0}，待确认 ${counts.needs_review ?? 0}，进行中 ${
      counts.running ?? 0
    }，失败 ${counts.failed ?? 0}，待定 ${counts.todo ?? 0}（共 ${total || sum} 个阶段）`
  return (
    <div className="vwb-segbar" role="img" aria-label={aria}>
      {segments.length === 0 ? <span className="vwb-seg" data-tone="todo" /> : null}
      {segments.map((segment) => (
        <span
          key={segment.key}
          className="vwb-seg"
          data-tone={TONE_CLASS[segment.key]}
          style={{ flexGrow: segment.value }}
        />
      ))}
    </div>
  )
}

export function StageStrip({ stages = [] }) {
  const ordered = [...stages].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  const done = ordered.filter((stage) => stage.state === 'done').length
  return (
    <div
      className="vwb-segbar"
      role="img"
      aria-label={`14 阶段进度：已完成 ${done} / ${ordered.length}（${percent(done, ordered.length)}%）`}
    >
      {ordered.map((stage) => (
        <span
          key={stage.id}
          className="vwb-seg"
          data-tone={TONE_CLASS[stage.state] ?? 'todo'}
          title={`${stage.order} ${stage.title} · ${stage.stateLabel ?? ''}`}
        />
      ))}
    </div>
  )
}
