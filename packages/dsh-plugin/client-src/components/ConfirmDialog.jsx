/**
 * 轻量二次确认框：危险/不可撤销的小动作用它（例如「取消渲染任务」）。
 *
 *  - 复用 Modal：role="dialog" + aria-modal + Esc 关闭 + 焦点落在第一个按钮（取消/保留）。
 *  - 默认焦点给「安全按钮」而不是破坏性按钮，键盘误按不会直接执行。
 *  - `busy` 时禁止 Escape / 点背景关闭，也禁掉两个按钮，避免请求中途丢结果。
 */
import React from 'react'
import Modal from './Modal.jsx'

export default function ConfirmDialog({
  title,
  description,
  children,
  confirmLabel = '确认',
  cancelLabel = '先不',
  tone = 'danger',
  busy = false,
  error = '',
  onConfirm,
  onClose,
}) {
  return (
    <Modal
      title={title}
      description={description}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={onClose}
            disabled={busy}
            data-autofocus
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`vwb-btn vwb-btn--sm${tone === 'danger' ? ' vwb-btn--danger' : ' vwb-btn--primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? '处理中…' : confirmLabel}
          </button>
        </>
      }
    >
      {children}
      {error ? (
        <p className="vwb-dialog-error" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  )
}
