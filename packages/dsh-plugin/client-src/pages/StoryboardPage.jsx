/**
 * 一期 · 分镜表（契约 §3.2，路由 `#/p/<slug>/storyboard`）
 *
 *  - 可编辑表格：场景 / 口播 / 画面 / 素材 / 时长（秒）；行可增删、上下移。
 *  - 素材为空：整行左侧红条 + 行尾「缺素材」标记；顶部汇总「共 N 行 · 总时长 X s · 缺素材 M 行」。
 *  - 时长单元格失焦即校验（必须是 >0 的数字），不合法时禁用保存。
 *  - 保存 = 新版本；版本下拉可切到历史版本看摘要（契约没有按版本取内容的读接口，见页面内提示）。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import { askConfirm } from '../components/AppConfirm.jsx'
import Icon from '../components/Icons.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'
import ModelPanel from '../components/ModelPanel.jsx'

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function rowSeconds(row) {
  const value = Number(row?.secondsText)
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : 0
}

function toApiRows(rows) {
  return rows.map((row, index) => ({
    index: index + 1,
    scene: String(row.scene ?? '').trim(),
    copy: String(row.copy ?? '').trim(),
    picture: String(row.picture ?? '').trim(),
    asset: String(row.asset ?? '').trim(),
    seconds: rowSeconds(row),
    // 批注 / 意图提示随行带着（改分镜存新版不丢批注）
    ...(String(row.notes ?? '').trim() ? { notes: String(row.notes) } : {}),
    ...(String(row.intent ?? '').trim() ? { intent: String(row.intent) } : {}),
  }))
}

/** 已存版本的行 → 可比较形状（doc.rows 里是数字 seconds，没有 secondsText）。 */
function apiRowsFromDoc(docRows) {
  return (Array.isArray(docRows) ? docRows : []).map((row, index) => ({
    index: index + 1,
    scene: String(row?.scene ?? '').trim(),
    copy: String(row?.copy ?? '').trim(),
    picture: String(row?.picture ?? '').trim(),
    asset: String(row?.asset ?? '').trim(),
    seconds: Number(row?.seconds) > 0 ? Math.round(Number(row.seconds) * 100) / 100 : 0,
    ...(String(row?.notes ?? '').trim() ? { notes: String(row.notes) } : {}),
    ...(String(row?.intent ?? '').trim() ? { intent: String(row.intent) } : {}),
  }))
}

function fromDocRows(docRows, nextId) {
  return (Array.isArray(docRows) ? docRows : []).map((row) => ({
    rid: nextId(),
    scene: String(row?.scene ?? ''),
    copy: String(row?.copy ?? ''),
    picture: String(row?.picture ?? ''),
    asset: String(row?.asset ?? ''),
    secondsText: Number(row?.seconds) > 0 ? String(Number(row.seconds)) : '',
    notes: String(row?.notes ?? ''),
    intent: String(row?.intent ?? ''),
  }))
}

function totalSeconds(rows) {
  return Math.round(rows.reduce((sum, row) => sum + rowSeconds(row), 0) * 100) / 100
}

