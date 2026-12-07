/**
 * 一期 · 阶段看板
 *
 *  - 顶部项目头：期号 + 标题 + 14 段真实进度 + 项目目录（可复制）+ 刷新
 *  - 6 组 / 14 张阶段卡：状态色、状态中文、版本号、阻塞原因、🛑 gate 标记
 *  - gate 且 needs_review 时出现「通过 / 退回」；退回必须填原因
 *  - 底部「最近确认」时间线（atLabel 由接口给，浏览器不算时区）
 */
import React, { useCallback, useEffect, useId, useState } from 'react'
import * as api from '../api.js'
import Icon from '../components/Icons.jsx'
import StatusPill from '../components/StatusPill.jsx'
import Modal from '../components/Modal.jsx'
import { ErrorPanel } from '../components/EmptyState.jsx'
import { BoardSkeleton } from '../components/Skeleton.jsx'
import { StageStrip } from '../components/ProgressBar.jsx'
import {
  actionLabel,
  actionTone,
  copyText,
  currentStage,
  groupStages,
  nextActionHint,
  percent,
  summarizeStates,
} from '../components/Utils.jsx'

const LEGEND = [
  { key: 'todo', label: '待定' },
  { key: 'running', label: '进行中' },
  { key: 'needs_review', label: '待开哥确认' },
  { key: 'done', label: '已定' },
  { key: 'failed', label: '失败' },
]

const LEGEND_TONE = { todo: 'todo', running: 'run', needs_review: 'warn', done: 'ok', failed: 'bad' }

function StageCard({ stage, onApprove, onReject }) {
  const canDecide = Boolean(stage.gate) && stage.state === 'needs_review'
  return (
    <article
      className="vwb-stage"
      data-tone={LEGEND_TONE[stage.state] ?? 'todo'}
      aria-label={`阶段 ${stage.order} ${stage.title}，${stage.stateLabel || ''}`}
    >
      <header className="vwb-stage-head">
        <span className="vwb-stage-order" aria-hidden="true">
          {String(stage.order).padStart(2, '0')}
        </span>
        <h4 className="vwb-stage-title">{stage.title}</h4>
        {stage.gate ? (
          <span className="vwb-gate" title="开哥确认点：需要开哥通过才能继续">
            🛑 确认点
          </span>
        ) : null}
        <StatusPill state={stage.state} label={stage.stateLabel} />
      </header>

      <div className="vwb-stage-meta">
        {stage.version ? (
          <span className="vwb-stage-version" title="当前版本">
            {stage.version}
          </span>
        ) : (
          <span className="vwb-stage-version" title="还没有产出">
            无版本
          </span>
        )}
        {stage.updatedAtLabel ? (
          <span className="vwb-stage-updated">{stage.updatedAtLabel}</span>
        ) : null}
      </div>

      {stage.note ? (
        <p className="vwb-stage-note" title={stage.note}>
          {stage.note}
        </p>
      ) : null}

      {!stage.ready &&
      stage.blockedReason &&
      stage.state !== 'done' &&
      stage.state !== 'needs_review' ? (
        <p className="vwb-blocked" title={stage.blockedReason}>
          {stage.blockedReason}
        </p>
      ) : null}

      {canDecide ? (
        <div className="vwb-stage-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--primary vwb-btn--sm"
            onClick={() => onApprove(stage)}
            aria-label={`通过阶段「${stage.title}」`}
          >
            <Icon name="check" size={12} />
            通过
          </button>
          <button
            type="button"
            className="vwb-btn vwb-btn--danger vwb-btn--sm"
            onClick={() => onReject(stage)}
            aria-label={`退回阶段「${stage.title}」，需要填写原因`}
          >
            退回
          </button>
        </div>
      ) : null}
    </article>
  )
}

