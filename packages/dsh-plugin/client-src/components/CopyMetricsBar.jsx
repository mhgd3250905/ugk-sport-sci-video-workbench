/**
 * 文案实时指标条（契约 §3.1 顶部）：
 * 总字数 / 口播秒 / 示范动作 n × 2.5 s / 估算总长 vs 90 s / 超预算变红。
 *
 * 字数与秒数全部来自接口的 metrics（analyze 接口实时算）；这里只做单位与阈值展示。
 * `countChars` 是逐句卡片要用的计字函数，规则与 core 相同：汉字 1、英文词/数字串 1、标点不计。
 */
import React from 'react'

/** 计字：与 core.countChars 一致（只用于每句卡片展示，合计以接口 metrics 为准）。 */
export function countChars(text) {
  const cleaned = String(text ?? '').replace(/[|^]/g, '')
  const han = (cleaned.match(/[\u4e00-\u9fff]/g) ?? []).length
  const latin = (cleaned.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+(?:\.\d+)?/g) ?? []).length
  return han + latin
}

/** 秒数保留 1 位；整数时省略 .0，便于读。 */
export function formatSeconds(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '0'
  return Number.isInteger(number) ? String(number) : number.toFixed(1)
}

const EMPTY_METRICS = {
  chars: 0,
  lines: 0,
  silentLines: 0,
  spokenSeconds: 0,
  demoActions: 0,
  demoSec: 2.5,
  estimatedSeconds: 3,
  maxSec: 90,
  maxChars: 410,
  ok: true,
  overChars: 0,
  overSeconds: 0,
}

export default function CopyMetricsBar({ metrics, analyzing = false }) {
  const data = metrics ?? EMPTY_METRICS
  const overChars = Number(data.overChars) || 0
  const overSeconds = Number(data.overSeconds) || 0
  const over = overChars > 0 || overSeconds > 0
  const budgetText = over
    ? `超预算：${[
        overChars > 0 ? `${overChars} 字` : '',
        overSeconds > 0 ? `${formatSeconds(overSeconds)} s` : '',
      ]
        .filter(Boolean)
        .join(' / ')}`
    : '在预算内'

  return (
    <section
      className="vwb-metrics"
      data-over={over ? 'true' : 'false'}
      aria-label="文案实时指标"
    >
      <div className="vwb-metric">
        <span className="vwb-metric-label">总字数</span>
        <span className="vwb-metric-value">
          <strong>{data.chars}</strong>
          <span className="vwb-metric-unit">/ {data.maxChars} 字</span>
        </span>
      </div>

      <div className="vwb-metric">
        <span className="vwb-metric-label">口播秒</span>
        <span className="vwb-metric-value">
          <strong>{formatSeconds(data.spokenSeconds)}</strong>
          <span className="vwb-metric-unit">s</span>
        </span>
      </div>

      <div className="vwb-metric">
        <span className="vwb-metric-label">示范动作</span>
        <span className="vwb-metric-value">
          <strong>{data.demoActions}</strong>
          <span className="vwb-metric-unit">
            个 × {formatSeconds(data.demoSec)} s
          </span>
        </span>
      </div>

      <div className="vwb-metric">
        <span className="vwb-metric-label">估算总长</span>
        <span className="vwb-metric-value">
          <strong>{formatSeconds(data.estimatedSeconds)}</strong>
          <span className="vwb-metric-unit">s / {data.maxSec} s</span>
        </span>
      </div>

      <div className="vwb-metric vwb-metric--status" role="status" aria-live="polite">
        <span className="vwb-metric-badge" data-over={over ? 'true' : 'false'}>
          {over ? '⚠ ' : '✓ '}
          {budgetText}
        </span>
        {analyzing ? (
          <span className="vwb-metric-analyzing">
            <span className="vwb-dot vwb-dot--pulse" aria-hidden="true" />
            实时检查中…
          </span>
        ) : (
          <span className="vwb-metric-analyzing vwb-muted">
            {data.lines} 句口播{data.silentLines > 0 ? ` · ${data.silentLines} 句静音` : ''}
          </span>
        )}
      </div>
    </section>
  )
}
