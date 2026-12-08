/**
 * 一期 · 版本历史（契约 §10.3，路由 `#/p/<slug>/versions`）
 *
 *  - 左列：有版本的阶段（只列 versions.length > 0），阶段名 + 状态 + 当前版本号。
 *  - 右列：选中阶段的版本表（版本 / 创建时间 / 备注 / 文件数 / 大小），
 *    `current` 高亮标「当前」；非当前版本给「设为当前」（POST versions → 只挪指针，不删不覆盖）。
 *  - 点版本号展开：契约的 versionReport 只给 files/bytes 计数、没有逐文件名，所以只展示汇总。
 *  - 底部：最近操作时间线（history，用 atLabel；通过绿 / 退回红 / 执行蓝 / 播种灰）。
 */
import React, { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import * as api from '../api.js'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import Icon from '../components/Icons.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'
import { STATE_TONE, actionLabel, actionTone } from '../components/Utils.jsx'

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

/** 大小统一 MB、2 位小数（和成片页一致）。 */
function formatMb(bytes) {
  const number = Number(bytes)
  if (!Number.isFinite(number) || number <= 0) return '0.00 MB'
  return `${(number / 1024 / 1024).toFixed(2)} MB`
}

/**
 * VersionEntry.createdAt 是 core 的 `nowIso()`（ISO UTC），契约 §8 没给 *Label 字段，
 * 所以这里按上海时间（+8，和 core 的 formatShanghaiShort 同口径）格式化成 `YYYY-MM-DD HH:mm`。
 * 已经是这种标签的（演示数据/旧接口）原样显示，避免出现 `2026-12-07T10:20:00.000Z`。
 */
function formatCreatedAt(value) {
  const raw = String(value ?? '').trim()
  if (raw === '') return '—'
  if (!/^\d{4}-\d{2}-\d{2}T/.test(raw)) return raw
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return raw
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1000)
  const pad = (number) => String(number).padStart(2, '0')
  return (
    `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())} ` +
    `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`
  )
}

/** 版本列表按 id 倒序（最新在前，和文案编辑器里的版本下拉一致）。 */
function sortVersions(versions) {
  return [...versions].sort((a, b) => String(b?.id ?? '').localeCompare(String(a?.id ?? '')))
}

