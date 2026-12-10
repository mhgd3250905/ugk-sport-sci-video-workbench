/**
 * ② 口播稿 · 外部生成（开哥 2026-12-10）：
 * 「新建外部生成说明」→ 新文件夹 + 说明，一键复制给别的 AI；
 * 别的 AI 把稿子写进那个文件夹 → 这里「刷新」→ 看检查结果 →「用这一版」存成口播稿新版本（旧版本不动）。
 */
import React, { useCallback, useEffect, useState } from 'react'
import * as api from '../api.js'
import Icon from './Icons.jsx'
import { copyText } from './Utils.jsx'

function strip(text) {
  return String(text ?? '').replace(/[|^]/g, '')
}

export default function ScriptExternalPanel({ slug, pushToast, onImported, onClose }) {
  const [data, setData] = useState({ rootAbs: '', items: [] })
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [using, setUsing] = useState('')
  const [open, setOpen] = useState('')

  const load = useCallback(async () => {
    if (!slug) return
    setLoading(true)
    try {
      setData(await api.listScriptExternal(slug))
    } catch (cause) {
      pushToast?.(`读取外部稿失败：${cause?.message ?? cause}`, 'bad')
    } finally {
      setLoading(false)
    }
  }, [slug, pushToast])

  useEffect(() => {
    load()
  }, [load])

  const create = async () => {
    setCreating(true)
    try {
      const out = await api.createScriptExternal(slug)
      setData(out)
      setOpen(out.id)
      const ok = await copyText(out.text)
      pushToast?.(ok ? `说明已复制。让别的 AI 把稿子写进文件夹 ${out.id}` : '复制失败，请在下面手动复制路径', ok ? 'ok' : 'bad')
    } catch (cause) {
      pushToast?.(`新建失败：${cause?.message ?? cause}`, 'bad')
    } finally {
      setCreating(false)
    }
  }

  const use = async (item) => {
    setUsing(item.id)
    try {
      const out = await api.useScriptExternal(slug, item.id)
      setData(out)
      pushToast?.(`已存成口播稿 ${out.version}（旧版本都还在）`, 'ok')
      onImported?.(out)
    } catch (cause) {
      pushToast?.(`导入失败：${cause?.message ?? cause}`, 'bad')
    } finally {
      setUsing('')
    }
  }

  const items = data.items ?? []
  return (
    <section className="vwb-ext-panel" data-testid="script-external">
      <header className="vwb-ext-head">
        <div>
          <strong>外部生成</strong>
          <span className="vwb-muted"> · 复制说明给别的 AI，写完放进对应文件夹，回来点刷新</span>
        </div>
        <div className="vwb-ext-actions">
          <button type="button" className="vwb-btn vwb-btn--primary vwb-btn--xs" onClick={create} disabled={creating || !slug}>
            <Icon name="copy" size={12} />
            {creating ? '新建中…' : '新建并复制说明'}
          </button>
          <button type="button" className="vwb-btn vwb-btn--ghost vwb-btn--xs" onClick={load} disabled={loading} aria-label="刷新外部稿">
            <Icon name="refresh" size={12} className={loading ? 'vwb-spin' : ''} />
            刷新
          </button>
          {onClose ? (
            <button type="button" className="vwb-btn vwb-btn--ghost vwb-btn--xs" onClick={onClose} aria-label="收起外部生成">
              <Icon name="close" size={12} />
            </button>
          ) : null}
        </div>
      </header>

      {items.length === 0 ? (
        <p className="vwb-muted vwb-ext-empty">还没有外部生成。点「新建并复制说明」，每次都会新建一个文件夹，互不覆盖。</p>
      ) : (
        <ul className="vwb-ext-list">
          {items.map((item) => {
            const errors = (item.problems ?? []).filter((p) => p.level === 'error').length
            const warns = (item.problems ?? []).filter((p) => p.level !== 'error').length
            const m = item.metrics
            const status = item.imported
              ? `已用 → ${item.imported.version}`
              : item.error
                ? item.error
                : !item.file
                  ? '等稿子…'
                  : item.ready
                    ? '可以用'
                    : '稿子是空的'
            const tone = item.imported ? 'ok' : item.error ? 'bad' : item.ready ? 'ok' : 'wait'
            const expanded = open === item.id
            return (
              <li key={item.id} className="vwb-ext-item" data-tone={tone}>
                <div className="vwb-ext-row">
                  <button type="button" className="vwb-ext-name" onClick={() => setOpen(expanded ? '' : item.id)}>
                    <Icon name={expanded ? 'left' : 'right'} size={11} />
                    <span className="vwb-mono">{item.id}</span>
                  </button>
                  <span className="vwb-ext-status">{status}</span>
                  {m ? (
                    <span className="vwb-muted vwb-ext-metrics">
                      {m.chars} 字 · 约 {Math.round(Number(m.estimatedSeconds) || 0)} 秒
                      {errors ? ` · ${errors} 处必改` : ''}
                      {warns ? ` · ${warns} 处提醒` : ''}
                    </span>
                  ) : null}
                  <span className="vwb-v2-canvas-tools-spacer" aria-hidden="true" />
                  {item.ready ? (
                    <button
                      type="button"
                      className="vwb-btn vwb-btn--xs"
                      onClick={() => use(item)}
                      disabled={Boolean(using)}
                      title="存成口播稿的新版本；现有版本都保留，可用「上一版」回去"
                    >
                      <Icon name="check" size={12} />
                      {using === item.id ? '导入中…' : item.imported ? '再用一次' : '用这一版'}
                    </button>
                  ) : null}
                </div>
                {expanded ? (
                  <div className="vwb-ext-detail">
                    <p className="vwb-muted">
                      稿子放这里：
                      <button
                        type="button"
                        className="vwb-ext-path vwb-mono"
                        title="点一下复制路径"
                        onClick={async () => pushToast?.((await copyText(item.fileAbs)) ? '路径已复制' : '复制失败', 'ok')}
                      >
                        {item.fileAbs}
                      </button>
                    </p>
                    {(item.lines ?? []).length > 0 ? (
                      <ol className="vwb-ext-lines">
                        {item.lines.filter((l) => String(l.text ?? '').trim() !== '').map((line) => (
                          <li key={line.key}>
                            <span className="vwb-mono vwb-muted">{line.key}</span> {strip(line.text)}
                          </li>
                        ))}
                      </ol>
                    ) : null}
                    {(item.problems ?? []).length > 0 ? (
                      <ul className="vwb-ext-problems">
                        {item.problems.slice(0, 8).map((p, i) => (
                          <li key={i} data-level={p.level}>
                            <span className="vwb-mono">{p.key}</span> {p.message}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
