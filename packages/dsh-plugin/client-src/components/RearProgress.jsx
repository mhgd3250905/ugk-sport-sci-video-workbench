/**
 * 出片页 · 后段进度（配音 → 时间线 → 编排 → 自查 → 渲染 → 混音 → QC → 归档）。
 *
 *  - 状态只读 `GET /projects/<slug>` 的 stages；机器进度读 `GET /queue`（有在跑的任务才轮询）。
 *  - 按钮直接调现有接口：voice（入队）/ timeline（build）/ compose / contact-sheet /
 *    render（入队）/ mix（入队）/ qc；归档没有 POST 接口，给「去版本页」手动入口。
 *  - 失败才露出红条（原因 + 去修）；成功只留 ✓，成片路径单独一行。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from './Icons.jsx'
import { ErrorPanel } from './EmptyState.jsx'
import { PageLoading } from './Skeleton.jsx'

/** 同成片页：TEMPLATE src 默认路径（compose / contact-sheet 需要它）。 */
const DEFAULT_TEMPLATE_SRC = 'E:\\AII-DeepSeek-Harness\\DS-Pose-Video-Worker\\workbench\\TEMPLATE\\src'

/**
 * 后段 8 步。`fixTab` = 出问题时去哪个旧页修（旧页都在「高级」里保留）。
 * `manual: true` 表示没有 POST 接口，只给旧页入口。
 */
const REAR_STEPS = [
  { id: 'voice', title: '配音', hint: '逐句 TTS', fixTab: 'voice' },
  { id: 'timeline', title: '时间线', hint: '按配音排段', fixTab: 'timeline' },
  { id: 'compose', title: '编排', hint: '画面合成', fixTab: 'final' },
  { id: 'contact-sheet', title: '自查', hint: '关键帧拼图', fixTab: 'final' },
  { id: 'render', title: '渲染', hint: '分段渲染', fixTab: 'final' },
  { id: 'mux', title: '混音', hint: '混音母版', fixTab: 'final' },
  { id: 'qc', title: 'QC', hint: '规格 / 响度', fixTab: 'final' },
  { id: 'archive', title: '归档', hint: '推分支留存', fixTab: 'versions', manual: true },
]

const ACTIVE_STATUS = new Set(['queued', 'running'])
const FAILED_STATUS = new Set(['failed', 'interrupted'])

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function percentOf(job) {
  if (!job) return null
  if (job.status === 'completed') return 100
  const value = Number(job?.progress?.percent)
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : null
}

/** 队列任务 → 后段步骤（只认 stage 对得上的那几步；队列里没有任务的步骤忽略）。 */
function jobStepId(job) {
  const stage = String(job?.stage ?? '')
  return REAR_STEPS.some((step) => step.id === stage) ? stage : ''
}

function failReasonOf(step, stage, job) {
  if (job && FAILED_STATUS.has(job.status)) {
    return (
      job.error ||
      job.exitSummary?.stderrTail ||
      job.exitSummary?.stdoutTail ||
      job.progress?.line ||
      '任务失败（队列没给原因）'
    )
  }
  if (stage?.state === 'failed') {
    return (
      stage.note ||
      job?.error ||
      job?.exitSummary?.stderrTail ||
      '阶段失败（接口没给原因）'
    )
  }
  return ''
}