function VersionsPageInner({ slug, pushToast }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [selectedId, setSelectedId] = useState('')
  const [expanded, setExpanded] = useState({})
  const [switching, setSwitching] = useState('')

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setLoading(true)
      setError('')
      try {
        const next = await api.getVersions(slug)
        setData({
          stages: Array.isArray(next.stages) ? next.stages : [],
          history: Array.isArray(next.history) ? next.history : [],
        })
      } catch (cause) {
        if (silent) pushToast?.(`刷新版本失败：${messageOf(cause)}`, 'bad')
        else setError(messageOf(cause))
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [pushToast, slug],
  )

  useEffect(() => {
    load()
  }, [load])

  /** 只列真有版本的阶段；服务端已经过滤过一次，这里再兜一层。 */
  const stages = useMemo(
    () =>
      (data?.stages ?? []).filter(
        (stage) => Array.isArray(stage.versions) && stage.versions.length > 0,
      ),
    [data],
  )
  const history = data?.history ?? []

  // 选中阶段：刷新后如果它没了就落到第一个。
  useEffect(() => {
    if (stages.length === 0) {
      if (selectedId !== '') setSelectedId('')
      return
    }
    if (!stages.some((stage) => stage.id === selectedId)) setSelectedId(stages[0].id)
  }, [selectedId, stages])

  const selected = stages.find((stage) => stage.id === selectedId) ?? stages[0] ?? null
  const versions = useMemo(
    () => (selected ? sortVersions(selected.versions ?? []) : []),
    [selected],
  )

  const toggleExpanded = useCallback((key) => {
    setExpanded((current) => ({ ...current, [key]: !current[key] }))
  }, [])

  const setCurrent = useCallback(
    async (stage, version) => {
      if (!slug || switching) return
      setSwitching(version.id)
      try {
        await api.setCurrentVersion(slug, stage.id, version.id)
        pushToast?.(
          `已把「${stage.title}」的当前版本切到 ${version.id}（旧版本不删不改，只挪指针）。`,
          'ok',
        )
        await load({ silent: true })
      } catch (cause) {
        pushToast?.(`切当前版本失败：${messageOf(cause)}`, 'bad')
      } finally {
        setSwitching('')
      }
    },
    [load, pushToast, slug, switching],
  )

  return (
    <div className="vwb-page vwb-ver-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">版本历史</h2>
          <p className="vwb-page-sub">
            {loading
              ? `正在读取 ${slug} 的版本…`
              : stages.length > 0
                ? `${stages.length} 个阶段有版本 · 最近操作 ${history.length} 条 · 版本永不覆盖，只是把「当前」指针挪过去`
                : '版本按阶段留档：每次产出都是新版本目录，旧版本不删不改。'}
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={loading}
            aria-label="刷新版本历史"
          >
            <Icon name="refresh" size={13} className={loading ? 'vwb-spin' : ''} />
            刷新
          </button>
        </div>
      </div>

      {error ? (
        <ErrorPanel
          title="版本数据没加载出来"
          message={error}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      ) : loading ? (
        <InlineSkeleton lines={8} />
      ) : stages.length === 0 ? (
        <EmptyState
          icon="inbox"
          title="这个项目还没有任何版本"
          text="阶段第一次产出时才会建 v001。先去「文案」「配音」「时间线」里跑一次，回来后这里就有版本可翻了。"
        />
      ) : (
        <>
          <div className="vwb-ver-layout">
            <nav className="vwb-ver-stages" aria-label="有版本的阶段">
              {stages.map((stage) => {
                const active = stage.id === selected?.id
                const count = stage.versions?.length ?? 0
                return (
                  <button
                    key={stage.id}
                    type="button"
                    className="vwb-ver-stage"
                    data-active={active ? 'true' : 'false'}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => setSelectedId(stage.id)}
                    aria-label={`查看「${stage.title}」的版本（当前 ${stage.current || '无'}，共 ${count} 个）`}
                  >
                    <span className="vwb-ver-stage-head">
                      <strong className="vwb-ver-stage-title">{stage.title}</strong>
                      <span
                        className="vwb-pill"
                        data-tone={STATE_TONE[stage.state] ?? 'todo'}
                        title={`阶段状态：${stage.stateLabel ?? stage.state ?? '未知'}`}
                      >
                        <span className="vwb-pill-dot" aria-hidden="true" />
                        {stage.stateLabel ?? stage.state ?? '未知'}
                      </span>
                    </span>
                    <span className="vwb-ver-stage-meta">
                      当前 <span className="vwb-mono">{stage.current || '—'}</span>
                      <span className="vwb-ver-sep" aria-hidden="true">
                        ·
                      </span>
                      {count} 个版本
                      {stage.gate ? <span className="vwb-ver-stage-gate">开哥确认点</span> : null}
                    </span>
                  </button>
                )
              })}
            </nav>

            <div className="vwb-ver-main" aria-label="版本列表">
              {selected ? (
                <>
                  <div className="vwb-ver-main-head">
                    <h3 className="vwb-ver-main-title">
                      {selected.title} 的版本
                      <span className="vwb-panel-count">
                        当前 {selected.current || '—'} · 共 {versions.length} 个
                      </span>
                    </h3>
                  </div>

                  <div className="vwb-ver-scroll">
                    <table className="vwb-ver-table">
                      <thead>
                        <tr>
                          <th scope="col">版本</th>
                          <th scope="col">创建时间</th>
                          <th scope="col">备注</th>
                          <th scope="col">文件数</th>
                          <th scope="col">大小</th>
                          <th scope="col">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {versions.map((version) => {
                          const key = `${selected.id}:${version.id}`
                          const open = Boolean(expanded[key])
                          const isCurrent = version.current === true || selected.current === version.id
                          return (
                            <Fragment key={key}>
                              <tr
                                className="vwb-ver-row"
                                data-current={isCurrent ? 'true' : 'false'}
                              >
                                <td className="vwb-ver-idcell">
                                  <button
                                    type="button"
                                    className="vwb-ver-id vwb-mono"
                                    onClick={() => toggleExpanded(key)}
                                    aria-expanded={open ? 'true' : 'false'}
                                    aria-label={`${version.id} ${open ? '收起' : '展开'}文件计数`}
                                    title="展开这个版本的文件计数（报告里没有逐文件名）"
                                  >
                                    {version.id}
                                  </button>
                                  {isCurrent ? <span className="vwb-badge vwb-badge--ok">当前</span> : null}
                                </td>
                                <td className="vwb-ver-time" title={version.createdAt || ''}>
                                  {formatCreatedAt(version.createdAt)}
                                </td>
                                <td className="vwb-ver-note">{version.note || '（无备注）'}</td>
                                <td className="vwb-ver-num">{version.files ?? 0}</td>
                                <td
                                  className="vwb-ver-num"
                                  title={`${Number(version.bytes) || 0} 字节`}
                                >
                                  {formatMb(version.bytes)}
                                </td>
                                <td className="vwb-ver-action">
                                  {isCurrent ? (
                                    <span className="vwb-ver-current-note">当前版本</span>
                                  ) : (
                                    <button
                                      type="button"
                                      className="vwb-btn vwb-btn--sm"
                                      onClick={() => setCurrent(selected, version)}
                                      disabled={Boolean(switching)}
                                      aria-label={`把「${selected.title}」的当前版本设为 ${version.id}`}
                                      title="只挪指针：不复制、不删除任何版本"
                                    >
                                      {switching === version.id ? '切换中…' : '设为当前'}
                                    </button>
                                  )}
                                </td>
                              </tr>
                              {open ? (
                                <tr className="vwb-ver-detail">
                                  <td colSpan={6}>
                                    这个版本共 {version.files ?? 0} 个文件，合计{' '}
                                    {formatMb(version.bytes)}。版本报告里只有文件数与字节数，
                                    没有逐文件名清单。
                                  </td>
                                </tr>
                              ) : null}
                            </Fragment>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="vwb-muted">左边选一个阶段看版本。</p>
              )}
            </div>
          </div>

          <section className="vwb-history" aria-label="最近操作">
            <div className="vwb-history-head">
              <h3 className="vwb-history-title">最近操作</h3>
              <span className="vwb-history-count">
                {history.length > 0 ? `最近 ${history.length} 条` : '暂无记录'}
              </span>
            </div>
            {history.length === 0 ? (
              <p className="vwb-muted vwb-ver-hist-empty">
                还没有操作记录。通过 / 退回 / 执行 / 播种都会写进这里，能回看谁在什么时候改了哪一版。
              </p>
            ) : (
              <ol className="vwb-hist-list">
                {history.map((entry, index) => {
                  const stage = stages.find((item) => item.id === entry.stage) ?? null
                  return (
                    <li className="vwb-hist-item" key={`${entry.at ?? ''}-${index}`}>
                      <span
                        className="vwb-hist-dot"
                        data-tone={actionTone(entry.action)}
                        aria-hidden="true"
                      />
                      <div className="vwb-hist-body">
                        <p className="vwb-hist-line">
                          <strong>{actionLabel(entry.action)}</strong>
                          <span className="vwb-muted">
                            {stage ? stage.title : (
                              <span className="vwb-mono">{entry.stage || '项目'}</span>
                            )}
                            {entry.version ? ` · ${entry.version}` : ''}
                          </span>
                          {entry.by ? <span className="vwb-by">{entry.by}</span> : null}
                        </p>
                        {entry.note ? <p className="vwb-hist-note">{entry.note}</p> : null}
                      </div>
                      <span className="vwb-hist-time">{entry.atLabel || entry.at || '—'}</span>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>
        </>
      )}
    </div>
  )
}

export default function VersionsPage(props) {
  return (
    <ErrorBoundary label="版本历史">
      <VersionsPageInner {...props} />
    </ErrorBoundary>
  )
}
