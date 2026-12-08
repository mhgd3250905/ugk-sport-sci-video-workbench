/**
 * 横向进度条（配音页轮询队列时用）。
 *
 * 接口的 `progress.percent` 可能是 `null`（服务端还没报进度），这时走「不确定进度」动画，
 * 而不是假装 0%；`detail` 显示服务端给的最后一行日志。
 */
import React from 'react'

export default function ProgressTrack({ percent, label, detail, tone = 'brand' }) {
  const known = percent !== null && percent !== undefined && Number.isFinite(Number(percent))
  const value = known ? Math.max(0, Math.min(100, Math.round(Number(percent)))) : null

  return (
    <div className="vwb-progress">
      <div className="vwb-progress-head">
        <span className="vwb-progress-label" role="status" aria-live="polite">
          {label}
        </span>
        <span className="vwb-progress-value">{value === null ? '进行中…' : `${value}%`}</span>
      </div>
      <div
        className="vwb-progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value === null ? undefined : value}
        data-indeterminate={value === null ? 'true' : 'false'}
        data-tone={tone}
      >
        <span
          className="vwb-progress-fill"
          style={value === null ? undefined : { width: `${value}%` }}
        />
      </div>
      {detail ? <p className="vwb-progress-detail">{detail}</p> : null}
    </div>
  )
}
