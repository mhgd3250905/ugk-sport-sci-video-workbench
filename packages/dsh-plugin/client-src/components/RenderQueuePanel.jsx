/**
 * 渲染队列面板（契约 §10.2，成片页内的一块，不单开页）
 *
 *  - 三个按钮：渲染成片（POST render）/ 只混音（POST mix）/ 跑质检（POST qc）。
 *  - render / mix 是入队任务：拿到 `{ queued, job }` 后轮询 `GET /queue`
 *    （1.5 s 一次、最多 15 分钟），展示 status / progress.percent / 最后一行日志；
 *    顺带列出队列里最近 5 条任务（按 seq 倒序）。
 *  - 完成 → 通知父级刷新成片数据 + toast；失败 → 红字 + 「看日志」展开 error / stderr / stdout；
 *    `canResume` 的任务给「重试」（POST /queue { action:'resume' }），成功后接管轮询。
 *  - 取消：queued / running 的任务右侧给「取消」按钮，二次确认后 POST /queue { action:'cancel' }。
 *    cancelled 显示黄色「已取消」，和 failed 分开（不进失败红字区）。
 *  - W8 防连点：提交按钮走 `busy` 全禁用 + 同步 ref 锁；重复点击给「已在队列」提示，
 *    不再重复入队（真实用户连点一次就进了两条渲染任务）。
 *  - W8 闸门：`renderBlocked` 时禁用「渲染成片」，并在原地给「先做关键帧自查」一键入口（不是死路）。
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api.js'
import ConfirmDialog from './ConfirmDialog.jsx'
import Icon from './Icons.jsx'
import JobLog from './JobLog.jsx'
import ProgressTrack from './ProgressTrack.jsx'

const POLL_INTERVAL_MS = 1500
const POLL_TIMEOUT_MS = 15 * 60 * 1000
const RECENT_LIMIT = 5

/** 真正的失败态（cancelled 单独处理：黄字「已取消」，不算失败）。 */
const FAILED_STATUS = new Set(['failed', 'interrupted'])
const CANCELLABLE_STATUS = new Set(['queued', 'running'])
const RESUMABLE_STATUS = new Set(['failed', 'interrupted', 'cancelled'])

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
  cancelled: 'warn',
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

