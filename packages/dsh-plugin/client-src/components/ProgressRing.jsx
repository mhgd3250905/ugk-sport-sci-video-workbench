/**
 * 进度环：SVG + stroke-dasharray，不依赖任何图表库。
 * 中心显示 done/total（契约：项目卡显示进度环 done/total）。
 */
import React from 'react'
import { percent } from './Utils.jsx'

export default function ProgressRing({ done = 0, total = 0, size = 56 }) {
  const value = Math.max(0, Math.min(Number(done) || 0, Number(total) || 0))
  const sum = Math.max(0, Number(total) || 0)
  const ratio = sum > 0 ? value / sum : 0
  const radius = 23
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - ratio)
  const tone = sum > 0 && value === sum ? 'ok' : 'brand'
  const pct = percent(value, sum)

  return (
    <div
      className="vwb-ring"
      role="img"
      aria-label={sum > 0 ? `已完成 ${value} / ${sum} 个阶段（${pct}%）` : '还没有阶段数据'}
    >
      <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
        <circle className="vwb-ring-track" cx="28" cy="28" r={radius} strokeWidth="4.6" />
        <circle
          className="vwb-ring-value"
          data-tone={tone === 'ok' ? 'ok' : undefined}
          cx="28"
          cy="28"
          r={radius}
          strokeWidth="4.6"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="vwb-ring-center" aria-hidden="true">
        <strong>{value}</strong>
        <span>/{sum}</span>
      </span>
    </div>
  )
}
