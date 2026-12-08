/**
 * 一期 · 版本历史（契约 §10.3，路由 `#/p/<slug>/versions`）
 *
 *  - 左列：有版本的阶段（只列 versions.length > 0），阶段名 + 状态 + 当前版本号。
 *  - 右列：选中阶段的版本表（版本 / 创建时间 / 备注 / 文件数 / 大小），
 *    `current` 高亮标「当前」；非当前版本给「设为当前」（POST versions → 只挪指针，不删不覆盖）。
 *  - 点版本号展开：契约的 versionReport 只给 files/bytes 计数、没有逐文件名，所以只展示汇总。
 *  - 底部：最近操作时间线（history，用 atLabel；通过绿 / 退回红 / 执行蓝 / 播种灰 / 清理黄）。
 *  - W6「清理旧版本…」：弹确认框，先 `POST versions/prune`（不带 confirm）拿预览计划，
 *    列清每个阶段将删哪些版本，**预览过且 N 没改**才能点「确认删除」（不可恢复）。
 */
import React, { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import * as api from '../api.js'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import Icon from '../components/Icons.jsx'
import Modal from '../components/Modal.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'
import { STATE_TONE, actionLabel, actionTone } from '../components/Utils.jsx'

const PRUNE_KEEP_MIN = 1
const PRUNE_KEEP_MAX = 20
const DEFAULT_KEEP = 3

/** history.action 里 W6 新增的清理动作（Utils.jsx 的 ACTION_LABEL 没有它，这里补一条）。 */
const HISTORY_LABEL = { prune: '清理' }
const HISTORY_TONE = { prune: 'warn' }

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

  // ── W6 清理旧版本：先预览，再确认删除 ──────────────────────────────────
  const [pruneOpen, setPruneOpen] = useState(false)
  const [keep, setKeep] = useState(DEFAULT_KEEP)
  const [preview, setPreview] = useState(null)
  const [previewing, setPreviewing] = useState(false)
  const [pruning, setPruning] = useState(false)
  const [pruneError, setPruneError] = useState('')

  const openPrune = useCallback(() => {
    setKeep(DEFAULT_KEEP)
    setPreview(null)
    setPruneError('')
    setPruneOpen(true)
  }, [])

  const closePrune = useCallback(() => {
    if (previewing || pruning) return
    setPruneOpen(false)
    setPruneError('')
  }, [previewing, pruning])

  /** 改保留数量就作废预览：必须重新看一遍清单才能确认删除（防误删）。 */
  const changeKeep = useCallback((raw) => {
    const parsed = Number.parseInt(String(raw ?? ''), 10)
    const next = Number.isFinite(parsed)
      ? Math.min(PRUNE_KEEP_MAX, Math.max(PRUNE_KEEP_MIN, parsed))
      : PRUNE_KEEP_MIN
    setKeep(next)
    setPreview(null)
    setPruneError('')
  }, [])

  const previewPrune = useCallback(async () => {
    if (!slug || previewing || pruning) return
    setPreviewing(true)
    setPruneError('')
    try {
      const data = await api.pruneVersions(slug, { keep })
      const plan = data?.plan ?? null
      if (!plan || !Array.isArray(plan.stages)) throw new Error('服务端没有返回清理计划。')
      setPreview({ plan, keep })
    } catch (cause) {
      setPreview(null)
      setPruneError(messageOf(cause))
    } finally {
      setPreviewing(false)
    }
  }, [keep, previewing, pruning, slug])

  const previewed = Boolean(preview && preview.keep === keep && preview.plan?.dryRun === true)
  const removable = previewed ? Number(preview.plan?.removedTotal) || 0 : 0
  const canConfirm = previewed && removable > 0 && !previewing && !pruning
  const confirmHint = !previewed
    ? '先点「先看会删什么」，看过清单才能确认删除'
    : removable === 0
      ? '所有阶段都在保留范围内，没有要删的版本'
      : '删除后不可恢复，请先核对上面的清单'

  const confirmPrune = useCallback(async () => {
    if (!canConfirm) return
    setPruning(true)
    setPruneError('')
    try {
      const data = await api.pruneVersions(slug, { keep, confirm: true })
      const removedTotal = Number(data?.plan?.removedTotal) || 0
      const next = data?.versions ?? null
      if (next) {
        setData({
          stages: Array.isArray(next.stages) ? next.stages : [],
          history: Array.isArray(next.history) ? next.history : [],
        })
      }
      setPruneOpen(false)
      setPreview(null)
      pushToast?.(`已清理 ${removedTotal} 个旧版本`, 'ok')
      // 以服务端最新读数为准再刷一次（失败时 load 自己会提示，不挡成功文案）。
      await load({ silent: true })
    } catch (cause) {
      setPruneError(messageOf(cause))
      pushToast?.(`清理旧版本失败：${messageOf(cause)}`, 'bad')
    } finally {
      setPruning(false)
    }
  }, [canConfirm, keep, load, pushToast, slug])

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
            onClick={openPrune}
            disabled={loading || Boolean(error)}
            aria-label="清理旧版本（先预览将删除的版本目录）"
            title="保留每个阶段当前版本 + 最近 N 个，其余版本目录永久删除；先预览再确认"
          >
            <Icon name="alert" size={13} />
            清理旧版本…
          </button>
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
                  const label = HISTORY_LABEL[entry.action] ?? actionLabel(entry.action)
                  const tone = HISTORY_TONE[entry.action] ?? actionTone(entry.action)
                  return (
                    <li className="vwb-hist-item" key={`${entry.at ?? ''}-${index}`}>
                      <span className="vwb-hist-dot" data-tone={tone} aria-hidden="true" />
                      <div className="vwb-hist-body">
                        <p className="vwb-hist-line">
                          <strong>{label}</strong>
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

      {pruneOpen ? (
        <Modal
          title="清理旧版本"
          description={
            <>
              保留每个阶段<strong>当前版本 + 最近 {keep} 个</strong>，其余版本目录会被
              <strong>永久删除</strong>（不可恢复）。
            </>
          }
          onClose={closePrune}
          busy={previewing || pruning}
          footer={
            <>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={closePrune}
                disabled={previewing || pruning}
              >
                关闭
              </button>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={previewPrune}
                disabled={previewing || pruning}
                data-autofocus
                aria-label={`预览保留 ${keep} 个时会删除哪些版本`}
              >
                {previewing ? '正在扫描…' : '先看会删什么'}
              </button>
              <button
                type="button"
                className={`vwb-btn vwb-btn--sm${canConfirm ? ' vwb-btn--danger' : ''}`}
                onClick={confirmPrune}
                disabled={!canConfirm}
                title={confirmHint}
                aria-label={
                  canConfirm
                    ? `确认删除预览里的 ${removable} 个旧版本（不可恢复）`
                    : `确认删除（${confirmHint}）`
                }
              >
                {pruning ? '删除中…' : '确认删除'}
              </button>
            </>
          }
        >
          <div className="vwb-prune-form">
            <label className="vwb-field-label" htmlFor="vwb-prune-keep">
              保留最近
            </label>
            <input
              id="vwb-prune-keep"
              className="vwb-input vwb-prune-keep"
              type="number"
              inputMode="numeric"
              min={PRUNE_KEEP_MIN}
              max={PRUNE_KEEP_MAX}
              step={1}
              value={keep}
              disabled={previewing || pruning}
              onChange={(event) => changeKeep(event.target.value)}
            />
            <span className="vwb-prune-unit">个</span>
          </div>
          <p className="vwb-field-hint">
            范围 {PRUNE_KEEP_MIN}–{PRUNE_KEEP_MAX}；每个阶段的当前版本永远保留，不受 N 影响。
            改了 N 就要重新预览一次。
          </p>

          {previewed ? (
            <div className="vwb-prune-plan" aria-label="清理预览">
              <p className="vwb-prune-plan-head">
                {removable > 0
                  ? `将删除 ${removable} 个版本目录（预览，还没有删任何东西）`
                  : '没有需要清理的版本：所有阶段都在保留范围内'}
              </p>
              <ul className="vwb-prune-stages">
                {(preview.plan.stages ?? []).map((planStage) => {
                  const title =
                    stages.find((item) => item.id === planStage.stage)?.title ?? planStage.stage
                  const removed = Array.isArray(planStage.removed) ? planStage.removed : []
                  return (
                    <li
                      className="vwb-prune-stage"
                      key={planStage.stage}
                      data-tone={removed.length > 0 ? 'bad' : 'ok'}
                    >
                      <span className="vwb-prune-stage-title">{title}</span>
                      {removed.length > 0 ? (
                        <span className="vwb-prune-stage-del">
                          将删除 <span className="vwb-mono">{removed.join('、')}</span>（共{' '}
                          {removed.length} 个）
                        </span>
                      ) : (
                        <span className="vwb-prune-stage-none">无需清理</span>
                      )}
                    </li>
                  )
                })}
              </ul>
              <p className="vwb-prune-note">
                预览口径：保留脚本按版本号排序的最近 {preview.keep} 个 + 当前版本；删除的是
                stages/&lt;阶段&gt;/v00x 目录本身。确认前不会动任何文件。
              </p>
            </div>
          ) : (
            <p className="vwb-note-box">
              还没预览。先点「先看会删什么」列出每个阶段将删除的版本号，核对完「确认删除」才可点。
            </p>
          )}

          {pruneError ? (
            <p className="vwb-dialog-error" role="alert">
              {pruneError}
            </p>
          ) : null}
        </Modal>
      ) : null}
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
