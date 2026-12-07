/**
 * 空态 / 错误态的统一壳：图标 + 标题 + 人话说明 + 操作按钮。
 * 文案照 UI-SPEC §6「空状态与出错提示」的写法：哪一步、为什么、怎么办。
 */
import React from 'react'
import Icon from './Icons.jsx'

export default function EmptyState({ icon = 'inbox', title, text, actions, tone = 'brand' }) {
  const iconTone = tone === 'bad' ? 'var(--vwb-bad)' : undefined
  return (
    <div className="vwb-empty">
      <span
        className="vwb-empty-icon"
        aria-hidden="true"
        style={iconTone ? { color: iconTone, background: 'var(--vwb-bad-soft)' } : undefined}
      >
        <Icon name={icon} size={22} />
      </span>
      <h3 className="vwb-empty-title">{title}</h3>
      {text ? <p className="vwb-empty-text">{text}</p> : null}
      {actions ? <div className="vwb-empty-actions">{actions}</div> : null}
    </div>
  )
}

export function ErrorPanel({ title = '没能加载出来', message, onRetry, retryLabel = '重试' }) {
  return (
    <div className="vwb-error-panel" role="alert">
      <div className="vwb-error-title">
        <Icon name="alert" size={15} />
        {title}
      </div>
      <p className="vwb-error-detail">{message}</p>
      {onRetry ? (
        <button type="button" className="vwb-btn vwb-btn--sm" onClick={onRetry}>
          {retryLabel}
        </button>
      ) : null}
    </div>
  )
}
