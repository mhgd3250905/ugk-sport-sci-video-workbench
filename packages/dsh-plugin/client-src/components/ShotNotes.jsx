/**
 * 画面草稿逐镜「批注」+「意图提示」（Hark 2026-12-09 开哥）。
 * 默认收起一行；点开为多行文本框，失焦自动存。批注不是关卡内容：定稿/预览通过后也能随时改，
 * 改了只让「成片导演」过期（⑤提示「有新批注，建议重新导演」）。意图提示可选、不绑定构图。
 */
/** @jsx h */
import { createElement as h, useEffect, useRef, useState } from 'react'
import * as api from '../api.js'

export const INTENT_OPTIONS = [
  { id: '', label: '意图：自动' },
  { id: 'hook', label: '开场抓眼' },
  { id: 'demo', label: '动作演示' },
  { id: 'compare', label: '对比/原因' },
  { id: 'points', label: '要点' },
  { id: 'outro', label: '收尾' },
]

export default function ShotNotes({ slug, item, pushToast, onSaved }) {
  const initial = String(item?.notes ?? '')
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(initial)
  const [intent, setIntent] = useState(String(item?.intent ?? ''))
  const [saved, setSaved] = useState(initial)
  const [state, setState] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    setText(String(item?.notes ?? ''))
    setSaved(String(item?.notes ?? ''))
    setIntent(String(item?.intent ?? ''))
  }, [item?.notes, item?.intent])
  useEffect(() => {
    if (open && ref.current) ref.current.focus()
  }, [open])
  const save = async (patch) => {
    setState('saving')
    try {
      const result = await api.updateShotHints(slug, { key: item.id, ...patch })
      if (patch.notes !== undefined) setSaved(String(result?.notes ?? patch.notes))
      setState('saved')
      onSaved?.(item.id, result)
    } catch (cause) {
      setState('error')
      pushToast?.(`批注没存上：${cause instanceof Error ? cause.message : String(cause)}`, 'bad')
    }
  }
  const has = saved.trim() !== ''
  return (
    <div className="vwb-shot-notes" data-open={open ? 'true' : 'false'} data-has={has ? 'true' : 'false'} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      <div className="vwb-shot-notes-bar">
        <button type="button" className="vwb-shot-notes-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)} title="写给成片导演/终稿 AI 的要求：想要的特效、细节">
          <span aria-hidden="true">✎</span> 批注
          <span className="vwb-shot-notes-peek">{has ? saved.replace(/\s+/g, ' ').slice(0, 28) + (saved.length > 28 ? '…' : '') : '（想要的特效、细节…）'}</span>
        </button>
        <select
          className="vwb-shot-notes-intent"
          aria-label="意图提示（可选，不绑定构图）"
          title="意图提示：只给成片导演参考，不绑定构图"
          value={intent}
          onChange={(event) => {
            setIntent(event.target.value)
            save({ intent: event.target.value })
          }}
        >
          {INTENT_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>{opt.label}</option>
          ))}
        </select>
        {state === 'saving' ? <span className="vwb-muted vwb-shot-notes-state">保存中…</span> : state === 'saved' ? <span className="vwb-muted vwb-shot-notes-state">已存</span> : null}
      </div>
      {open ? (
        <textarea
          ref={ref}
          className="vwb-textarea vwb-shot-notes-text"
          rows={3}
          value={text}
          placeholder="比如：人物满屏，重音处抖一下；关键词用贴纸；转场滑走…（失焦自动存）"
          aria-label={`@${item.id} 批注`}
          onChange={(event) => setText(event.target.value)}
          onBlur={() => {
            if (text !== saved) save({ notes: text })
          }}
        />
      ) : null}
    </div>
  )
}
