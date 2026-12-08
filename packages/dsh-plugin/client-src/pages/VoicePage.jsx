/**
 * 一期 · 配音（契约 §7.1 + §13，路由 `#/p/<slug>/voice`）
 *
 *  - 顶部：音色 voice / rate / pitch、总时长、待配合数、版本与更新时间（只用接口给的 *Label）。
 *  - 每句一行：序号 / key / 朗读文本 / 时长（或「静音 Ns」）/ 状态（已配·待配·静音）/
 *    播放（`<audio src={line.url}>`）/ 右栏预览 /「只重配这句」。
 *  - 底部「开始配音」= POST /voice 入队（不在请求里跑 TTS）→ 轮询 GET /queue（1.5 s，最多 5 分钟）
 *    展示任务状态 + 百分比 + 最后一行日志；完成后自动刷新本页数据。
 *  - 服务端只认 `force`、不认 `keys`：所以「只重配这句」实际会整批重配，界面上直说，不装。
 *  - **W8 状态统一（P1-5）**：待配句数一律按 `voice.lines` 的逐句状态现算（`pending`），
 *    顶部指标 / 状态徽章 / 底部文案 / 主按钮全用同一个数：不会再出现「已配 2」却「还差 2 句」；
 *    pending === 0 时只留一个「全部已配」（禁用强制重配），不再摆「开始配音（N 句）」。
 *  - 取消 ≠ 失败：cancelled 显示黄色「已取消」，不写「配音失败」。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import Icon from '../components/Icons.jsx'
import ProgressTrack from '../components/ProgressTrack.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'

/** 轮询节奏：契约要求 1.5 s 一次、最多 5 分钟。 */
const POLL_INTERVAL_MS = 1500
const POLL_TIMEOUT_MS = 5 * 60 * 1000

/** 真正的失败态（cancelled 不算失败：黄字「已取消」）。 */
const FAILED_STATUS = new Set(['failed', 'interrupted'])

const STATUS_META = {
  ready: { label: '已配', tone: 'ok' },
  pending: { label: '待配', tone: 'warn' },
  silent: { label: '静音', tone: 'todo' },
}

