/**
 * 骨架屏：数据没回来前先把版式占住，避免页面跳动。
 */
import React from 'react'

export function ProjectGridSkeleton({ count = 6 }) {
  return (
    <div className="vwb-skel-page" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="vwb-skel vwb-skel--card" key={index} />
      ))}
    </div>
  )
}

export function InlineSkeleton({ lines = 3 }) {
  return (
    <div aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Array.from({ length: lines }, (_, index) => (
        <div
          className="vwb-skel vwb-skel-line"
          key={index}
          style={{ width: `${88 - index * 12}%` }}
        />
      ))}
    </div>
  )
}

export function BoardSkeleton() {
  return (
    <div className="vwb-board" aria-hidden="true">
      <div className="vwb-skel" style={{ height: 132, borderRadius: 14 }} />
      <InlineSkeleton lines={2} />
      <div className="vwb-skel-page">
        {Array.from({ length: 8 }, (_, index) => (
          <div className="vwb-skel" key={index} style={{ height: 118, borderRadius: 11 }} />
        ))}
      </div>
    </div>
  )
}

export function SettingsSkeleton() {
  return (
    <div className="vwb-settings" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div className="vwb-skel" key={index} style={{ height: 180, borderRadius: 14 }} />
      ))}
    </div>
  )
}

export function PageLoading({ label = '正在加载…' }) {
  return (
    <div className="vwb-empty" role="status" aria-live="polite">
      <div className="vwb-skel" style={{ width: 160, height: 14 }} />
      <p className="vwb-muted" style={{ fontSize: 12 }}>
        {label}
      </p>
    </div>
  )
}
