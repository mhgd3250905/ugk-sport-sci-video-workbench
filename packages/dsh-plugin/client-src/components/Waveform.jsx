/**
 * 时间线的波形条（契约 §7.2）。
 *
 * 数据是接口给的 `peaks: number[]`（0..1，160 个桶），这里**不重采样、不改数值**，
 * 只负责把每个桶画成一根竖线：
 *  - 一根 `<path>` 拼完所有竖线，`vector-effect="non-scaling-stroke"` + `preserveAspectRatio="none"`，
 *    所以不管横着拉多宽，线宽始终是 1px，不会变成一团色块；
 *  - 静音段没有音频文件 → 画灰斜纹 + 「静音」标签；
 *  - `peaks` 为空（还没配音 / 文件缺失）→ 占位一句「没有波形」，不假装有数据。
 */
import React from 'react'

const VIEW_HEIGHT = 100
const MIN_BAR = 2

/** 把 peaks 拼成一条 path（每根竖线是 M/L 两段）。 */
function buildPath(peaks) {
  const parts = []
  for (let index = 0; index < peaks.length; index += 1) {
    const value = Math.max(0, Math.min(1, Number(peaks[index]) || 0))
    const height = Math.max(MIN_BAR, value * (VIEW_HEIGHT - 8))
    const top = (VIEW_HEIGHT - height) / 2
    const bottom = (VIEW_HEIGHT + height) / 2
    const x = index + 0.5
    parts.push(`M${x} ${top.toFixed(2)}L${x} ${bottom.toFixed(2)}`)
  }
  return parts.join('')
}

export default function Waveform({ peaks, silent = false, title }) {
  const list = Array.isArray(peaks) ? peaks : []

  if (silent) {
    return (
      <span className="vwb-tl-wave vwb-tl-wave--silent" aria-hidden="true">
        <span className="vwb-tl-wave-tag">静音</span>
      </span>
    )
  }

  if (list.length === 0) {
    return (
      <span className="vwb-tl-wave vwb-tl-wave--empty" aria-hidden="true">
        <span className="vwb-tl-wave-tag">没有波形</span>
      </span>
    )
  }

  return (
    <svg
      className="vwb-tl-wave"
      viewBox={`0 0 ${list.length} ${VIEW_HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <path
        d={buildPath(list)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
