/**
 * 右下角 toast：aria-live="polite"，不抢焦点，4.5 秒自动消失，也可手动关。
 * 长任务完成/失败都用它通知，不弹模态框打扰（UI-SPEC §5.4）。
 */
import React from 'react'
import Icon from './Icons.jsx'

const TONE_ICON = { ok: 'check', bad: 'alert', warn: 'alert', info: 'spark' }

export function ToastViewport({ toasts, onDismiss }) {
  return (
    <div className="vwb-toasts" role="status" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div className="vwb-toast" data-tone={toast.tone ?? 'ok'} key={toast.id}>
          <span style={{ marginTop: 1, color: 'currentColor' }} aria-hidden="true">
            <Icon name={TONE_ICON[toast.tone] ?? 'spark'} size={14} />
          </span>
          <div className="vwb-toast-body">{toast.text}</div>
          <button
            type="button"
            className="vwb-toast-close"
            onClick={() => onDismiss(toast.id)}
            aria-label="关闭这条提示"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
