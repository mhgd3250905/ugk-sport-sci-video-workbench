/**
 * 4 个开哥确认点（2026-12-08 晚定稿：对话 + 4 确认点 + 后段进度）。
 *
 *  - 默认导出 `ConfirmGates`：一条 4 张卡的确认带（「对话」页顶部用紧凑版，「确认点」页用完整版）。
 *  - 具名导出 `ConfirmGatesPage`：「确认点」主入口页（自己拉项目详情，4 张卡 + 最近确认记录）。
 *  - 通过：POST /projects/<slug>/approve（备注可空）；退回：POST /reject（原因必填）。
 *    数据来源只有 `GET /projects/<slug>` 的 `stages[].gate`，不另造后端。
 *  - 没到确认点（todo / running / failed）不摆假按钮，只写清「先做什么」。
 */
import React, { useCallback, useEffect, useId, useState } from 'react'
import * as api from '../api.js'
import Icon from './Icons.jsx'
import Modal from './Modal.jsx'
import StatusPill from './StatusPill.jsx'
import { ErrorPanel } from './EmptyState.jsx'
import { PageLoading } from './Skeleton.jsx'
import { actionLabel, actionTone } from './Utils.jsx'

/** 选定方向里的 4 个确认点顺序；后端多出来的 gate 阶段排在后面，不丢。 */
export const GATE_ORDER = ['brief', 'copy', 'asset-spec', 'qc']

const GATE_META = {
  brief: { short: '选题', detail: '受众 / 论点 / 钩子三件套' },
  copy: { short: '口播定稿', detail: '逐句口播稿，定稿才往下走' },
  'asset-spec': { short: '新素材样帧', detail: 'Pose-Hub 新素材先看样帧' },
  qc: { short: '成片', detail: '质检 0 fail 后再交开哥看' },
}

/** 从 stages 里挑出 4 个确认点（顺序固定，未知 gate 追加到末尾）。 */
export function gateStages(stages) {
  const list = Array.isArray(stages) ? stages : []
  const byId = new Map(list.map((stage) => [stage.id, stage]))
  const known = GATE_ORDER.map((id) => byId.get(id)).filter(Boolean)
  const extra = list
    .filter((stage) => stage.gate && !GATE_ORDER.includes(stage.id))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  return [...known, ...extra]
}

export function gateShortLabel(stage) {
  return GATE_META[stage?.id]?.short ?? stage?.title ?? stage?.id ?? '确认点'
}

