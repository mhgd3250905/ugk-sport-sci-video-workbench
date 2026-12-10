/**
 * UI v2 · 选中提示条（P1）。
 *
 * 画布上选中对象后浮出的小条（docs/UI-V2.md §3）：
 *  「已选 N 项」+「@ 发给 AI」（把对话坞输入框聚焦，引用标签已经自动挂上）+「取消选择」。
 * 纯展示；选中/取消由 StagePage 管，AI 只改被引用的对象。
 */
import React, { useLayoutEffect, useRef, useState } from 'react'
import Icon from './Icons.jsx'

const GAP = 8
const MARGIN = 8

function findAnchor(id) {
  if (!id || typeof document === 'undefined') return null
  const esc = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(String(id)) : String(id).replace(/"/g, '\\"')
  return document.querySelector(`[data-vwb-ref="${esc}"]`)
}

/** 跟随最后点中的卡片：贴在卡片正下方（下方放不下就放上方），左对齐卡片，夹在视口内。 */
function useAnchoredPosition(anchorId, hintRef, enabled) {
  const [pos, setPos] = useState(null)
  useLayoutEffect(() => {
    if (!enabled) {
      setPos(null)
      return undefined
    }
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const anchor = findAnchor(anchorId)
        const hint = hintRef.current
        if (!anchor || !hint) {
          setPos(null)
          return
        }
        const r = anchor.getBoundingClientRect()
        const vw = window.innerWidth
        const vh = window.innerHeight
        // 卡片整个滚出视口就隐藏，避免浮条悬在空处
        if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) {
          setPos({ hidden: true })
          return
        }
        const w = hint.offsetWidth
        const h = hint.offsetHeight
        let top = r.bottom + GAP
        let placement = 'below'
        if (top + h > vh - MARGIN && r.top - GAP - h >= MARGIN) {
          top = r.top - GAP - h
          placement = 'above'
        }
        top = Math.max(MARGIN, Math.min(top, vh - h - MARGIN))
        const left = Math.max(MARGIN, Math.min(r.left, vw - w - MARGIN))
        setPos({ top, left, placement })
      })
    }
    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    const anchor = findAnchor(anchorId)
    if (ro && anchor) ro.observe(anchor)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      ro?.disconnect()
    }
  }, [anchorId, enabled, hintRef])
  return pos
}

export default function SelectionHint({ selected = [], onAsk, onClear, onDelete }) {
  const count = Array.isArray(selected) ? selected.length : 0
  const hintRef = useRef(null)
  const anchorId = count > 0 ? selected[count - 1] : null
  const pos = useAnchoredPosition(anchorId, hintRef, count > 0)
  if (count === 0) return null
  const preview = selected.slice(0, 4)
  // 只选中一张、且这张卡能直接改时，浮条里给「改」按钮（原来在卡片里）
  const anchorEl = count === 1 ? findAnchor(anchorId) : null
  const canEdit = anchorEl?.dataset?.editable === 'true'
  const editLabel = (anchorEl?.dataset?.editLabel || '✎ 改').replace(/^✎\s*/, '')
  const anchored = pos && !pos.hidden
  const style = anchored
    ? { position: 'fixed', top: `${pos.top}px`, left: `${pos.left}px`, bottom: 'auto', margin: 0 }
    : pos?.hidden
      ? { visibility: 'hidden' }
      : undefined
  return (
    <div
      ref={hintRef}
      className="vwb-sel-hint"
      data-anchored={anchored ? 'true' : 'false'}
      data-placement={anchored ? pos.placement : undefined}
      style={style}
      role="status"
      aria-live="polite"
    >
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
        {canEdit ? (
          <button
            type="button"
            className="vwb-btn vwb-btn--xs"
            onClick={() => {
              anchorEl.dispatchEvent(new CustomEvent('vwb-edit'))
              onClear?.()
            }}
            title="自己动手改这一项（不经 AI）；也可以双击卡片"
          >
            ✎ {editLabel}
          </button>
        ) : null}
        <button
          type="button"
          className="vwb-btn vwb-btn--primary vwb-btn--xs"
          onClick={() => onAsk?.()}
          title="把焦点放到对话坞输入框；引用标签已经挂在坞上方"
        >
          <Icon name="spark" size={11} />
          @ 发给 AI
        </button>
        {onDelete ? (
          <button
            type="button"
            className="vwb-btn vwb-btn--xs vwb-btn--danger-ghost"
            data-testid="selection-delete"
            onClick={() => onDelete(selected.slice())}
            title="删掉选中的句子（存成新版本，可用「上一版」找回）"
          >
            <Icon name="close" size={11} />
            删除
          </button>
        ) : null}
        <button type="button" className="vwb-btn vwb-btn--xs" onClick={() => onClear?.()}>
          取消选择
        </button>
      </span>
    </div>
  )
}
