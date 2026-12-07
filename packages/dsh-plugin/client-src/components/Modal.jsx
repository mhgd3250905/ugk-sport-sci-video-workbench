/**
 * 无障碍模态框（不使用 react-dom portal：插件里不允许 import react-dom）。
 *
 *  - role="dialog" + aria-modal + aria-labelledby/describedby
 *  - 打开时焦点进入第一个可聚焦控件，Tab 循环不跑出去，Escape 关闭
 *  - 关闭后把焦点还给触发按钮
 *  - busy 时禁止 Escape 关闭，避免提交中途丢结果
 */
import React, { useEffect, useId, useRef } from 'react'

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Modal({
  title,
  description,
  children,
  footer,
  onClose,
  busy = false,
  autofocusSelector = '[data-autofocus]',
}) {
  const titleId = useId()
  const descId = useId()
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const busyRef = useRef(busy)
  onCloseRef.current = onClose
  busyRef.current = busy

  useEffect(() => {
    const previous = document.activeElement
    const panel = panelRef.current
    if (panel) {
      const target = panel.querySelector(autofocusSelector) || panel.querySelector(FOCUSABLE) || panel
      window.setTimeout(() => target?.focus?.(), 0)
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !busyRef.current) {
        event.stopPropagation()
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const nodes = [...panel.querySelectorAll(FOCUSABLE)].filter(
        (node) => node.offsetParent !== null || node === document.activeElement,
      )
      if (nodes.length === 0) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (previous && typeof previous.focus === 'function') previous.focus()
    }
    // 只在挂载/卸载时处理焦点；busy 与 onClose 用 ref 读最新值，避免每次输入都重设焦点。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autofocusSelector])

  return (
    <div
      className="vwb-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose?.()
      }}
    >
      <div
        className="vwb-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        ref={panelRef}
      >
        <div className="vwb-modal-head">
          <h2 className="vwb-modal-title" id={titleId}>
            {title}
          </h2>
          {description ? (
            <p className="vwb-modal-desc" id={descId}>
              {description}
            </p>
          ) : null}
        </div>
        <div className="vwb-modal-body">{children}</div>
        <div className="vwb-modal-actions">{footer}</div>
      </div>
    </div>
  )
}