/** 确认点展示状态：只看阶段 state，不伪造进度。 */
function gateDisplay(stage) {
  switch (stage?.state) {
    case 'done':
      return { label: '已通过', tone: 'ok' }
    case 'needs_review':
      return { label: '待确认', tone: 'warn' }
    case 'failed':
      return { label: '失败', tone: 'bad' }
    case 'running':
      return { label: '进行中', tone: 'run' }
    default:
      // 还没产出也算「待确认」，但按钮不可点，避免点了必失败。
      return { label: '待确认', tone: 'todo' }
  }
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function GateCard({ stage, index, busy, onApprove, onReject }) {
  const display = gateDisplay(stage)
  const canDecide = stage.state === 'needs_review'
  const waiting =
    stage.state === 'todo' || stage.state === 'running' || stage.state === 'failed'
  return (
    <article
      className="vwb-gate-card"
      data-state={stage.state}
      aria-label={`确认点 ${index + 1}：${gateShortLabel(stage)}，${display.label}`}
    >
      <header className="vwb-gate-card-head">
        <span className="vwb-gate-card-no" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="vwb-gate-card-name">
          <h4>{gateShortLabel(stage)}</h4>
          <p>{GATE_META[stage.id]?.detail ?? stage.title}</p>
        </div>
        <span className="vwb-pill" data-tone={display.tone} title={`状态：${display.label}`}>
          <span className="vwb-pill-dot" aria-hidden="true" />
          {display.label}
        </span>
      </header>

      <div className="vwb-gate-card-meta">
        <span className="vwb-gate-card-stage">{stage.title}</span>
        {stage.version ? (
          <span className="vwb-mono">{stage.version}</span>
        ) : (
          <span className="vwb-muted">无版本</span>
        )}
        {stage.updatedAtLabel ? (
          <span className="vwb-muted">{stage.updatedAtLabel}</span>
        ) : null}
      </div>

      {stage.note ? (
        <p className="vwb-gate-card-note" title={stage.note}>
          {stage.note}
        </p>
      ) : null}

      {canDecide ? (
        <div className="vwb-gate-card-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--primary vwb-btn--sm"
            onClick={() => onApprove(stage)}
            disabled={busy}
            aria-label={`通过确认点「${gateShortLabel(stage)}」`}
          >
            <Icon name="check" size={12} />
            {busy ? '提交中…' : '通过'}
          </button>
          <button
            type="button"
            className="vwb-btn vwb-btn--danger vwb-btn--sm"
            onClick={() => onReject(stage)}
            disabled={busy}
            title="退回必须写原因，意见会写进确认记录"
          >
            退回
          </button>
        </div>
      ) : stage.state === 'done' ? (
        <p className="vwb-gate-card-ok">
          <Icon name="check" size={13} />
          已通过{stage.version ? ` ${stage.version}` : ''}，可以往下走
        </p>
      ) : (
        <p className="vwb-gate-card-wait">
          {stage.state === 'failed'
            ? '阶段失败：先按失败原因处理，再回来确认。'
            : waiting
              ? '还没到确认点：先产出内容，状态变成「待确认」再点通过。'
              : '等状态更新。'}
        </p>
      )}
    </article>
  )
}

/**
 * 4 个确认点确认带。
 *
 * @param {object} props
 * @param {string} props.slug
 * @param {any[]} [props.stages] GET /projects/<slug> 的 project.stages
 * @param {any[]} [props.history] 完整版才显示「最近确认」
 * @param {(result: {project:any, history:any[]}) => void} [props.onUpdated] 通过/退回后的最新项目
 * @param {(text: string, tone?: string) => void} [props.pushToast]
 * @param {'compact'|'full'} [props.variant]
 */
export default function ConfirmGates({
  slug,
  stages = [],
  history = [],
  onUpdated,
  pushToast,
  variant = 'compact',
}) {
  const uid = useId()
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [rejectTarget, setRejectTarget] = useState(null)
  const [note, setNote] = useState('')
  const [rejectBusy, setRejectBusy] = useState(false)

  const list = gateStages(stages)
  const approved = list.filter((stage) => stage.state === 'done').length
  const gateIds = new Set(list.map((stage) => stage.id))
  const records = (Array.isArray(history) ? history : [])
    .filter((entry) => gateIds.has(entry.stage))
    .slice(0, 8)
  const stageById = new Map(list.map((stage) => [stage.id, stage]))

  const applyResult = useCallback(
    (result) => {
      onUpdated?.({
        project: result?.project ?? null,
        history: Array.isArray(result?.history) ? result.history : [],
      })
    },
    [onUpdated],
  )

  const approve = useCallback(
    async (stage) => {
      if (busyId || !slug) return
      setBusyId(stage.id)
      setError('')
      try {
        const result = await api.approveStage(slug, stage.id)
        applyResult(result)
        pushToast?.(`已通过「${gateShortLabel(stage)}」，确认点记为已通过。`, 'ok')
      } catch (cause) {
        setError(`通过失败：${messageOf(cause)}`)
      } finally {
        setBusyId('')
      }
    },
    [applyResult, busyId, pushToast, slug],
  )

  const openReject = (stage) => {
    setRejectTarget(stage)
    setNote('')
    setError('')
  }

  const closeReject = () => {
    if (rejectBusy) return
    setRejectTarget(null)
    setNote('')
  }

  const submitReject = async () => {
    if (!rejectTarget || rejectBusy || !slug) return
    const reason = note.trim()
    if (reason === '') {
      setError('退回必须写原因：写清哪里要改、下一轮怎么改。')
      return
    }
    setRejectBusy(true)
    setError('')
    try {
      const result = await api.rejectStage(slug, rejectTarget.id, reason)
      applyResult(result)
      pushToast?.(`已退回「${gateShortLabel(rejectTarget)}」，原因已写进确认记录。`, 'warn')
      setRejectBusy(false)
      setRejectTarget(null)
      setNote('')
    } catch (cause) {
      setRejectBusy(false)
      setError(`退回失败：${messageOf(cause)}`)
    }
  }

  if (list.length === 0) {
    return (
      <section className="vwb-gate-block" aria-label="4 个开哥确认点">
        <p className="vwb-muted" style={{ fontSize: 12 }}>
          还没有读到确认点数据。
        </p>
      </section>
    )
  }

  return (
    <section className="vwb-gate-block" aria-label="4 个开哥确认点">
      <div className="vwb-gate-block-head">
        <h3 className="vwb-gate-block-title">
          <Icon name="shield" size={14} />
          4 个确认点
        </h3>
        <span className="vwb-gate-block-count">
          已通过 {approved}/{list.length}
        </span>
      </div>

      <div className="vwb-gate-strip">
        {list.map((stage, index) => (
          <GateCard
            key={stage.id}
            stage={stage}
            index={index}
            busy={busyId === stage.id}
            onApprove={approve}
            onReject={openReject}
          />
        ))}
      </div>

      {error && !rejectTarget ? (
        <div className="vwb-form-error" role="alert">
          <Icon name="alert" size={14} />
          <span>{error}</span>
        </div>
      ) : null}

      {variant === 'full' ? (
        <section className="vwb-history" aria-label="最近确认记录">
          <div className="vwb-history-head">
            <h3 className="vwb-history-title">最近确认</h3>
            <span className="vwb-history-count">
              {records.length > 0 ? `最近 ${records.length} 条` : '暂无记录'}
            </span>
          </div>
          {records.length === 0 ? (
            <p className="vwb-muted" style={{ fontSize: 12, padding: '8px 0' }}>
              还没有确认记录。通过 / 退回都会写进这里，谁在什么时候改了哪一版、为什么，都能回看。
            </p>
          ) : (
            <ol className="vwb-hist-list">
              {records.map((entry, index) => {
                const stage = stageById.get(entry.stage)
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
                          {stage ? gateShortLabel(stage) : entry.stage || '项目'}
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
      ) : null}

      {rejectTarget ? (
        <Modal
          title={`退回「${gateShortLabel(rejectTarget)}」${
            rejectTarget.version ? ` ${rejectTarget.version}` : ''
          }`}
          description="退回后该阶段回到「进行中」，意见会写进确认记录，下一轮按它改。"
          onClose={closeReject}
          busy={rejectBusy}
          footer={
            <>
              <button
                type="button"
                className="vwb-btn"
                onClick={closeReject}
                disabled={rejectBusy}
              >
                取消
              </button>
              <button
                type="button"
                className="vwb-btn vwb-btn--danger"
                onClick={submitReject}
                disabled={rejectBusy || note.trim() === ''}
              >
                {rejectBusy ? '提交中…' : '确认退回'}
              </button>
            </>
          }
        >
          <div className="vwb-field">
            <label className="vwb-field-label" htmlFor={`${uid}-reject-note`}>
              <span>
                退回原因
                <span className="vwb-req" aria-hidden="true">
                  *
                </span>
              </span>
              <span className="vwb-field-count" data-over={note.length > 200 ? 'true' : 'false'}>
                {note.length} / 200 字
              </span>
            </label>
            <textarea
              id={`${uid}-reject-note`}
              className="vwb-textarea"
              data-autofocus
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, 200))}
              placeholder="写清哪里要改、下一轮怎么改，例如「第二句太书面，改成口语；钩子直接说俯卧撑」"
              aria-invalid={note.trim() === ''}
            />
            {note.trim() === '' ? (
              <p className="vwb-field-error">退回必须写原因，否则下一轮不知道要改什么。</p>
            ) : null}
          </div>
          {error ? (
            <div className="vwb-form-error" role="alert">
              <Icon name="alert" size={14} />
              <span>{error}</span>
            </div>
          ) : null}
        </Modal>
      ) : null}
    </section>
  )
}

/** 「确认点」主入口页：4 张卡 + 最近确认记录（数据自己拉，旧页一个不动）。 */
export function ConfirmGatesPage({ slug, pushToast, onProjectUpdated }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(
    async (options = {}) => {
      if (!slug) return
      const silent = Boolean(options.silent)
      if (silent) setRefreshing(true)
      else setLoading(true)
      setError('')
      try {
        const data = await api.getProject(slug)
        setDetail({ project: data.project, history: data.history ?? [] })
      } catch (cause) {
        const message = messageOf(cause)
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
  const history = detail?.history ?? []

  if (loading) {
    return (
      <div className="vwb-page">
        <PageLoading label={`正在读取 ${slug} 的 4 个确认点…`} />
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="vwb-page">
        <ErrorPanel
          title="确认点没加载出来"
          message={error || '没有拿到这一期的数据。'}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      </div>
    )
  }

  return (
    <div className="vwb-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">确认点</h2>
          <p className="vwb-page-sub">
            只有这 4 个地方需要开哥点头：选题 / 口播定稿 / 新素材样帧 / 成片。通过就往下走，退回要写原因。
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={refreshing}
            aria-label="刷新确认点数据"
          >
            <Icon name="refresh" size={13} className={refreshing ? 'vwb-spin' : ''} />
            {refreshing ? '刷新中…' : '刷新'}
          </button>
        </div>
      </div>

      <ConfirmGates
        slug={slug}
        stages={project.stages ?? []}
        history={history}
        variant="full"
        pushToast={pushToast}
        onUpdated={(result) => {
          if (result.project) {
            setDetail({ project: result.project, history: result.history ?? [] })
            onProjectUpdated?.(result.project)
          }
        }}
      />
    </div>
  )
}