export default function StoryboardPage({ slug, pushToast }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [doc, setDoc] = useState(null)
  const [versions, setVersions] = useState([])
  const [rows, setRows] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [viewId, setViewId] = useState(null)
  const [announce, setAnnounce] = useState('')
  const [seed, setSeed] = useState({ action: '', seq: 0 })
  const rowNodes = useRef(new Map())
  const rowSeq = useRef(0)
  const nextId = useCallback(() => `row-${++rowSeq.current}`, [])

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setLoading(true)
      setError('')
      try {
        const data = await api.getStoryboard(slug)
        const storyboard = data.storyboard ?? null
        setDoc(storyboard)
        setVersions(Array.isArray(data.versions) ? data.versions : [])
        setRows(fromDocRows(storyboard?.rows, nextId))
        setErrors({})
        setViewId(null)
      } catch (cause) {
        if (silent) pushToast?.(`刷新失败：${messageOf(cause)}`, 'bad')
        else setError(messageOf(cause))
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [nextId, pushToast, slug],
  )

  useEffect(() => {
    load()
  }, [load])

  const editable = !viewId
  const dirty = useMemo(
    () =>
      doc
        ? JSON.stringify(toApiRows(rows)) !== JSON.stringify(apiRowsFromDoc(doc.rows))
        : false,
    [doc, rows],
  )
  const missingRows = useMemo(
    () => rows.filter((row) => String(row.asset ?? '').trim() === ''),
    [rows],
  )
  const invalidRows = useMemo(
    () => rows.filter((row) => rowSeconds(row) <= 0),
    [rows],
  )
  const total = useMemo(() => totalSeconds(rows), [rows])
  const currentVersionId = doc?.version ?? null
  const versionValue = viewId ?? currentVersionId ?? ''
  const historyMeta = viewId ? versions.find((item) => item.id === viewId) ?? null : null

  const updateRow = (index, patch) => {
    if (!editable) return
    setRows((current) => current.map((row, at) => (at === index ? { ...row, ...patch } : row)))
  }

  const validateSeconds = (index) => {
    const row = rows[index]
    if (!row) return
    const text = String(row.secondsText ?? '').trim()
    const value = Number(text)
    const valid = text !== '' && Number.isFinite(value) && value > 0
    setErrors((current) => {
      const next = { ...current }
      if (valid) delete next[row.rid]
      else next[row.rid] = '时长必须 > 0 的数字（秒）'
      return next
    })
  }

  const addRow = () => {
    if (!editable) return
    setRows((current) => [
      ...current,
      { rid: nextId(), scene: '', copy: '', picture: '', asset: '', secondsText: '' },
    ])
  }

  const removeRow = (index) => {
    if (!editable) return
    setRows((current) => current.filter((_, at) => at !== index))
    setAnnounce('已删除一行')
  }

  const moveRow = (index, delta) => {
    if (!editable) return
    setRows((current) => {
      const to = index + delta
      if (to < 0 || to >= current.length) return current
      const next = [...current]
      const [moved] = next.splice(index, 1)
      next.splice(to, 0, moved)
      return next
    })
  }

  const jumpToRow = (rid, column = 'asset') => {
    const node = rowNodes.current.get(rid)
    if (!node) return
    node.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const field = node.querySelector(`[data-column="${column}"]`)
    if (field && typeof field.focus === 'function') {
      window.setTimeout(() => field.focus({ preventScroll: true }), 180)
    }
  }

  const save = async () => {
    if (!editable || saving || !dirty || invalidRows.length > 0) return
    setSaving(true)
    try {
      let data = await api.saveStoryboard(slug, toApiRows(rows))
      if (data?.needsConfirm) {
        // 定稿后改分镜：确认一次（会撤回分镜定稿、画面草稿样帧标过期，需要重新点定稿）
        const ok = await askConfirm({ title: '保存会撤回分镜定稿', message: data.message || '分镜已定稿，保存会撤回定稿，确定吗？', confirmLabel: '保存并撤回' })
        if (!ok) return
        data = await api.saveStoryboard(slug, toApiRows(rows), undefined, { confirm: true })
        pushToast?.('已撤回分镜定稿：状态回到待确认，改完请重新点定稿。', 'warn')
      }
      const storyboard = data.storyboard ?? null
      setDoc(storyboard)
      setVersions(Array.isArray(data.versions) ? data.versions : versions)
      setRows(fromDocRows(storyboard?.rows, nextId))
      setErrors({})
      pushToast?.(`已保存为 ${storyboard?.version ?? '新版本'}：新建版本，旧版没被覆盖。`, 'ok')
    } catch (cause) {
      pushToast?.(`保存失败：${messageOf(cause)}`, 'bad')
    } finally {
      setSaving(false)
    }
  }

  const applyProposal = useCallback(
    (result) => {
      const proposed = result?.proposal?.rows
      if (!Array.isArray(proposed) || proposed.length === 0) {
        pushToast?.('这次结果里没有可填入的分镜行。', 'warn')
        return
      }
      setRows(fromDocRows(proposed, nextId))
      setErrors({})
      setViewId(null)
      pushToast?.(`已把模型给的分镜填进表格（${proposed.length} 行），检查后保存为新版本。`, 'ok')
    },
    [nextId, pushToast],
  )

  const startFromModel = () => {
    setSeed((current) => ({ action: 'storyboard', seq: current.seq + 1 }))
    pushToast?.('已让模型助手写分镜表，结果出来后点「填入编辑器」。', 'ok')
  }

  const startManual = () => {
    setRows([
      { rid: nextId(), scene: '', copy: '', picture: '', asset: '', secondsText: '' },
      { rid: nextId(), scene: '', copy: '', picture: '', asset: '', secondsText: '' },
      { rid: nextId(), scene: '', copy: '', picture: '', asset: '', secondsText: '' },
    ])
    setErrors({})
    setAnnounce('已新建 3 行空白分镜')
  }

  const empty = !loading && !error && rows.length === 0

  return (
    <div className="vwb-page vwb-sb-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">分镜表</h2>
          <p className="vwb-page-sub">
            {loading
              ? `正在读取 ${slug} 的分镜表…`
              : doc?.version
                ? `当前版本 ${doc.version} · 更新 ${doc.updatedAtLabel || '—'} · ${versions.length} 个版本（保存只会新建版本）`
                : '还没有分镜版本：可以从模型写一版，也可以手动新建。'}
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={loading}
          >
            <Icon name="refresh" size={13} className={loading ? 'vwb-spin' : ''} />
            刷新
          </button>
        </div>
      </div>

      {error ? (
        <ErrorPanel
          title="分镜表没加载出来"
          message={error}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      ) : loading ? (
        <InlineSkeleton lines={6} />
      ) : viewId ? (
        <section className="vwb-panel vwb-version-view" aria-label="历史版本摘要">
          <header className="vwb-panel-head">
            <h3 className="vwb-panel-title">
              历史版本 <span className="vwb-mono">{viewId}</span>
            </h3>
            <button
              type="button"
              className="vwb-btn vwb-btn--sm"
              onClick={() => setViewId(null)}
            >
              返回当前版
            </button>
          </header>
          <p className="vwb-note-box">
            契约里只有「当前分镜」的读接口，没有按版本取内容的接口，所以这里只展示这一版的摘要（行数 /
            总时长 / 缺素材 / 备注 / 时间）。要改内容请切回当前版，保存后会再新建一版。
          </p>
          <ul className="vwb-mini-list">
            <li>
              <span>时间</span>
              <strong>{historyMeta?.createdAtLabel || '—'}</strong>
            </li>
            <li>
              <span>行数</span>
              <strong>{historyMeta?.rows ?? 0} 行</strong>
            </li>
            <li>
              <span>总时长</span>
              <strong>{historyMeta?.seconds ?? 0} s</strong>
            </li>
            <li>
              <span>缺素材</span>
              <strong data-tone={(historyMeta?.missing ?? 0) > 0 ? 'bad' : 'ok'}>
                {historyMeta?.missing ?? 0} 行
              </strong>
            </li>
            <li>
              <span>备注</span>
              <strong>{historyMeta?.note || '（无）'}</strong>
            </li>
          </ul>
          <p className="vwb-muted" style={{ fontSize: 12 }}>
            版本列表：{versions.map((item) => item.id).join(' · ')}
          </p>
        </section>
      ) : empty ? (
        <div className="vwb-sb-layout">
          <div className="vwb-sb-main">
            <EmptyState
              icon="film"
              title="还没有分镜表"
              text="分镜表把口播拆成「场景 / 口播 / 画面 / 素材 / 时长」。可以让模型按文案拆一版，也可以先手动建 3 行。"
              actions={
                <>
                  <button type="button" className="vwb-btn vwb-btn--primary" onClick={startFromModel}>
                    <Icon name="spark" size={14} />
                    从模型写一版
                  </button>
                  <button type="button" className="vwb-btn" onClick={startManual}>
                    <Icon name="plus" size={14} />
                    手动新建
                  </button>
                </>
              }
            />
          </div>
          <aside className="vwb-sb-side">
            <ModelPanel
              slug={slug}
              pushToast={pushToast}
              seedAction={seed.action}
              seedSeq={seed.seq}
              onApplyProposal={applyProposal}
            />
          </aside>
        </div>
      ) : (
        <>
          <div className="vwb-sb-summary" role="status" aria-live="polite">
            <span>
              共 <strong>{rows.length}</strong> 行
            </span>
            <span>
              总时长 <strong>{total}</strong> s
            </span>
            <span data-missing={missingRows.length > 0 ? 'true' : 'false'}>
              缺素材 <strong>{missingRows.length}</strong> 行
            </span>
            {invalidRows.length > 0 ? (
              <span className="vwb-sb-summary-warn">
                {invalidRows.length} 行时长不合法（必须 &gt; 0）
              </span>
            ) : null}
            <span className="vwb-sb-summary-right">
              {doc?.version ? (
                <>
                  <span className="vwb-chip vwb-mono">{doc.version}</span> 更新{' '}
                  {doc.updatedAtLabel || '—'}
                </>
              ) : null}
            </span>
          </div>

          <div className="vwb-sb-layout">
            <div className="vwb-sb-main">
              {dirty ? (
                <div className="vwb-banner" role="status">
                  <span className="vwb-banner-icon" aria-hidden="true">
                    ✎
                  </span>
                  <span className="vwb-banner-text">有未保存改动：保存会新建一版，旧版保留。</span>
                </div>
              ) : null}

              <div className="vwb-sb-scroll">
                <table className="vwb-sb-table">
                  <caption className="vwb-visually-hidden">
                    分镜表：场景、口播、画面、素材、时长（秒）
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col" className="vwb-sb-col-index">
                        行
                      </th>
                      <th scope="col">场景</th>
                      <th scope="col">口播</th>
                      <th scope="col">画面</th>
                      <th scope="col">素材</th>
                      <th scope="col" className="vwb-sb-col-seconds">
                        时长（秒）
                      </th>
                      <th scope="col" className="vwb-sb-col-flag">
                        标记
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => {
                      const missing = String(row.asset ?? '').trim() === ''
                      const invalid = Boolean(errors[row.rid])
                      return (
                        <tr
                          key={row.rid}
                          className="vwb-sb-row"
                          data-missing={missing ? 'true' : 'false'}
                          data-invalid={invalid ? 'true' : 'false'}
                          ref={(node) => {
                            if (node) rowNodes.current.set(row.rid, node)
                            else rowNodes.current.delete(row.rid)
                          }}
                        >
                          <td className="vwb-sb-col-index">
                            <span className="vwb-sb-rownum">{index + 1}</span>
                            <span className="vwb-sb-rowbtns">
                              <button
                                type="button"
                                className="vwb-btn vwb-btn--icon"
                                aria-label={`第 ${index + 1} 行上移`}
                                title="上移一行"
                                disabled={index === 0}
                                onClick={() => moveRow(index, -1)}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                className="vwb-btn vwb-btn--icon"
                                aria-label={`第 ${index + 1} 行下移`}
                                title="下移一行"
                                disabled={index === rows.length - 1}
                                onClick={() => moveRow(index, 1)}
                              >
                                ↓
                              </button>
                              <button
                                type="button"
                                className="vwb-btn vwb-btn--icon"
                                aria-label={`删除第 ${index + 1} 行`}
                                title="删除这一行"
                                onClick={() => removeRow(index)}
                              >
                                <Icon name="close" size={12} />
                              </button>
                            </span>
                          </td>
                          <td>
                            <input
                              className="vwb-input vwb-sb-input"
                              value={row.scene}
                              data-column="scene"
                              aria-label={`第 ${index + 1} 行场景`}
                              placeholder="场景名 / key"
                              onChange={(event) => updateRow(index, { scene: event.target.value })}
                            />
                          </td>
                          <td>
                            <textarea
                              className="vwb-textarea vwb-sb-textarea"
                              rows={2}
                              value={row.copy}
                              data-column="copy"
                              aria-label={`第 ${index + 1} 行口播`}
                              placeholder="对应口播（可空）"
                              onChange={(event) => updateRow(index, { copy: event.target.value })}
                            />
                          </td>
                          <td>
                            <textarea
                              className="vwb-textarea vwb-sb-textarea"
                              rows={2}
                              value={row.picture}
                              data-column="picture"
                              aria-label={`第 ${index + 1} 行画面`}
                              placeholder="画面描述 / 机位"
                              onChange={(event) => updateRow(index, { picture: event.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="vwb-input vwb-sb-input vwb-input--mono"
                              value={row.asset}
                              data-column="asset"
                              aria-label={`第 ${index + 1} 行素材`}
                              placeholder="素材 id（空 = 缺素材）"
                              onChange={(event) => updateRow(index, { asset: event.target.value })}
                            />
                          </td>
                          <td className="vwb-sb-col-seconds">
                            <input
                              className="vwb-input vwb-sb-seconds"
                              inputMode="decimal"
                              value={row.secondsText}
                              data-column="seconds"
                              aria-label={`第 ${index + 1} 行时长（秒）`}
                              aria-invalid={invalid ? 'true' : undefined}
                              placeholder="0.0"
                              onChange={(event) => {
                                updateRow(index, { secondsText: event.target.value })
                                if (errors[row.rid] && Number(event.target.value) > 0) {
                                  setErrors((current) => {
                                    const next = { ...current }
                                    delete next[row.rid]
                                    return next
                                  })
                                }
                              }}
                              onBlur={() => validateSeconds(index)}
                            />
                            {invalid ? <p className="vwb-field-error">{errors[row.rid]}</p> : null}
                          </td>
                          <td className="vwb-sb-col-flag">
                            {missing ? <span className="vwb-badge vwb-badge--bad">缺素材</span> : null}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <button type="button" className="vwb-add-line" onClick={addRow}>
                <Icon name="plus" size={14} />
                加一行
              </button>
            </div>

            <aside className="vwb-sb-side">
              <ModelPanel slug={slug} pushToast={pushToast} onApplyProposal={applyProposal} />
              <section className="vwb-panel" aria-labelledby={`${slug}-missing-title`}>
                <header className="vwb-panel-head">
                  <h3 className="vwb-panel-title" id={`${slug}-missing-title`}>
                    缺素材
                  </h3>
                  <span className="vwb-panel-count">{missingRows.length} 行</span>
                </header>
                {missingRows.length === 0 ? (
                  <p className="vwb-muted" style={{ fontSize: 12 }}>
                    所有行都有素材 id。
                  </p>
                ) : (
                  <ul className="vwb-missing-list">
                    {missingRows.map((row) => {
                      const index = rows.findIndex((item) => item.rid === row.rid)
                      return (
                        <li key={row.rid}>
                          <button
                            type="button"
                            className="vwb-problem"
                            data-tone="error"
                            onClick={() => jumpToRow(row.rid, 'asset')}
                            title="跳到这一行补素材 id"
                          >
                            <span className="vwb-problem-key">#{index + 1}</span>
                            <span className="vwb-problem-body">
                              <span className="vwb-problem-label">缺素材</span>
                              <span className="vwb-problem-message">
                                {row.scene || '（未命名场景）'}
                              </span>
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </aside>
          </div>

          <div className="vwb-actionbar">
            <label className="vwb-version-pick">
              <span className="vwb-version-label">版本</span>
              <select
                className="vwb-select"
                value={versionValue}
                aria-label="切换查看分镜版本"
                onChange={(event) => {
                  const value = event.target.value
                  setViewId(value === currentVersionId || value === '' ? null : value)
                }}
                disabled={versions.length === 0}
              >
                {versions.length === 0 ? <option value="">还没有版本</option> : null}
                {versions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id}
                    {item.current ? '（当前）' : ''} · {item.createdAtLabel || '时间未知'} · {item.rows} 行
                    · {item.seconds} s
                    {item.missing > 0 ? ` · 缺 ${item.missing}` : ''}
                  </option>
                ))}
              </select>
            </label>

            <div className="vwb-actionbar-right">
              <span className="vwb-actionbar-state" role="status" aria-live="polite">
                {dirty ? '有未保存改动' : currentVersionId ? `已保存 ${currentVersionId}` : '未保存'}
              </span>
              <button
                type="button"
                className="vwb-btn vwb-btn--primary"
                onClick={save}
                disabled={!dirty || saving || invalidRows.length > 0}
                title={
                  invalidRows.length > 0
                    ? '还有时长不合法（必须 > 0）的行，先改完再保存'
                    : dirty
                      ? '保存为新版本（旧版保留）'
                      : '没有改动'
                }
              >
                {saving ? '保存中…' : '保存为新版本'}
              </button>
            </div>
          </div>
        </>
      )}

      <span className="vwb-visually-hidden" aria-live="polite">
        {announce}
      </span>
    </div>
  )
}
