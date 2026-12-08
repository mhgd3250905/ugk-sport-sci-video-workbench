/**
 * 渲染队列面板（契约 §10.2，成片页内的一块，不单开页）
 *
 *  - 三个按钮：渲染成片（POST render）/ 只混音（POST mix）/ 跑质检（POST qc）。
 *  - render / mix 是入队任务：拿到 `{ queued, job }` 后轮询 `GET /queue`
 *    （1.5 s 一次、最多 15 分钟），展示 status / progress.percent / 最后一行日志；
 *    顺带列出队列里最近 5 条任务（按 seq 倒序）。
 *  - 完成 → 通知父级刷新成片数据 + toast；失败 → 红字 + `exitSummary.stdoutTail`。
 *  - 没有取消接口（契约写明 W6 才有），所以这里不放假按钮，只用一行小字说清楚。
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from './Icons.jsx'
import ProgressTrack from './ProgressTrack.jsx'

const POLL_INTERVAL_MS = 1500
const POLL_TIMEOUT_MS = 15 * 60 * 1000
const RECENT_LIMIT = 5

const FAILED_STATUS = new Set(['failed', 'cancelled', 'interrupted'])

const JOB_STATUS_LABEL = {
  queued: '排队中',
  running: '执行中',
  completed: '完成',
  failed: '失败',
  cancelled: '已取消',
  interrupted: '被中断',
}

const JOB_STATUS_TONE = {
  queued: 'todo',
  running: 'run',
  completed: 'ok',
  failed: 'bad',
  cancelled: 'bad',
  interrupted: 'bad',
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

/** 百分比：没有就不假装 0%，交给 ProgressTrack 走不确定进度。 */
function percentOf(job) {
  const value = Number(job?.progress?.percent)
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : null
}

function JobStatus({ status }) {
  const label = JOB_STATUS_LABEL[status] ?? status ?? '未知'
  const tone = JOB_STATUS_TONE[status] ?? 'todo'
  return (
    <span className="vwb-pill" data-tone={tone} title={`任务状态：${label}`}>
      <span className="vwb-pill-dot" aria-hidden="true" />
      {label}
    </span>
  )
}

