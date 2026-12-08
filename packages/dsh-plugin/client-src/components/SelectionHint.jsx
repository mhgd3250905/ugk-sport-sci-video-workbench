/**
 * UI v2 · 选中提示条（P1）。
 *
 * 画布上选中对象后浮出的小条（docs/UI-V2.md §3）：
 *  「已选 N 项」+「@ 发给 AI」（把对话坞输入框聚焦，引用标签已经自动挂上）+「取消选择」。
 * 纯展示；选中/取消由 StagePage 管，AI 只改被引用的对象。
 */
import React from 'react'
import Icon from './Icons.jsx'

export default function SelectionHint({ selected = [], onAsk, onClear }) {
  const count = Array.isArray(selected) ? selected.length : 0
  if (count === 0) return null
  const preview = selected.slice(0, 4)
  return (
    <div className="vwb-sel-hint" role="status" aria-live="polite">
      <span className="vwb-sel-hint-count">
        已选 <strong>{count}</strong> 项
      </span>
      <span className="vwb-sel-hint-ids" title={selected.join('、')}>
        {preview.map((id) => (
          <code key={id}>@{id}</code>
        ))}
        {count > preview.length ? <span>…</span> : null}
      </span>
      <span className="vwb-sel-hint-tip">AI 只改选中的对象</span>
      <span className="vwb-sel-hint-actions">
        <button
          type="button"
          className="vwb-btn vwb-btn--primary vwb-btn--xs"
          onClick={() => onAsk?.()}
          title="把焦点放到对话坞输入框；引用标签已经挂在坞上方"
        >
          <Icon name="spark" size={11} />
          @ 发给 AI
        </button>
        <button type="button" className="vwb-btn vwb-btn--xs" onClick={() => onClear?.()}>
          取消选择
        </button>
      </span>
    </div>
  )
}
