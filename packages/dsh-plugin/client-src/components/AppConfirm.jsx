/**
 * 工作台自己的确认框（开哥 12-10：别用浏览器系统弹窗，丑、不方便、容易被屏蔽）。
 * 用法：const ok = await askConfirm({ title, message, confirmLabel, tone })；App 根上挂一次 <AppConfirmHost />。
 */
import React, { useEffect, useState } from 'react'
import ConfirmDialog from './ConfirmDialog.jsx'

let show = null

export function askConfirm(opts = {}) {
  const o = typeof opts === 'string' ? { message: opts } : opts
  if (!show) return Promise.resolve(false)
  return new Promise((resolve) => show({ ...o, resolve }))
}

export function AppConfirmHost() {
  const [ask, setAsk] = useState(null)
  useEffect(() => {
    show = (next) => setAsk((prev) => {
      prev?.resolve(false)
      return next
    })
    return () => {
      show = null
    }
  }, [])
  if (!ask) return null
  const done = (value) => {
    ask.resolve(value)
    setAsk(null)
  }
  const lines = String(ask.message ?? '').split('\n').filter((line) => line.trim() !== '')
  return (
    <ConfirmDialog
      title={ask.title ?? '确认一下'}
      confirmLabel={ask.confirmLabel ?? '确定'}
      cancelLabel={ask.cancelLabel ?? '先不'}
      tone={ask.tone ?? 'primary'}
      onConfirm={() => done(true)}
      onClose={() => done(false)}
    >
      {lines.map((line, i) => (
        <p key={i} className="vwb-confirm-line">{line}</p>
      ))}
    </ConfirmDialog>
  )
}