export default function RearProgress({ slug, pushToast, onNavigate, onProjectUpdated, embedded = false }) {
  const [project, setProject] = useState(null)
  const [jobs, setJobs] = useState([])
  const [final, setFinal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [runError, setRunError] = useState(null)
  const prevStatus = useRef(new Map())

  const loadProject = useCallback(
    async (options = {}) => {
      if (!slug) return
      try {
        const data = await api.getProject(slug)
        setProject(data.project ?? null)
        onProjectUpdated?.(data.project)
        if (!options.silent) setLoading(false)
        setError('')
      } catch (cause) {
        if (!options.silent) {
          setError(messageOf(cause))
          setLoading(false)
        }
      }
    },
    [onProjectUpdated, slug],
  )

  const loadQueue = useCallback(async () => {
    try {
      const data = await api.getQueue()
      setJobs(Array.isArray(data.jobs) ? data.jobs : [])
    } catch {
      // 队列读不到不挡页面：阶段状态仍然可看。
    }
  }, [])

  const loadFinal = useCallback(async () => {
    if (!slug) return
    try {
      const data = await api.getFinal(slug)
      setFinal(data.final ?? null)
    } catch {
      setFinal(null)
    }
  }, [slug])

  useEffect(() => {
    if (!slug) return
    setLoading(true)
    setRunError(null)
    loadProject()
    loadQueue()
    loadFinal()
  }, [loadFinal, loadQueue, loadProject, slug])

  /** 只保留本期任务：JobView 没带 slug，label 里带了（queue 的口径就是这样）。 */
  const projectJobs = useMemo(
    () => jobs.filter((job) => String(job.label ?? '').includes(slug)),
    [jobs, slug],
  )

  const hasActive = projectJobs.some((job) => ACTIVE_STATUS.has(job.status))

  // 有在跑的任务才轮询队列；mock 的队列也靠这次 GET /queue 推进。
  useEffect(() => {
    if (!slug || !hasActive) return undefined
    let cancelled = false
    const timer = window.setInterval(async () => {
      try {
        const data = await api.getQueue()
        if (!cancelled) setJobs(Array.isArray(data.jobs) ? data.jobs : [])
      } catch {
        // 单次轮询失败下次再试，不弹错。
      }
    }, 2500)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [hasActive, slug])

  // 任务从「排队 / 执行」落到终态：重读项目阶段与成片路径。
  useEffect(() => {
    let settled = false
    for (const job of projectJobs) {
      const previous = prevStatus.current.get(job.id)
      if (previous && ACTIVE_STATUS.has(previous) && !ACTIVE_STATUS.has(job.status)) settled = true
      prevStatus.current.set(job.id, job.status)
    }
    if (settled) {
      loadProject({ silent: true })
      loadFinal()
    }
  }, [loadFinal, loadProject, projectJobs])

  const stages = Array.isArray(project?.stages) ? project.stages : []
  const stageById = useMemo(() => new Map(stages.map((stage) => [stage.id, stage])), [stages])

  const latestJobFor = useCallback(
    (stepId) => projectJobs.find((job) => jobStepId(job) === stepId) ?? null,
    [projectJobs],
  )

  /** 每步的显示状态：done / failed / running / todo。 */
  const steps = useMemo(
    () =>
      REAR_STEPS.map((step) => {
        const stage = stageById.get(step.id) ?? null
        const job = latestJobFor(step.id)
        const active = Boolean(job && ACTIVE_STATUS.has(job.status))
        const failed = Boolean(
          stage?.state === 'failed' ||
            (job && FAILED_STATUS.has(job.status)) ||
            (runError && runError.step.id === step.id),
        )
        let state = 'todo'
        if (stage?.state === 'done') state = 'done'
        if (failed) state = 'failed'
        else if (active) state = 'running'
        else if (busy === step.id) state = 'running'
        return {
          step,
          stage,
          job,
          active,
          state,
          percent: active ? percentOf(job) : null,
          line: active ? job?.progress?.line ?? '' : '',
          reason: failed
            ? runError?.step.id === step.id
              ? runError.message
              : failReasonOf(step, stage, job)
            : '',
        }
      }),
    [busy, latestJobFor, runError, stageById],
  )

  const failures = steps.filter((item) => item.state === 'failed')
  const doneCount = steps.filter((item) => item.state === 'done').length
  const anyActive = steps.some((item) => item.active) || busy !== ''

  const goTab = useCallback(
    (tab) => {
      onNavigate?.({ name: 'project', slug, tab })
    },
    [onNavigate, slug],
  )

  const runStep = useCallback(
    async (item) => {
      const { step } = item
      if (!slug || busy) return
      if (step.manual) {
        goTab(step.fixTab)
        return
      }
      setBusy(step.id)
      setRunError(null)
      try {
        if (step.id === 'voice') {
          const data = await api.startVoice(slug)
          if (!data?.queued) throw new Error(data?.reason || '没有可配音的句子。')
          pushToast?.(`配音已入队：${data.job?.label ?? step.title}`, 'ok')
        } else if (step.id === 'timeline') {
          const data = await api.buildTimeline(slug)
          pushToast?.(`时间线已重建：${data?.built ?? data?.timeline?.version ?? '新版本'}`, 'ok')
        } else if (step.id === 'compose') {
          const data = await api.runCompose(slug, { src: DEFAULT_TEMPLATE_SRC })
          pushToast?.(`编排完成：${data?.version ?? '新版本'}`, 'ok')
        } else if (step.id === 'contact-sheet') {
          const data = await api.runContactSheet(slug, { src: DEFAULT_TEMPLATE_SRC })
          pushToast?.(`关键帧自查完成：${data?.frames ?? data?.times?.length ?? 0} 帧`, 'ok')
        } else if (step.id === 'render') {
          const data = await api.startRender(slug)
          pushToast?.(`渲染已入队：${data?.job?.label ?? '渲染成片'}`, 'ok')
        } else if (step.id === 'mux') {
          const data = await api.startMix(slug)
          pushToast?.(`混音已入队：${data?.job?.label ?? '混音'}`, 'ok')
        } else if (step.id === 'qc') {
          const data = await api.runQc(slug)
          const report = data?.report ?? null
          const passed = Number(report?.passed)
          const total = Number(report?.total)
          pushToast?.(
            Number.isFinite(passed) && Number.isFinite(total)
              ? `质检完成：${passed}/${total} 通过${report?.ok ? '' : '（有 fail）'}`
              : '质检完成。',
            report && report.ok === false ? 'warn' : 'ok',
          )
        } else {
          throw new Error('这个步骤在界面上没有对应接口。')
        }
        await Promise.all([loadProject({ silent: true }), loadQueue(), loadFinal()])
      } catch (cause) {
        const message = messageOf(cause)
        setRunError({ step, message })
        pushToast?.(`${step.title}失败：${message}`, 'bad')
      } finally {
        setBusy('')
      }
    },
    [busy, goTab, loadFinal, loadProject, loadQueue, pushToast, slug],
  )

  if (loading) {
    return (
      <div className={embedded ? 'vwb-rear-embed' : 'vwb-page'}>
        <PageLoading label={`正在读取 ${slug} 的后段进度…`} />
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className={embedded ? 'vwb-rear-embed' : 'vwb-page'}>
        <ErrorPanel
          title="后段进度没加载出来"
          message={error || '没有拿到这一期的数据。'}
          onRetry={() => {
            setLoading(true)
            loadProject()
          }}
          retryLabel="重新加载"
        />
      </div>
    )
  }

  return (
    <div className={embedded ? 'vwb-rear-embed' : 'vwb-page'}>
      {embedded ? null : (
        <div className="vwb-page-head">
          <div>
            <h2 className="vwb-page-title">出片</h2>
            <p className="vwb-page-sub">
              后段一条线：配音 → 时间线 → 编排 → 自查 → 渲染 → 混音 → QC → 归档。哪步失败只在红条里说，
              成功只留 ✓；全部跑完，成片路径单独给你。
            </p>
          </div>
          <div className="vwb-page-actions">
            <button
              type="button"
              className="vwb-btn vwb-btn--sm"
              onClick={() => {
                loadProject({ silent: true })
                loadQueue()
                loadFinal()
              }}
              disabled={anyActive}
              aria-label="刷新后段进度"
            >
              <Icon name="refresh" size={13} className={anyActive ? 'vwb-spin' : ''} />
              {anyActive ? '有任务在跑…' : '刷新'}
            </button>
          </div>
        </div>
      )}

      <section className="vwb-rear" aria-label="出片后段进度">
        <div className="vwb-rear-head">
          <h3 className="vwb-rear-title">
            <Icon name="film" size={14} />
            后段进度
          </h3>
          <span className="vwb-rear-count">
            已完成 {doneCount}/{REAR_STEPS.length}
          </span>
          {embedded ? (
            <button
              type="button"
              className="vwb-btn vwb-btn--sm"
              onClick={() => {
                loadProject({ silent: true })
                loadQueue()
                loadFinal()
              }}
              disabled={anyActive}
              aria-label="刷新后段进度"
            >
              <Icon name="refresh" size={12} className={anyActive ? 'vwb-spin' : ''} />
              {anyActive ? '有任务在跑…' : '刷新'}
            </button>
          ) : null}
        </div>

        <ol className="vwb-rear-track">
          {steps.map((item, index) => {
            const { step, stage } = item
            const runningPercent = item.state === 'running' ? item.percent : null
            return (
              <li
                key={step.id}
                className="vwb-rear-step"
                data-state={item.state}
                aria-label={`${index + 1}. ${step.title}：${item.state}`}
              >
                <div className="vwb-rear-step-top">
                  <span className="vwb-rear-dot" aria-hidden="true">
                    {item.state === 'done' ? (
                      <Icon name="check" size={11} />
                    ) : item.state === 'failed' ? (
                      <Icon name="close" size={10} />
                    ) : (
                      String(index + 1)
                    )}
                  </span>
                  <div className="vwb-rear-step-name">
                    <strong>{step.title}</strong>
                    <span>{step.hint}</span>
                  </div>
                </div>

                {item.state === 'running' ? (
                  <div className="vwb-rear-run" role="status" aria-live="polite">
                    <div className="vwb-rear-run-bar">
                      <span
                        style={{ width: `${runningPercent ?? 8}%` }}
                        data-indeterminate={runningPercent == null ? 'true' : 'false'}
                      />
                    </div>
                    <span className="vwb-rear-run-line">
                      {item.line || (busy === step.id ? '执行中…' : '排队中…')}
                    </span>
                  </div>
                ) : null}

                <div className="vwb-rear-step-foot">
                  {item.state === 'done' ? (
                    <span className="vwb-rear-ok">✓ 完成</span>
                  ) : step.manual ? (
                    <button
                      type="button"
                      className="vwb-btn vwb-btn--sm"
                      onClick={() => goTab(step.fixTab)}
                    >
                      去版本页
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="vwb-btn vwb-btn--sm"
                      onClick={() => runStep(item)}
                      disabled={anyActive}
                      aria-label={`运行「${step.title}」`}
                    >
                      {item.state === 'failed' ? '重试' : '运行'}
                    </button>
                  )}
                  {stage?.version && item.state !== 'done' ? (
                    <span className="vwb-rear-version">{stage.version}</span>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>

        {failures.length > 0 ? (
          <div className="vwb-rear-fails" aria-label="失败原因">
            {failures.map((item) => (
              <div className="vwb-rear-fail" role="alert" key={item.step.id}>
                <span className="vwb-rear-fail-icon" aria-hidden="true">
                  <Icon name="alert" size={14} />
                </span>
                <div className="vwb-rear-fail-body">
                  <strong>{item.step.title}失败</strong>
                  <p title={item.reason}>{item.reason}</p>
                </div>
                <button
                  type="button"
                  className="vwb-btn vwb-btn--danger vwb-btn--sm"
                  onClick={() => goTab(item.step.fixTab)}
                >
                  去修
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {final?.exists ? (
          <div className="vwb-rear-final">
            <span className="vwb-rear-final-check" aria-hidden="true">
              <Icon name="check" size={13} />
            </span>
            <span>成片</span>
            <code>{final.file || final.name || 'out/（接口没给路径）'}</code>
          </div>
        ) : null}
      </section>
    </div>
  )
}