const JOB_STATUS_LABEL = {
  queued: '排队中',
  running: '执行中',
  completed: '完成',
  failed: '失败',
  cancelled: '已取消',
  interrupted: '被中断',
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

/** 秒数统一保留两位（接口给的是毫秒精度小数）。 */
function formatSeconds(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number.toFixed(2)
}

/** 从 media url 里取回 rel（宿主给的是 /media?project=&rel=...）。 */
function relFromUrl(url) {
  const raw = String(url ?? '')
  if (raw === '') return null
  try {
    const query = raw.slice(raw.indexOf('?') + 1)
    return new URLSearchParams(query).get('rel')
  } catch {
    return null
  }
}

/** 每句音频的 rel：优先用 url 里的；没有 url 就按契约 §7.2 的 `NN-key.wav` 规律拼。 */
function lineRel(voice, line) {
  if (!line || line.silent) return null
  const fromUrl = relFromUrl(line.url)
  if (fromUrl) return fromUrl
  if (!voice?.version) return null
  return `stages/voice/${voice.version}/voice/zh/${pad2(line.index)}-${line.key}.wav`
}

function VoiceStatus({ status }) {
  const meta = STATUS_META[status] ?? STATUS_META.pending
  return (
    <span className="vwb-pill" data-tone={meta.tone} title={`配音状态：${meta.label}`}>
      <span className="vwb-pill-dot" aria-hidden="true" />
      {meta.label}
    </span>
  )
}

function VoicePageInner({ slug, pushToast, openMedia }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [voice, setVoice] = useState(null)
  const [plan, setPlan] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [brokenAudio, setBrokenAudio] = useState({})
  const [queueState, setQueueState] = useState({
    job: null,
    polling: false,
    startedAt: 0,
    timedOut: false,
    error: '',
  })
  const [pollToken, setPollToken] = useState(0)
  const jobIdRef = useRef('')

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setLoading(true)
      setError('')
      try {
        const data = await api.getVoice(slug)
        setVoice(data.voice ?? null)
        setPlan(data.plan ?? null)
      } catch (cause) {
        if (silent) pushToast?.(`刷新配音数据失败：${messageOf(cause)}`, 'bad')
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

  const startVoice = useCallback(
    async (options = {}) => {
      if (!slug || submitting || queueState.polling) return
      setSubmitting(true)
      try {
        const data = await api.startVoice(slug, options)
        if (!data || data.queued !== true) {
          pushToast?.(data?.reason || '这次没有需要配音的句子。', 'info')
          if (data?.plan) setPlan(data.plan)
          return
        }
        const job = data.job ?? null
        jobIdRef.current = job?.id ?? ''
        setQueueState({
          job,
          polling: Boolean(job?.id),
          startedAt: Date.now(),
          timedOut: false,
          error: '',
        })
        setPollToken((value) => value + 1)
        if (data.plan) setPlan(data.plan)
        pushToast?.(
          Array.isArray(options.keys) && options.keys.length > 0
            ? `已入队：服务端只认 force、不认单句 keys，这次会整批重配（${job?.label ?? '配音任务'}）。`
            : `已入队：${job?.label ?? '配音任务'}。跑完会自动刷新这一页。`,
          'ok',
        )
      } catch (cause) {
        pushToast?.(`开始配音失败：${messageOf(cause)}`, 'bad')
      } finally {
        setSubmitting(false)
      }
    },
    [pushToast, queueState.polling, slug, submitting],
  )

  // ── 轮询队列：每个 pollToken 起一条链，1.5 s 一次，读到终态就停 ─────────
  useEffect(() => {
    if (!pollToken) return undefined
    const jobId = jobIdRef.current
    if (!jobId) return undefined
    let cancelled = false
    let timer = null

    const tick = async () => {
      if (cancelled) return
      try {
        const data = await api.getQueue()
        if (cancelled) return
        const jobs = Array.isArray(data.jobs) ? data.jobs : []
        const job = jobs.find((item) => item.id === jobId) ?? null
        if (!job) {
          setQueueState((current) => ({
            ...current,
            polling: false,
            error: '队列里已经看不到这个任务（可能被清理了），手动刷新看看结果。',
          }))
          return
        }
        if (job.status === 'completed') {
          setQueueState((current) => ({ ...current, job, polling: false }))
          await load({ silent: true })
          if (cancelled) return
          const detail =
            String(job.progress?.line ?? '')
              .replace(/^完成[:：]\s*/, '')
              .trim() || job.label
          pushToast?.(`配音完成：${detail}。`, 'ok')
          return
        }
        // 取消：黄色「已取消」，不写成失败。
        if (job.status === 'cancelled') {
          setQueueState((current) => ({ ...current, job, polling: false }))
          pushToast?.(`配音已取消：${job.label ?? jobId}。已配好的句子保留。`, 'warn')
          return
        }
        if (FAILED_STATUS.has(job.status)) {
          setQueueState((current) => ({ ...current, job, polling: false }))
          const detail =
            job.error ||
            job.exitSummary?.stderrTail ||
            job.exitSummary?.stdoutTail ||
            job.progress?.line ||
            `任务状态：${job.status}`
          pushToast?.(`配音失败：${detail}`, 'bad')
          return
        }
        setQueueState((current) => ({ ...current, job }))
      } catch (cause) {
        if (cancelled) return
        setQueueState((current) => ({ ...current, polling: false, error: messageOf(cause) }))
        return
      }
      timer = window.setTimeout(tick, POLL_INTERVAL_MS)
    }

    timer = window.setTimeout(tick, 200)
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
    // pollToken 变化才重新起链；load / pushToast 是稳定引用
  }, [pollToken, load, pushToast])

  // 5 分钟还没跑完：停轮询（任务本身不会被取消），提示手动刷新。
  useEffect(() => {
    if (!queueState.polling) return undefined
    const startedAt = queueState.startedAt || Date.now()
    const timer = window.setInterval(() => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        setQueueState((current) => ({ ...current, polling: false, timedOut: true }))
        pushToast?.('等了 5 分钟还没跑完：任务还在队列里，可以稍后点「刷新」看结果。', 'warn')
      }
    }, 5000)
    return () => window.clearInterval(timer)
  }, [pushToast, queueState.polling, queueState.startedAt])

  const lines = Array.isArray(voice?.lines) ? voice.lines : []
  const spoken = useMemo(() => lines.filter((line) => !line.silent), [lines])
  const readyCount = useMemo(
    () => spoken.filter((line) => line.status === 'ready').length,
    [spoken],
  )
  /**
   * 待配句数的唯一真相源：逐句状态（`voice.lines`）。
   * 服务端 `voice.pending` / `plan.todo` 可能落后一轮（真实用户就撞上过「已配 2 / 还差 2」），
   * 所以这里只把它们当参考：优先用逐句算出来的数，不并列展示两个口径。
   */
  const pending = spoken.length === 0 ? 0 : spoken.length - readyCount
  const lineTodoKeys = useMemo(
    () => spoken.filter((line) => line.status !== 'ready').map((line) => line.key),
    [spoken],
  )
  // plan.todo 如果和逐句结果对不上（旧计划），仍以逐句为准；只有口径一致时才用 plan 的 key 顺序。
  const planTodoKeys = useMemo(
    () => (Array.isArray(plan?.todo) ? plan.todo.map((item) => item.key) : []),
    [plan],
  )
  const todoKeys = planTodoKeys.length === pending ? planTodoKeys : lineTodoKeys
  const job = queueState.job
  const jobCancelled = job?.status === 'cancelled'
  const jobPercent =
    job?.progress && Number.isFinite(Number(job.progress.percent))
      ? Number(job.progress.percent)
      : null

  const previewLine = (line) => {
    const rel = lineRel(voice, line)
    if (!rel || typeof openMedia !== 'function') return
    openMedia({
      project: slug,
      rel,
      kind: 'audio',
      title: `第 ${line.index} 句 · ${line.key}`,
    })
  }

  return (
    <div className="vwb-page vwb-voice-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">配音</h2>
          <p className="vwb-page-sub">
            {loading
              ? `正在读取 ${slug} 的配音计划…`
              : voice?.version
                ? `当前版本 ${voice.version} · 更新 ${voice.updatedAtLabel || '—'} · 口播 ${spoken.length} 句，已配 ${readyCount} 句${
                    pending > 0 ? `，还差 ${pending} 句` : '，全部已配'
                  }`
                : '还没有配音版本：先在「文案」页定稿，再来这里配音。'}
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={loading}
            aria-label="刷新配音数据"
          >
            <Icon name="refresh" size={13} className={loading ? 'vwb-spin' : ''} />
            刷新
          </button>
        </div>
      </div>

      {error ? (
        <ErrorPanel
          title="配音数据没加载出来"
          message={error}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      ) : loading ? (
        <InlineSkeleton lines={8} />
      ) : lines.length === 0 ? (
        <EmptyState
          icon="spark"
          title="还没有配音版本"
          text="配音是把定稿文案逐句合成成 wav。先去「文案」页保存一版文案，再回这里点「开始配音」。"
          actions={
            <button
              type="button"
              className="vwb-btn vwb-btn--primary"
              onClick={() => startVoice({ force: true })}
              disabled={submitting || queueState.polling}
              aria-label="开始配音（还没有配音版本，点它会先入队一次配音）"
            >
              开始配音
            </button>
          }
        />
      ) : (
        <>
          <section className="vwb-metrics" aria-label="配音概况">
            <div className="vwb-metric">
              <span className="vwb-metric-label">音色</span>
              <span className="vwb-metric-value vwb-metric-value--sm">
                <strong className="vwb-mono">{voice.voice || '—'}</strong>
              </span>
              <span className="vwb-metric-unit">
                语速 {voice.rate || '—'} · 音调 {voice.pitch || '—'}
              </span>
            </div>
            <div className="vwb-metric">
              <span className="vwb-metric-label">总时长</span>
              <span className="vwb-metric-value">
                <strong>{formatSeconds(voice.totalSeconds)}</strong>
                <span className="vwb-metric-unit">s</span>
              </span>
              <span className="vwb-metric-unit">静音句按它自己的秒数算</span>
            </div>
            <div className="vwb-metric">
              <span className="vwb-metric-label">待配</span>
              <span className="vwb-metric-value">
                <strong data-tone={pending > 0 ? 'warn' : 'ok'}>{pending}</strong>
                <span className="vwb-metric-unit">句</span>
              </span>
              <span className="vwb-metric-unit">
                已配 {readyCount} / 口播 {spoken.length} 句
              </span>
            </div>
            <div className="vwb-metric vwb-metric--status">
              <span className="vwb-metric-badge" data-over={pending > 0 ? 'true' : 'false'}>
                {pending > 0 ? `还差 ${pending} 句` : '全部已配'}
              </span>
              <span className="vwb-metric-analyzing">
                更新 {voice.updatedAtLabel || '—'}
              </span>
            </div>
          </section>

          {job ? (
            <section
              className="vwb-voice-progress"
              data-tone={
                job.status === 'completed'
                  ? 'ok'
                  : FAILED_STATUS.has(job.status)
                    ? 'bad'
                    : jobCancelled
                      ? 'warn'
                      : 'run'
              }
              aria-label="配音任务进度"
            >
              <ProgressTrack
                percent={jobPercent}
                label={`配音队列 · ${JOB_STATUS_LABEL[job.status] ?? job.status}`}
                detail={job.progress?.line || job.label}
                tone={
                  job.status === 'completed' ? 'ok' : jobCancelled ? 'warn' : 'brand'
                }
              />
              <div className="vwb-voice-progress-meta">
                <span className="vwb-chip vwb-mono">{job.id}</span>
                <span>{job.label}</span>
                {job.startedAtLabel ? <span>开始 {job.startedAtLabel}</span> : null}
                {job.finishedAtLabel ? <span>结束 {job.finishedAtLabel}</span> : null}
                {queueState.polling ? (
                  <span className="vwb-voice-polling">
                    <span className="vwb-dot vwb-dot--pulse" aria-hidden="true" />
                    每 1.5 s 查一次队列
                  </span>
                ) : null}
              </div>
              {queueState.timedOut ? (
                <p className="vwb-voice-progress-warn" role="alert">
                  等了 5 分钟还没完成，已停止自动刷新；任务还在队列里，稍后点「刷新」看结果。
                </p>
              ) : null}
              {FAILED_STATUS.has(job.status) ? (
                <p className="vwb-voice-progress-warn" role="alert">
                  配音失败：
                  {job.error ||
                    job.exitSummary?.stderrTail ||
                    job.exitSummary?.stdoutTail ||
                    job.progress?.line ||
                    '任务没有跑完'}
                </p>
              ) : null}
              {jobCancelled ? (
                <p className="vwb-voice-progress-warn" role="status">
                  已取消：{job.progress?.line || '任务被取消，已配好的句子保留。'}
                </p>
              ) : null}
              {queueState.error ? (
                <p className="vwb-voice-progress-warn" role="alert">
                  {queueState.error}
                </p>
              ) : null}
            </section>
          ) : null}

          <ul className="vwb-voice-list" aria-label="逐句配音">
            {lines.map((line) => {
              const meta = STATUS_META[line.status] ?? STATUS_META.pending
              const hasAudio = Boolean(line.url)
              const rel = lineRel(voice, line)
              return (
                <li
                  className="vwb-voice-row"
                  key={`${line.index}-${line.key}`}
                  data-tone={meta.tone}
                  data-audio={hasAudio ? 'true' : 'false'}
                >
                  <span className="vwb-voice-index" aria-hidden="true">
                    {pad2(line.index)}
                  </span>

                  <div className="vwb-voice-main">
                    <div className="vwb-voice-line">
                      <span className="vwb-chip vwb-mono">{line.key}</span>
                      <span className="vwb-voice-text">
                        {line.silent ? '（静音句：这段只留画面和动作声）' : line.text || '（空文本）'}
                      </span>
                    </div>
                    <div className="vwb-voice-meta">
                      <span className="vwb-voice-duration">
                        {line.silent
                          ? `静音 ${formatSeconds(line.silent)}s`
                          : line.durationSeconds != null
                            ? `${formatSeconds(line.durationSeconds)} s`
                            : '时长未知（待配）'}
                      </span>
                      <span className="vwb-voice-sep" aria-hidden="true">
                        ·
                      </span>
                      <span>{line.fileExists ? 'wav 已生成' : 'wav 没生成'}</span>
                      {line.needRender ? (
                        <span className="vwb-badge vwb-badge--warn">需重配</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="vwb-voice-side">
                    <VoiceStatus status={line.status} />
                    {hasAudio && !brokenAudio[`${line.index}-${line.key}`] ? (
                      <audio
                        className="vwb-voice-audio"
                        src={line.url}
                        controls
                        preload="none"
                        aria-label={`播放第 ${line.index} 句（${line.key}）`}
                        onError={() => {
                          setBrokenAudio((current) => ({
                            ...current,
                            [`${line.index}-${line.key}`]: true,
                          }))
                          pushToast?.(
                            `第 ${line.index} 句音频加载失败（演示数据没有真实 wav；正式环境才会有字节流）。`,
                            'warn',
                          )
                        }}
                      />
                    ) : (
                      <span className="vwb-voice-audio-missing">
                        {line.silent ? '静音句无音频' : hasAudio ? '音频加载失败' : '没有音频'}
                      </span>
                    )}
                    <div className="vwb-voice-buttons">
                      <button
                        type="button"
                        className="vwb-btn vwb-btn--sm"
                        onClick={() => previewLine(line)}
                        disabled={!rel || typeof openMedia !== 'function'}
                        aria-label={`在右栏预览第 ${line.index} 句音频`}
                        title={
                          rel
                            ? '在右栏「媒体预览」里打开这句音频'
                            : '还没有音频文件，先配音'
                        }
                      >
                        预览
                      </button>
                      <button
                        type="button"
                        className="vwb-btn vwb-btn--sm"
                        onClick={() => startVoice({ force: true, keys: [line.key] })}
                        disabled={submitting || queueState.polling}
                        aria-label={`只重配第 ${line.index} 句（${line.key}）`}
                        title="服务端只认 force、不认单句 keys：点了会整批重配（界面上会提示）"
                      >
                        只重配这句
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          {pending > 0 ? (
            <p className="vwb-note-box">
              还有 {pending} 句待配：{todoKeys.join('、')}。改过文案的句子会自动出现在这里。
            </p>
          ) : null}
        </>
      )}

      <div className="vwb-actionbar">
        <span className="vwb-actionbar-state" role="status" aria-live="polite">
          {queueState.polling
            ? '正在配音：进度从队列里取，完成会自动刷新。'
            : pending > 0
              ? `${pending} 句待配：点「开始配音」入队，跑完自动刷新。`
              : lines.length > 0
                ? `全部已配（口播 ${spoken.length} 句）；要重配就点某句的「只重配这句」，会整批重配。`
                : '还没有配音版本。'}
        </span>
        <div className="vwb-actionbar-right">
          {/* 主按钮只有一个：没有配音版本时用空态里的那个，这里不再重复摆一个「开始配音」。 */}
          {lines.length > 0 ? (
            <button
              type="button"
              className="vwb-btn vwb-btn--primary"
              onClick={() => startVoice({ force: pending === 0 })}
              disabled={loading || submitting || queueState.polling || pending === 0}
              aria-label={
                pending > 0 ? `开始配音（${pending} 句待配）` : '全部已配（要重配请点单句的「只重配这句」）'
              }
              title={
                pending > 0
                  ? '把待配的句子丢进队列，界面每 1.5 秒查一次进度'
                  : '没有待配的句子。要整批重配，点任意句子的「只重配这句」（服务端只认 force）'
              }
            >
              <Icon name={pending > 0 ? 'spark' : 'check'} size={13} />
              {queueState.polling
                ? '配音中…'
                : pending > 0
                  ? `开始配音（${pending} 句）`
                  : '全部已配'}
            </button>
          ) : null}
        </div>
      </div>

      <span className="vwb-visually-hidden" aria-live="polite">
        {job ? `任务状态 ${JOB_STATUS_LABEL[job.status] ?? job.status}` : ''}
      </span>
    </div>
  )
}

export default function VoicePage(props) {
  return (
    <ErrorBoundary label="配音">
      <VoicePageInner {...props} />
    </ErrorBoundary>
  )
}