export default function BoardPage({ slug, onBack, onProjectUpdated, pushToast }) {
  const uid = useId()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [decision, setDecision] = useState(null)
  const [note, setNote] = useState('')
  const [decisionBusy, setDecisionBusy] = useState(false)
  const [decisionError, setDecisionError] = useState('')

  const load = useCallback(
    async (options = {}) => {
      const silent = Boolean(options.silent)
      if (!slug) return
      if (silent) setRefreshing(true)
      else setLoading(true)
      setError('')
      try {
        const data = await api.getProject(slug)
        setDetail({ project: data.project, history: data.history ?? [] })
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause)
        if (silent) pushToast?.(`刷新失败：${message}`, 'bad')
        else setError(message)
      } finally {
        if (silent) setRefreshing(false)
        else setLoading(false)
      }
    },
    [pushToast, slug],
  )

  useEffect(() => {
    load()
  }, [load])

  const project = detail?.project ?? null
  const stages = project?.stages ?? []
  const history = detail?.history ?? []
  const counts = summarizeStates(stages)
  const done = counts.done
  const total = stages.length || project?.progress?.total || 14
  const current = currentStage(stages)
  const groups = groupStages(stages)

  const openDecision = (kind, stage) => {
    setDecision({ kind, stage })
    setNote('')
    setDecisionError('')
  }

  const closeDecision = () => {
    if (decisionBusy) return
    setDecision(null)
    setNote('')
    setDecisionError('')
  }

  const submitDecision = async () => {
    if (!decision || decisionBusy) return
    const { kind, stage } = decision
    const trimmed = note.trim()
    if (kind === 'reject' && trimmed === '') {
      setDecisionError('退回必须写原因：写清哪里要改、下一轮怎么改。')
      return
    }
    setDecisionBusy(true)
    setDecisionError('')
    try {
      const result =
        kind === 'approve'
          ? await api.approveStage(slug, stage.id, trimmed || undefined)
          : await api.rejectStage(slug, stage.id, trimmed)
      setDetail({ project: result.project, history: result.history ?? [] })
      onProjectUpdated?.(result.project)
      pushToast?.(
        kind === 'approve'
          ? `已通过「${stage.title}」，阶段记为「已定」。`
          : `已退回「${stage.title}」，原因已写进确认记录。`,
        kind === 'approve' ? 'ok' : 'warn',
      )
      setDecisionBusy(false)
      closeDecisionAfterSuccess()
      load({ silent: true })
    } catch (cause) {
      setDecisionBusy(false)
      setDecisionError(cause instanceof Error ? cause.message : String(cause))
    }
  }

  const closeDecisionAfterSuccess = () => {
    setDecision(null)
    setNote('')
    setDecisionError('')
  }

  const onCopyDir = async () => {
    if (!project?.dir) return
    const ok = await copyText(project.dir)
    pushToast?.(ok ? '项目目录已复制。' : '复制失败，请手动选中目录文字复制。', ok ? 'ok' : 'warn')
  }

  if (loading) {
    return (
      <div className="vwb-page">
        <div className="vwb-page-head">
          <div>
            <h2 className="vwb-page-title">阶段看板</h2>
            <p className="vwb-page-sub">正在读取 {slug} 的阶段状态…</p>
          </div>
          <div className="vwb-page-actions">
            <button type="button" className="vwb-btn" onClick={onBack}>
              <Icon name="left" size={13} />
              项目列表
            </button>
          </div>
        </div>
        <BoardSkeleton />
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="vwb-page">
        <div className="vwb-page-head">
          <div>
            <h2 className="vwb-page-title">阶段看板</h2>
            <p className="vwb-page-sub">项目：{slug || '未选择'}</p>
          </div>
          <div className="vwb-page-actions">
            <button type="button" className="vwb-btn" onClick={onBack}>
              <Icon name="left" size={13} />
              项目列表
            </button>
          </div>
        </div>
        <ErrorPanel
          title="看板没加载出来"
          message={error || '没有拿到这一期的数据。'}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      </div>
    )
  }

  const decisionStage = decision?.stage ?? null
  const rejectInvalid = decision?.kind === 'reject' && note.trim() === ''

  return (
    <div className="vwb-page">
      <div className="vwb-board">
        <section className="vwb-board-head" aria-label="项目头">
          <div className="vwb-board-title-row">
            <div className="vwb-board-heading">
              <button type="button" className="vwb-btn vwb-btn--sm" onClick={onBack}>
                <Icon name="left" size={12} />
                项目列表
              </button>
              <span className="vwb-ep">{project.episode || '未编号'}</span>
              <h2>{project.title}</h2>
              {project.slug ? <span className="vwb-chip vwb-mono">{project.slug}</span> : null}
            </div>
            <div className="vwb-board-actions">
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={() => load({ silent: true })}
                disabled={refreshing}
                aria-label="刷新看板数据"
              >
                <Icon name="refresh" size={13} className={refreshing ? 'vwb-spin' : ''} />
                {refreshing ? '刷新中…' : '刷新'}
              </button>
            </div>
          </div>

          <div className="vwb-progress-row">
            <StageStrip stages={stages} />
            <span className="vwb-progress-label">
              <strong>{done}</strong>/{total} 已定 · {percent(done, total)}%
            </span>
          </div>

          <div className="vwb-board-meta">
            <span className="vwb-current">
              <span>当前：</span>
              {current ? (
                <>
                  <strong>
                    {String(current.order).padStart(2, '0')} {current.title}
                  </strong>
                  <StatusPill state={current.state} label={current.stateLabel} />
                  <span>· {nextActionHint(current)}</span>
                </>
              ) : (
                <strong>全部 {total} 个阶段已定</strong>
              )}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <span className="vwb-dir" title={project.dir}>
              <Icon name="folder" size={12} />
              <code>{project.dir}</code>
            </span>
            <button
              type="button"
              className="vwb-btn vwb-btn--icon"
              onClick={onCopyDir}
              aria-label="复制项目目录路径"
              title="复制项目目录路径"
            >
              <Icon name="copy" size={14} />
            </button>
            <span className="vwb-chip">
              {project.spec?.width ?? 1080}×{project.spec?.height ?? 1920} ·{' '}
              {project.spec?.fps ?? 30} fps
            </span>
            <span className="vwb-chip">更新 {project.updatedAtLabel ?? '—'}</span>
          </div>

          <div className="vwb-legend" aria-label="状态图例">
            {LEGEND.map((item) => (
              <span className="vwb-legend-item" key={item.key}>
                <span className="vwb-legend-dot" data-tone={LEGEND_TONE[item.key]} aria-hidden="true" />
                {item.label} {counts[item.key] ?? 0}
              </span>
            ))}
          </div>
        </section>

        <div className="vwb-groups">
          {groups.map((group) => (
            <section className="vwb-group" key={group.group} aria-label={`${group.group}阶段`}>
              <header className="vwb-group-head">
                <h3 className="vwb-group-title">{group.group}</h3>
                <span className="vwb-group-count">{group.stages.length} 个阶段</span>
              </header>
              <div className="vwb-group-grid">
                {group.stages.map((stage) => (
                  <StageCard
                    key={stage.id}
                    stage={stage}
                    onApprove={(target) => openDecision('approve', target)}
                    onReject={(target) => openDecision('reject', target)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>

        <section className="vwb-history" aria-label="最近确认">
          <div className="vwb-history-head">
            <h3 className="vwb-history-title">最近确认</h3>
            <span className="vwb-history-count">
              {history.length > 0 ? `最近 ${history.length} 条` : '暂无记录'}
            </span>
          </div>
          {history.length === 0 ? (
            <p className="vwb-muted" style={{ fontSize: 12, padding: '8px 0' }}>
              还没有确认记录。通过 / 退回都会写进这里，谁在什么时候改了哪一版、为什么，都能回看。
            </p>
          ) : (
            <ol className="vwb-hist-list">
              {history.map((entry, index) => {
                const stage = stages.find((item) => item.id === entry.stage)
                return (
                  <li className="vwb-hist-item" key={`${entry.at ?? ''}-${index}`}>
                    <span className="vwb-hist-dot" data-tone={actionTone(entry.action)} aria-hidden="true" />
                    <div className="vwb-hist-body">
                      <p className="vwb-hist-line">
                        <strong>{actionLabel(entry.action)}</strong>
                        <span className="vwb-muted">
                          {stage ? `${String(stage.order).padStart(2, '0')} ${stage.title}` : entry.stage || '项目'}
                          {entry.version ? ` · ${entry.version}` : ''}
                        </span>
                        {entry.by ? <span className="vwb-by">{entry.by}</span> : null}
                      </p>
                      {entry.note ? <p className="vwb-hist-note">{entry.note}</p> : null}
                    </div>
                    <time className="vwb-hist-time">{entry.atLabel ?? ''}</time>
                  </li>
                )
              })}
            </ol>
          )}
        </section>
      </div>

      {decision && decisionStage ? (
        <Modal
          title={
            decision.kind === 'approve'
              ? `通过「${decisionStage.title}」${decisionStage.version ? ` ${decisionStage.version}` : ''}？`
              : `退回「${decisionStage.title}」${decisionStage.version ? ` ${decisionStage.version}` : ''}`
          }
          description={
            decision.kind === 'approve'
              ? '通过后该阶段记为「已定」，下一阶段会解锁。备注可留空。'
              : '退回后该阶段回到「进行中」，意见会写进确认记录，下一轮要按它改。'
          }
          onClose={closeDecision}
          busy={decisionBusy}
          footer={
            <>
              <button
                type="button"
                className="vwb-btn"
                onClick={closeDecision}
                disabled={decisionBusy}
              >
                取消
              </button>
              <button
                type="button"
                className={`vwb-btn ${decision.kind === 'approve' ? 'vwb-btn--primary' : 'vwb-btn--danger'}`}
                onClick={submitDecision}
                disabled={decisionBusy || rejectInvalid}
              >
                {decisionBusy
                  ? '提交中…'
                  : decision.kind === 'approve'
                    ? '确认通过'
                    : '确认退回'}
              </button>
            </>
          }
        >
          <div className="vwb-field">
            <label className="vwb-field-label" htmlFor={`${uid}-note`}>
              <span>
                {decision.kind === 'approve' ? '备注（可选）' : '退回原因（必填）'}
                {decision.kind === 'reject' ? (
                  <span className="vwb-req" aria-hidden="true">
                    *
                  </span>
                ) : null}
              </span>
              <span className="vwb-field-count" data-over={note.length > 200 ? 'true' : 'false'}>
                {note.length} / 200 字
              </span>
            </label>
            <textarea
              id={`${uid}-note`}
              className="vwb-textarea"
              data-autofocus
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, 200))}
              placeholder={
                decision.kind === 'approve'
                  ? '可选：写一句依据，例如「可以，按这个来」'
                  : '写清哪里要改、下一轮怎么改，例如「第二句太书面，改成口语；钩子直接说俯卧撑」'
              }
              aria-invalid={decision.kind === 'reject' && note.trim() === ''}
            />
            {decision.kind === 'reject' && note.trim() === '' ? (
              <p className="vwb-field-error">退回必须写原因，否则下一轮不知道要改什么。</p>
            ) : null}
          </div>
          {decisionError ? (
            <div className="vwb-form-error" role="alert">
              <Icon name="alert" size={14} />
              <span>{decisionError}</span>
            </div>
          ) : null}
        </Modal>
      ) : null}
    </div>
  )
}