export default function RenderQueuePanel({
  slug,
  pushToast,
  onJobDone,
  canQc = true,
  renderBlocked = false,
  renderBlockedHint = '',
  onFixRender,
  fixingRender = false,
}) {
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
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  /** 正在重试的任务 id（POST /queue {action:'resume'} 进行中）。 */
  const [retryingId, setRetryingId] = useState('')
  /** 项目里是否导入了 run 真画面（决定要不要显示「用真画面渲染」勾选）。 */
  const [runImported, setRunImported] = useState(false)
  /** 本次渲染是否要用导入的真画面。 */
  const [pictureMode, setPictureMode] = useState(false)
  const [cancelError, setCancelError] = useState('')

  const activeJobIdRef = useRef('')
  const activeKindRef = useRef('')
  const startedAtRef = useRef(0)
  /** 轮询链的急停阀：取消/完成/失败后置 true，已排上的下一次 tick 直接退出（避免重复 toast）。 */
  const pollStoppedRef = useRef(false)
  /**
   * 同步提交锁：`setSubmitting` 要等下一次渲染才生效，连点两下可能一起挤进来。
   * 这个 ref 在发请求前同步写、finally 里清，配合按钮 disabled 双保险。
   */
  const submitLockRef = useRef('')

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
        return applyQueue(data)
      } catch (cause) {
        if (silent) pushToast?.(`刷新队列失败：${messageOf(cause)}`, 'bad')
        else setJobsError(messageOf(cause))
        return null
      } finally {
        if (!silent) setJobsLoading(false)
      }
    },
    [applyQueue, pushToast, slug],
  )

  useEffect(() => {
    loadQueue()
  }, [loadQueue])

  // 「用导入的真画面渲染」：只有项目里真的导过 run 素材时才显示这个勾选。
  useEffect(() => {
    let alive = true
    if (!slug) return undefined
    api
      .getImportedRun(slug)
      .then((data) => {
        if (alive) setRunImported(Boolean(data?.run?.exists))
      })
      .catch(() => {
        if (alive) setRunImported(false)
      })
    return () => {
      alive = false
    }
  }, [slug])

  /** 把一条刚拿到的任务接管成「当前任务」并起轮询。 */
  const takeOver = useCallback((job, kind) => {
    activeJobIdRef.current = job.id
    activeKindRef.current = kind
    startedAtRef.current = Date.now()
    pollStoppedRef.current = false
    setActive({ job, kind })
    setPolling(true)
    setTimedOut(false)
    setPollError('')
    setPollToken((value) => value + 1)
  }, [])

  const startJob = useCallback(
    async (kind) => {
      if (!slug) return
      // 连点去重：提交中 / 已有任务在轮询 / 正在重试，都别再入队。
      if (submitLockRef.current) {
        pushToast?.('已在提交中：等这一下返回，不要重复点（重复点不会多入队）。', 'info')
        return
      }
      if (polling) {
        pushToast?.('已经在队列里了：等当前任务跑完再点，避免重复渲染。', 'info')
        return
      }
      if (retryingId) {
        pushToast?.('正在重试另一条任务：等它进队列再操作。', 'info')
        return
      }
      submitLockRef.current = kind
      setSubmitting(kind)
      setRunError('')
      try {
        const data =
          kind === 'mix'
            ? await api.startMix(slug)
            : await api.startRender(slug, pictureMode ? { picture: 'run' } : {})
        const job = data?.job ?? null
        if (!data || data.queued !== true || !job?.id) {
          setRunError('服务端没有返回任务号：稍后点「刷新队列」看看有没有排进去。')
          return
        }
        takeOver(job, kind)
        await loadQueue({ silent: true })
        pushToast?.(
          `已入队：${job.label ?? (kind === 'mix' ? '混音任务' : '渲染任务')}。每 1.5 秒查一次队列，完成会自动刷新成片。`,
          'ok',
        )
      } catch (cause) {
        setRunError(messageOf(cause))
        pushToast?.(`入队失败：${messageOf(cause)}`, 'bad')
      } finally {
        submitLockRef.current = ''
        setSubmitting('')
      }
    },
    [loadQueue, polling, pushToast, retryingId, slug, takeOver],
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
      if (cancelled || pollStoppedRef.current) return
      try {
        const data = await api.getQueue()
        if (cancelled || pollStoppedRef.current) return
        const list = applyQueue(data)
        const job = list.find((item) => item.id === jobId) ?? null
        if (!job) {
          pollStoppedRef.current = true
          setPolling(false)
          setPollError(
            '队列里已经看不到这个任务（可能被清理了）：点「刷新队列」看看最终结果。',
          )
          return
        }
        setActive({ job, kind: activeKindRef.current })
        if (job.status === 'completed') {
          pollStoppedRef.current = true
          setPolling(false)
          await onJobDone?.(activeKindRef.current)
          if (cancelled) return
          pushToast?.(`${kindLabel}完成：${job.label ?? jobId}。成片数据已刷新。`, 'ok')
          return
        }
        // 取消（W6）：黄字「已取消」，不是失败，也不刷新成片数据。
        if (job.status === 'cancelled') {
          pollStoppedRef.current = true
          setPolling(false)
          setRunError('')
          pushToast?.(`${kindLabel}已取消：${job.label ?? jobId}。已产出的文件保留。`, 'warn')
          return
        }
        if (FAILED_STATUS.has(job.status)) {
          pollStoppedRef.current = true
          setPolling(false)
          const detail =
            job.error ||
            job.exitSummary?.stderrTail ||
            job.exitSummary?.stdoutTail ||
            job.progress?.line ||
            `任务状态：${job.status}`
          setRunError(`${kindLabel}失败：${detail}`)
          pushToast?.(`${kindLabel}失败：${detail}`, 'bad')
          return
        }
      } catch (cause) {
        if (cancelled) return
        pollStoppedRef.current = true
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
        pollStoppedRef.current = true
        setPolling(false)
        setTimedOut(true)
        pushToast?.(
          '等了 15 分钟还没跑完：任务还在队列里，可以稍后点「刷新队列」看结果，也可以在列表里点「取消」。',
          'warn',
        )
      }
    }, 5000)
    return () => window.clearInterval(timer)
  }, [polling, pushToast])

  const runQcNow = useCallback(async () => {
    if (!slug) return
    if (submitLockRef.current) {
      pushToast?.('已有一个操作在提交中，稍等再跑质检。', 'info')
      return
    }
    submitLockRef.current = 'qc'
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
      submitLockRef.current = ''
      setSubmitting('')
    }
  }, [onJobDone, pushToast, slug])

  // ── 重试（W8）：失败 / 被中断 / 已取消的任务重新入队，成功后刷新队列并接管轮询 ──
  const retryJob = useCallback(
    async (job) => {
      if (!job?.id || retryingId || submitLockRef.current) return
      if (polling) {
        pushToast?.('已经在跑一条任务：等它结束再重试，避免两条渲染抢同一份中间产物。', 'info')
        return
      }
      setRetryingId(job.id)
      setRunError('')
      try {
        const data = await api.resumeQueueJob(job.id)
        const fresh = data?.job ?? null
        await loadQueue({ silent: true })
        if (fresh?.id) takeOver(fresh, fresh.stage === 'mux' ? 'mix' : 'render')
        pushToast?.(
          `已重新入队：${job.label ?? job.id}${fresh?.attempts ? `（第 ${fresh.attempts} 次尝试）` : ''}。`,
          'ok',
        )
      } catch (cause) {
        const message = messageOf(cause)
        setRunError(`重试失败：${message}`)
        pushToast?.(`重试失败：${message}`, 'bad')
      } finally {
        setRetryingId('')
      }
    },
    [loadQueue, polling, pushToast, retryingId, takeOver],
  )

  // ── 取消任务（W6）：二次确认后才发 POST /queue { action:'cancel' } ──────
  const openCancel = useCallback((job) => {
    setCancelTarget(job)
    setCancelError('')
  }, [])

  const closeCancel = useCallback(() => {
    if (cancelling) return
    setCancelTarget(null)
    setCancelError('')
  }, [cancelling])

  const confirmCancel = useCallback(async () => {
    const job = cancelTarget
    if (!job || cancelling) return
    setCancelling(true)
    setCancelError('')
    try {
      const data = await api.cancelQueueJob(job.id)
      const list = await loadQueue({ silent: true })
      const fresh = (Array.isArray(list) ? list : []).find((item) => item.id === job.id) ?? null
      // 本页发起的任务：把实时卡片同步到最新状态；取消成功就停轮询。
      if (activeJobIdRef.current === job.id && fresh) {
        setActive({ job: fresh, kind: activeKindRef.current })
        if (fresh.status === 'cancelled') {
          pollStoppedRef.current = true
          setPolling(false)
          setTimedOut(false)
          setRunError('')
        }
      }
      const after = fresh?.status ?? data?.status
      if (data?.changed === false) {
        pushToast?.(`这个任务已经结束（状态：${after ?? '未知'}），不用再取消。`, 'info')
      } else if (after === 'cancelled') {
        pushToast?.(`已取消：${job.label ?? job.id}。已产出的文件保留。`, 'warn')
      } else if (after === 'completed' || after === 'failed' || after === 'interrupted') {
        pushToast?.(
          `任务刚好已经结束（${JOB_STATUS_LABEL[after] ?? after}），取消没有生效。`,
          'info',
        )
      } else {
        pushToast?.(
          `取消信号已发出：${job.label ?? job.id}，会在当前 ffmpeg 收尾后标记为「已取消」。`,
          'warn',
        )
      }
      setCancelTarget(null)
    } catch (cause) {
      const message = messageOf(cause)
      setCancelError(message)
      pushToast?.(`取消失败：${message}`, 'bad')
    } finally {
      setCancelling(false)
    }
  }, [cancelTarget, cancelling, loadQueue, pushToast])

  const activeJob = active?.job ?? null
  const activePercent = percentOf(activeJob)
  const activeCancelled = activeJob?.status === 'cancelled'
  const activeFailed = Boolean(activeJob && FAILED_STATUS.has(activeJob.status))
  const busy = polling || Boolean(submitting) || cancelling || Boolean(retryingId)
  const renderDisabled = busy || renderBlocked
  const recent = [...jobs]
    .sort((a, b) => (Number(b?.seq) || 0) - (Number(a?.seq) || 0))
    .slice(0, RECENT_LIMIT)
  const activeTone = !activeJob
    ? 'run'
    : activeJob.status === 'completed'
      ? 'ok'
      : activeCancelled
        ? 'warn'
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
                ? `共 ${summary.total} 条 · ${(summary.counts?.running ?? 0) + (summary.counts?.queued ?? 0)} 个在跑`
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

      {renderBlocked ? (
        <div className="vwb-queue-gate" role="status">
          <span className="vwb-queue-gate-icon" aria-hidden="true">
            <Icon name="alert" size={13} />
          </span>
          <span className="vwb-queue-gate-text">
            渲染被前置挡住：{renderBlockedHint || '09 关键帧自查还没跑过'}。先做关键帧自查，再渲染。
          </span>
          <button
            type="button"
            className="vwb-btn vwb-btn--sm vwb-btn--primary"
            onClick={onFixRender}
            disabled={fixingRender || typeof onFixRender !== 'function'}
            aria-label="先做关键帧自查（用 TEMPLATE src 抽 6 帧）"
            title="用上面的 TEMPLATE src 抽 6 帧拼图，跑完这里会自动放开渲染"
          >
            {fixingRender ? <Icon name="refresh" size={12} className="vwb-spin" /> : null}
            {fixingRender ? '正在抽帧…' : '先做关键帧自查'}
          </button>
        </div>
      ) : null}

      <div className="vwb-queue-actions">
        {runImported ? (
          <label className="vwb-queue-picture" title="用已导入的 run 真画面当画面源（不叠我们的字幕），音轨仍用工作台自己的混音">
            <input
              type="checkbox"
              checked={pictureMode}
              onChange={(event) => setPictureMode(event.target.checked)}
              disabled={busy}
            />
            用导入的真画面渲染
          </label>
        ) : null}
        <button
          type="button"
          className="vwb-btn vwb-btn--primary"
          onClick={() => startJob('render')}
          disabled={renderDisabled}
          aria-label="渲染成片（入队跑 CLI render）"
          title={
            renderBlocked
              ? '前置阶段没走完：先做关键帧自查（09）再渲染'
              : polling
                ? '已有任务在队列里，跑完再点（重复点不会多入队）'
                : '入队跑 CLI render：混音 + 字幕 + 编码 + 抽帧，通常 15–60 s'
          }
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
        <span className="vwb-queue-note">
          {polling
            ? '已在队列：跑完自动刷新，重复点不会多入队'
            : '渲染可以取消：排队中立即取消，运行中会等当前 ffmpeg 收尾'}
        </span>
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
            detail={
              activeJob.progress?.line ||
              (FAILED_STATUS.has(activeJob.status)
                ? '任务失败：看下面的日志尾部'
                : '等待服务端回报进度…')
            }
            tone={activeTone === 'bad' ? 'bad' : activeTone === 'ok' ? 'ok' : 'brand'}
          />

          <div className="vwb-queue-live-meta">
            {activeJob.startedAtLabel ? <span>开始 {activeJob.startedAtLabel}</span> : null}
            {activeJob.finishedAtLabel ? <span>结束 {activeJob.finishedAtLabel}</span> : null}
            {polling ? <span>进度每 1.5 s 刷一次</span> : null}
          </div>

          {activeJob.status === 'failed' || activeJob.status === 'interrupted' ? (
            <JobLog
              job={activeJob}
              variant="live"
              retrying={retryingId === activeJob.id}
              onRetry={retryJob}
            />
          ) : null}
          {activeCancelled ? (
            <div className="vwb-joblog vwb-joblog--live" data-open="false">
              <div className="vwb-joblog-head">
                <span className="vwb-queue-warn" role="status">
                  已取消：{activeJob.progress?.line || '任务已取消，已产出的文件保留。'}
                </span>
                {activeJob.canResume ? (
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--sm vwb-joblog-retry"
                    onClick={() => retryJob(activeJob)}
                    disabled={Boolean(retryingId)}
                    aria-label="重试这个已取消的任务"
                  >
                    {retryingId === activeJob.id ? '重试中…' : '重试'}
                  </button>
                ) : null}
              </div>
            </div>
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
              const resumable = RESUMABLE_STATUS.has(job.status) && job.canResume !== false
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
                  <span className="vwb-queue-item-tail">
                    <JobStatus status={job.status} />
                    {CANCELLABLE_STATUS.has(job.status) ? (
                      <button
                        type="button"
                        className="vwb-btn vwb-btn--sm vwb-btn--danger vwb-queue-cancel"
                        onClick={() => openCancel(job)}
                        disabled={cancelling}
                        aria-label={`取消任务：${job.label}`}
                        title={
                          job.status === 'queued'
                            ? '排队中：立即取消，不会开始跑'
                            : '运行中：发取消信号，等当前 ffmpeg 收尾'
                        }
                      >
                        取消
                      </button>
                    ) : null}
                  </span>
                  {resumable ? (
                    <JobLog
                      job={job}
                      variant="row"
                      retrying={retryingId === job.id}
                      onRetry={retryJob}
                    />
                  ) : null}
                </li>
              )
            })}
          </ol>
        )}
      </div>

      {cancelTarget ? (
        <ConfirmDialog
          title="取消这个任务？"
          description={`${cancelTarget.label}（${cancelTarget.id}）`}
          confirmLabel="确认取消"
          cancelLabel="保留任务"
          tone="danger"
          busy={cancelling}
          error={cancelError}
          onClose={closeCancel}
          onConfirm={confirmCancel}
        >
          <p className="vwb-dialog-text">
            {cancelTarget.status === 'running'
              ? '运行中的任务会先发取消信号，等当前 ffmpeg 收尾后标记为「已取消」；已产出的文件保留。'
              : '排队中的任务会立即取消，不会开始跑；已产出的文件保留。'}
          </p>
        </ConfirmDialog>
      ) : null}
    </section>
  )
}