export default function RenderQueuePanel({ slug, pushToast, onJobDone, canQc = true }) {
  const [jobs, setJobs] = useState([])
  const [summary, setSummary] = useState(null)
  const [jobsLoading, setJobsLoading] = useState(true)
  const [jobsError, setJobsError] = useState('')
  const [submitting, setSubmitting] = useState('')
  const [runError, setRunError] = useState('')
  const [active, setActive] = useState(null)
  const [polling, setPolling] = useState(false)
  const [pollError, setPollError] = useState('')
  const [timedOut, setTimedOut] = useState(false)
  const [pollToken, setPollToken] = useState(0)

  const activeJobIdRef = useRef('')
  const activeKindRef = useRef('')
  const startedAtRef = useRef(0)

  const applyQueue = useCallback((data) => {
    const list = Array.isArray(data?.jobs) ? data.jobs : []
    setJobs(list)
    setSummary(data?.summary ?? null)
    setJobsError('')
    return list
  }, [])

  const loadQueue = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setJobsLoading(true)
      try {
        const data = await api.getQueue()
        applyQueue(data)
      } catch (cause) {
        if (silent) pushToast?.(`刷新队列失败：${messageOf(cause)}`, 'bad')
        else setJobsError(messageOf(cause))
      } finally {
        if (!silent) setJobsLoading(false)
      }
    },
    [applyQueue, pushToast, slug],
  )

  useEffect(() => {
    loadQueue()
  }, [loadQueue])

  const startJob = useCallback(
    async (kind) => {
      if (!slug || submitting || polling) return
      setSubmitting(kind)
      setRunError('')
      try {
        const data = kind === 'mix' ? await api.startMix(slug) : await api.startRender(slug)
        const job = data?.job ?? null
        if (!data || data.queued !== true || !job?.id) {
          setRunError('服务端没有返回任务号：稍后点「刷新队列」看看有没有排进去。')
          return
        }
        activeJobIdRef.current = job.id
        activeKindRef.current = kind
        startedAtRef.current = Date.now()
        setActive({ job, kind })
        setPolling(true)
        setTimedOut(false)
        setPollError('')
        setPollToken((value) => value + 1)
        await loadQueue({ silent: true })
        pushToast?.(
          `已入队：${job.label ?? (kind === 'mix' ? '混音任务' : '渲染任务')}。每 1.5 秒查一次队列，完成会自动刷新成片。`,
          'ok',
        )
      } catch (cause) {
        setRunError(messageOf(cause))
        pushToast?.(`入队失败：${messageOf(cause)}`, 'bad')
      } finally {
        setSubmitting('')
      }
    },
    [loadQueue, polling, pushToast, slug, submitting],
  )

  // ── 轮询队列：每个 pollToken 起一条链，1.5 s 一次，读到终态就停 ─────────
  useEffect(() => {
    if (!pollToken) return undefined
    const jobId = activeJobIdRef.current
    if (!jobId) return undefined
    let cancelled = false
    let timer = null
    const kindLabel = activeKindRef.current === 'mix' ? '混音' : '渲染'

    const tick = async () => {
      if (cancelled) return
      try {
        const data = await api.getQueue()
        if (cancelled) return
        const list = applyQueue(data)
        const job = list.find((item) => item.id === jobId) ?? null
        if (!job) {
          setPolling(false)
          setPollError(
            '队列里已经看不到这个任务（可能被清理了）：点「刷新队列」看看最终结果。',
          )
          return
        }
        setActive({ job, kind: activeKindRef.current })
        if (job.status === 'completed') {
          setPolling(false)
          await onJobDone?.(activeKindRef.current)
          if (cancelled) return
          pushToast?.(`${kindLabel}完成：${job.label ?? jobId}。成片数据已刷新。`, 'ok')
          return
        }
        if (FAILED_STATUS.has(job.status)) {
          setPolling(false)
          const detail =
            job.exitSummary?.stdoutTail || job.progress?.line || `任务状态：${job.status}`
          setRunError(`${kindLabel}失败：${detail}`)
          pushToast?.(`${kindLabel}失败：${detail}`, 'bad')
          return
        }
      } catch (cause) {
        if (cancelled) return
        setPolling(false)
        setPollError(messageOf(cause))
        return
      }
      timer = window.setTimeout(tick, POLL_INTERVAL_MS)
    }

    timer = window.setTimeout(tick, 200)
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [applyQueue, onJobDone, pollToken, pushToast])

  // 15 分钟还没跑完：停轮询（任务本身不会被取消），提示手动刷新。
  useEffect(() => {
    if (!polling) return undefined
    const startedAt = startedAtRef.current || Date.now()
    const timer = window.setInterval(() => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        setPolling(false)
        setTimedOut(true)
        pushToast?.(
          '等了 15 分钟还没跑完：任务还在队列里，可以稍后点「刷新队列」看结果（当前没有取消接口）。',
          'warn',
        )
      }
    }, 5000)
    return () => window.clearInterval(timer)
  }, [polling, pushToast])

  const runQcNow = useCallback(async () => {
    if (!slug || submitting || polling) return
    setSubmitting('qc')
    setRunError('')
    try {
      const data = await api.runQc(slug)
      const report = data?.report ?? null
      await onJobDone?.('qc')
      const passed = Number(report?.passed) || 0
      const total = Number(report?.total) || 0
      const warnings = Array.isArray(report?.warnings) ? report.warnings.length : 0
      const errors = Array.isArray(report?.errors) ? report.errors.length : 0
      pushToast?.(
        report?.ok
          ? `质检完成：通过 ${passed}/${total}${warnings > 0 ? `（${warnings} 项提醒）` : ''}。`
          : `质检不合格：${passed}/${total}，${errors} 项必须修。`,
        report?.ok ? 'ok' : 'bad',
      )
    } catch (cause) {
      const message = messageOf(cause)
      setRunError(`跑质检失败：${message}`)
      pushToast?.(`跑质检失败：${message}`, 'bad')
    } finally {
      setSubmitting('')
    }
  }, [onJobDone, polling, pushToast, slug, submitting])

  const activeJob = active?.job ?? null
  const activePercent = percentOf(activeJob)
  const activeFailed = Boolean(activeJob && FAILED_STATUS.has(activeJob.status))
  const busy = polling || Boolean(submitting)
  const recent = [...jobs]
    .sort((a, b) => (Number(b?.seq) || 0) - (Number(a?.seq) || 0))
    .slice(0, RECENT_LIMIT)
  const activeTone = !activeJob
    ? 'run'
    : activeJob.status === 'completed'
      ? 'ok'
      : activeFailed
        ? 'bad'
        : 'run'

  return (
    <section className="vwb-panel vwb-queue" aria-label="渲染队列">
      <div className="vwb-panel-head">
        <h3 className="vwb-panel-title">
          渲染队列
          <span className="vwb-panel-count">
            {jobsLoading && jobs.length === 0
              ? '读取中…'
              : summary?.total
                ? `共 ${summary.total} 条 · ${summary.counts?.running ?? 0} 个在跑`
                : '队列空'}
          </span>
        </h3>
        <button
          type="button"
          className="vwb-btn vwb-btn--sm"
          onClick={() => loadQueue({ silent: true })}
          disabled={jobsLoading}
          aria-label="刷新渲染队列"
          title="重新读 GET /queue"
        >
          <Icon name="refresh" size={13} className={jobsLoading ? 'vwb-spin' : ''} />
          刷新队列
        </button>
      </div>

      <div className="vwb-queue-actions">
        <button
          type="button"
          className="vwb-btn vwb-btn--primary"
          onClick={() => startJob('render')}
          disabled={busy}
          aria-label="渲染成片（入队跑 CLI render）"
          title="入队跑 CLI render：混音 + 字幕 + 编码 + 抽帧，通常 15–60 s"
        >
          <Icon name="film" size={13} />
          {submitting === 'render' ? '入队中…' : '渲染成片'}
        </button>
        <button
          type="button"
          className="vwb-btn"
          onClick={() => startJob('mix')}
          disabled={busy}
          aria-label="只混音（入队跑 CLI mix）"
          title="入队跑 CLI mix：tighten + 拼音频 + 响度归一，不重新编码画面"
        >
          <Icon name="spark" size={13} />
          {submitting === 'mix' ? '入队中…' : '只混音'}
        </button>
        <button
          type="button"
          className="vwb-btn"
          onClick={runQcNow}
          disabled={busy || !canQc}
          aria-label="跑质检（同步执行 21 项检查）"
          title={
            canQc
              ? '同步跑 CLI qc：规格 / 响度 / 时长 / 抽帧 / 时间线，几秒出报告'
              : '还没有成片：先点「渲染成片」，渲完再跑质检'
          }
        >
          <Icon name="shield" size={13} />
          {submitting === 'qc' ? '质检中…' : '跑质检'}
        </button>
        <span className="vwb-queue-note">渲染开始后不支持取消（W6）</span>
      </div>

      {runError ? (
        <p className="vwb-queue-error" role="alert">
          {runError}
        </p>
      ) : null}

      {activeJob ? (
        <div className="vwb-queue-live" data-tone={activeTone}>
          <div className="vwb-queue-live-head">
            <span className="vwb-chip vwb-mono">{activeJob.id}</span>
            <strong className="vwb-queue-live-label">{activeJob.label}</strong>
            <JobStatus status={activeJob.status} />
            {polling ? (
              <span className="vwb-queue-polling">
                <span className="vwb-dot vwb-dot--pulse" aria-hidden="true" />
                每 1.5 s 查一次队列
              </span>
            ) : null}
          </div>

          <ProgressTrack
            percent={activePercent}
            label={`${active?.kind === 'mix' ? '混音' : '渲染'}任务 · ${
              JOB_STATUS_LABEL[activeJob.status] ?? activeJob.status
            }`}
            detail={activeJob.progress?.line || '等待服务端回报进度…'}
            tone={activeTone === 'bad' ? 'bad' : activeTone === 'ok' ? 'ok' : 'brand'}
          />

          <div className="vwb-queue-live-meta">
            {activeJob.startedAtLabel ? <span>开始 {activeJob.startedAtLabel}</span> : null}
            {activeJob.finishedAtLabel ? <span>结束 {activeJob.finishedAtLabel}</span> : null}
            {activeJob.exitSummary?.stdoutTail ? (
              <span className="vwb-queue-tail vwb-mono">
                最后日志：{activeJob.exitSummary.stdoutTail}
              </span>
            ) : null}
          </div>

          {activeFailed ? (
            <p className="vwb-queue-error" role="alert">
              {active?.kind === 'mix' ? '混音' : '渲染'}失败：
              {activeJob.exitSummary?.stdoutTail ||
                activeJob.progress?.line ||
                `任务状态 ${activeJob.status}`}
            </p>
          ) : null}
          {timedOut ? (
            <p className="vwb-queue-warn" role="alert">
              等了 15 分钟还没完成，已停止自动刷新；任务还在队列里，点「刷新队列」看结果。
            </p>
          ) : null}
          {pollError ? (
            <p className="vwb-queue-warn" role="alert">
              {pollError}
            </p>
          ) : null}
        </div>
      ) : null}

      {jobsError ? (
        <p className="vwb-queue-error" role="alert">
          队列没读出来：{jobsError}
        </p>
      ) : null}

      <div className="vwb-queue-recent">
        <div className="vwb-queue-recent-head">
          <span>队列最近 {recent.length > 0 ? recent.length : ''} 条</span>
          <span className="vwb-muted">按 seq 倒序 · 最多 5 条</span>
        </div>
        {recent.length === 0 ? (
          <p className="vwb-muted vwb-queue-empty">
            {jobsLoading ? '正在读队列…' : '队列里还没有任务：点上面的「渲染成片」入队。'}
          </p>
        ) : (
          <ol className="vwb-queue-list">
            {recent.map((job) => {
              const isActive = job.id === activeJob?.id
              const percent = percentOf(job)
              return (
                <li
                  className="vwb-queue-item"
                  key={job.id}
                  data-active={isActive ? 'true' : 'false'}
                  data-status={job.status}
                >
                  <span className="vwb-queue-seq vwb-mono">#{job.seq ?? '—'}</span>
                  <div className="vwb-queue-item-main">
                    <span className="vwb-queue-item-label">
                      {job.label}
                      {isActive ? <span className="vwb-badge vwb-badge--brand">当前</span> : null}
                    </span>
                    <span className="vwb-queue-item-line">
                      {job.progress?.line || job.startedAtLabel || '—'}
                    </span>
                  </div>
                  <span className="vwb-queue-pct vwb-mono">
                    {percent === null ? '—' : `${percent}%`}
                  </span>
                  <JobStatus status={job.status} />
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </section>
  )
}
