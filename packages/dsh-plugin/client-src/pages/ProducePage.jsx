/**
 * ⑤ 出片页（P4-A）：4 个子页签（配音 / 时间线 / 画面 / 合成）。
 * 门控：④「预览通过」未点 → 只显示提示，不进入任务。
 */
/** @jsx h */
import { createElement as h, useCallback, useEffect, useMemo, useState } from 'react'
import * as api from '../api.js'
import { PRODUCE_TABS, canEnterProduce, canStartTask, hasActiveJob, tabStatus } from '../lib/produce.js'
import { buildTimelineView, buildFallbackTimeline, timelineRefs, segmentWidthPercent, cutLeftPercent } from '../lib/timeline.js'
import { planMixSteps, qcProblemCard, MIX_STEPS } from '../lib/mix.js'

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause ?? '未知错误')
}

function PlayButton({ url, label }) {
  const [playing, setPlaying] = useState(false)
  if (!url) return <span className="vwb-muted">（还没音频）</span>
  return (
    <button
      type="button"
      className="vwb-btn vwb-btn--xs"
      onClick={() => setPlaying((value) => !value)}
      aria-label={playing ? `暂停 ${label}` : `播放 ${label}`}
    >
      {playing ? '暂停' : '播放'}
    </button>
  )
}

export default function ProducePage({ slug, project, chat, selected, onSelectedChange, pushToast }) {
  const [tab, setTab] = useState('voice')
  const [voice, setVoice] = useState(null)
  const [preview, setPreview] = useState(null)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [timelineData, setTimelineData] = useState(null)
  const [producePlan, setProducePlan] = useState([])
  const [mixRun, setMixRun] = useState(null)
  const [qcCard, setQcCard] = useState(null)

  const load = useCallback(async () => {
    if (!slug) return
    setLoading(true)
    setError('')
    try {
      const [voiceData, previewChat, queue, timelineResult, planResult] = await Promise.all([
        api.getVoice(slug),
        api.getChat(slug, 'preview'),
        api.getQueue().catch(() => ({ jobs: [] })),
        api.getTimeline(slug).catch(() => null),
        api.getProducePlan(slug).catch(() => null),
      ])
      setVoice(voiceData ?? null)
      setPreview(previewChat ?? null)
      setJobs(Array.isArray(queue?.jobs) ? queue.jobs : [])
      setTimelineData(timelineResult ?? null)
      setProducePlan(Array.isArray(planResult?.plan) ? planResult.plan : [])
    } catch (cause) {
      setError(messageOf(cause))
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    load()
  }, [load])

  // 进⑤以自己刚拉的 preview 阶段数据为准（父级 chat 可能是切页前的旧值）；没拉到前一律按锁定处理
  const allowed = preview ? canEnterProduce(preview) : false
  const voiceLines = voice?.voice?.lines ?? []
  const renderRows = preview?.refs?.items ?? []
  const voiceJobs = jobs.filter((job) => String(job.stage ?? '') === 'voice')
  const renderStage = tabStatus(project, 'render')
  const timelineView = useMemo(() => {
    const raw = timelineData?.timeline ?? timelineData ?? null
    const built = raw ? buildTimelineView(raw) : { duration: 0, timelineVersion: '', tracks: [], cuts: [] }
    const emptyTrack = (kind) => (built.tracks.find((track) => track.kind === kind)?.segments?.length ?? 0) === 0
    const needFallback = built.tracks.length === 0 || emptyTrack('voice') || emptyTrack('subtitle')
    if (!needFallback) return built
    const fallback = buildFallbackTimeline(voiceLines, renderRows)
    return {
      duration: built.duration || fallback.duration,
      timelineVersion: built.timelineVersion || fallback.timelineVersion,
      tracks: fallback.tracks,
      cuts: fallback.cuts,
    }
  }, [timelineData, voiceLines, renderRows])
  const timelineRefList = useMemo(() => timelineRefs(timelineView), [timelineView])
  const mixPlan = useMemo(
    () => planMixSteps({ timeline: timelineData?.timeline ?? timelineData ?? {}, mix: {}, render: {}, pictureVersion: '' }),
    [timelineData],
  )

  const toggleSelect = useCallback(
    (id) => {
      const list = Array.isArray(selected) ? selected.slice() : []
      const index = list.indexOf(id)
      if (index >= 0) list.splice(index, 1)
      else list.push(id)
      onSelectedChange?.(list)
    },
    [onSelectedChange, selected],
  )

  const redubOne = useCallback(
    async (line) => {
      if (!canStartTask(jobs, 'voice')) {
        pushToast?.('已有一个配音任务在跑（一次只跑一个重任务），等它结束再点。', 'warn')
        return
      }
      setBusy(`voice:${line.key}`)
      try {
        const result = await api.startVoice(slug, { keys: [line.key], force: true })
        pushToast?.(`已排队重配 @${line.key}：${result?.job?.label ?? '配音任务'}`, 'ok')
        await load()
      } catch (cause) {
        pushToast?.(`单句重配失败：${messageOf(cause)}`, 'bad')
      } finally {
        setBusy('')
      }
    },
    [jobs, load, pushToast, slug],
  )

  const rerenderOne = useCallback(
    async (shot) => {
      if (busy === `render:${shot.id}`) return
      setBusy(`render:${shot.id}`)
      try {
        const result = await api.renderPreviewFrame(slug, shot.id)
        pushToast?.(
          result?.frameRel ? `已重抽 @${shot.id} 样帧：${result.message ?? result.frameRel}` : `@${shot.id} 已入渲染队列`,
          'ok',
        )
        await load()
      } catch (cause) {
        pushToast?.(`重抽样帧失败：${messageOf(cause)}`, 'bad')
      } finally {
        setBusy('')
      }
    },
    [busy, load, pushToast, slug],
  )

  const runMix = useCallback(async () => {
    if (mixRun?.running) return
    setQcCard(null)
    const mock = typeof window !== 'undefined' && window.__VWB_MOCK__
    const failDemo = typeof window !== 'undefined' && window.__VWB_MOCK_QC_FAIL__ === true
    const steps = producePlan.length > 0 ? producePlan : MIX_STEPS.map((step) => ({ ...step, action: 'run', reason: '' }))
    const failReport = {
      project: slug,
      error: 'ffprobe: loudnorm measured -9.2 LUFS (target -14 ±1)',
      checks: [
        { id: 'lufs', passed: false, measured: '-9.2 LUFS', threshold: '-14 ±1 LUFS', error: 'loudnorm: measured -9.2 LUFS, target -14' },
        { id: 'true-peak', passed: false, measured: '-0.2 dBTP', threshold: '≤ -1 dBTP', error: 'true peak -0.2 dBTP exceeds -1' },
        { id: 'duration', passed: true, measured: '79.7 s', threshold: '≈79.7 s' },
      ],
    }
    if (mock) {
      try {
        for (let index = 0; index < steps.length; index += 1) {
          const step = steps[index]
          setMixRun({ running: true, step: step.key, stepLabel: `${step.label}${step.action === 'skip' ? '（复用）' : ''}`, percent: Math.round(((index + 1) / steps.length) * 100) })
          await new Promise((resolve) => setTimeout(resolve, 900))
          if (step.key === 'qc') setQcCard(qcProblemCard(failDemo ? failReport : { project: slug, checks: [{ id: 'duration', passed: true, measured: '68.08 s', threshold: '≈68.08 s' }] }))
        }
      } finally {
        setMixRun((previous) => (previous ? { ...previous, running: false } : previous))
      }
      return
    }
    try {
      const startResult = await api.startProduce(slug, {})
      let job = startResult?.job ?? null
      setMixRun({ running: true, step: 'mix', stepLabel: job?.progress?.line || '已入队', percent: Number(job?.progress?.percent) || 5 })
      for (let attempt = 0; attempt < 180; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500))
        const queue = await api.getQueue().catch(() => null)
        const latest = (queue?.jobs ?? []).find((item) => item.id === job?.id) ?? null
        if (latest) {
          job = latest
          const line = String(latest.progress?.line || latest.label || '')
          const stepKey = /^mix|\bmix\b/.test(line) ? 'mix' : /^render|\brender\b/.test(line) ? 'render' : /^qc|\bQC\b/i.test(line) ? 'qc' : 'mix'
          setMixRun({ running: ['queued', 'running'].includes(latest.status), step: stepKey, stepLabel: line || '合成中', percent: Number.isFinite(Number(latest.progress?.percent)) ? Number(latest.progress.percent) : 10 })
        }
        if (latest && ['completed', 'failed', 'cancelled', 'interrupted'].includes(latest.status)) {
          if (latest.status !== 'completed') {
            // 失败报告挂在 CLI stdout 的最后一条 JSON（{step,status,error,report}）
            const tail = String(latest.exitSummary?.stdoutTail || '')
            const jsonLines = tail
              .split(/\r?\n/)
              .filter((line) => line.trim().startsWith('{'))
              .map((line) => {
                try { return JSON.parse(line) } catch { return null }
              })
              .filter(Boolean)
            const failure = jsonLines.reverse().find((item) => item.report || item.error) ?? null
            if (failure?.report) setQcCard(qcProblemCard(failure.report))
            throw new Error(latest.error || failure?.error || latest.exitSummary?.stderrTail || '合成任务失败')
          }
          break
        }
      }
    } catch (cause) {
      pushToast?.(`合成失败：${messageOf(cause)}`, 'bad')
    } finally {
      setMixRun((previous) => (previous ? { ...previous, running: false } : previous))
    }
  }, [mixRun, producePlan, pushToast, slug])

  const tabs = useMemo(
    () =>
      PRODUCE_TABS.map((item) => {
        let status = tabStatus(project, item.stage)
        if (item.key === 'mix' && mixRun?.running) {
          status = { state: 'running', label: `合成中 ${Math.round(Number(mixRun.percent) || 0)}%`, tone: 'running' }
        }
        return { ...item, status }
      }),
    [project, mixRun],
  )

  if (!preview && !error) {
    return (
      <div className="vwb-produce vwb-produce--locked">
        <p className="vwb-muted">正在核对「预览通过」关卡…</p>
      </div>
    )
  }

  if (!allowed) {
    return (
      <div className="vwb-produce vwb-produce--locked">
        <p>⑤ 出片要等 ④「预览通过」后才开。</p>
        <p className="vwb-muted">回到「分镜预览」把每一镜都通过，再由开哥点「预览通过」。</p>
      </div>
    )
  }

  return (
    <div className="vwb-produce">
      <nav className="vwb-produce-tabs" role="tablist" aria-label="出片子页">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            data-active={tab === item.key ? 'true' : 'false'}
            className="vwb-produce-tab"
            onClick={() => setTab(item.key)}
          >
            {item.label}
            <span className={`vwb-chip vwb-chip--${item.status.tone}`}>{item.status.label}</span>
          </button>
        ))}
      </nav>

      {error ? <p className="vwb-inline-error">{error}</p> : null}
      {Array.isArray(selected) && selected.length > 0 ? (
        <p className="vwb-muted">
          已引用（@）：{selected.map((id) => `@${id}`).join('、')}
        </p>
      ) : null}

      {tab === 'voice' ? (
        <div className="vwb-produce-list" role="list">
          {voiceLines.map((line) => (
            <article
              key={line.key}
              className="vwb-produce-row"
              role="listitem"
              data-kind="voice"
              data-vwb-ref={line.key}
              data-selected={selected?.includes(line.key) ? 'true' : 'false'}
            >
              <input
                type="checkbox"
                aria-label={`选中 @${line.key}`}
                checked={Boolean(selected?.includes(line.key))}
                onChange={() => toggleSelect(line.key)}
              />
              <code className="vwb-mono">@{line.key}</code>
              <span className="vwb-produce-text">
                {Number(line.silent) > 0 ? '（静音）' : line.text || '（空）'}
              </span>
              <span className="vwb-muted">
                {Number(line.silent) > 0
                  ? `（静音）${Number(line.silent).toFixed(1)} s`
                  : Number(line.durationSeconds) > 0
                    ? `${Number(line.durationSeconds).toFixed(2)} s`
                    : '待配'}
              </span>
              {Number(line.silent) > 0 ? null : <PlayButton url={line.url} label={line.key} />}
              {Number(line.silent) > 0 ? null : (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--xs"
                  disabled={busy === `voice:${line.key}` || !canStartTask(jobs, 'voice')}
                  onClick={() => redubOne(line)}
                >
                  {busy === `voice:${line.key}` ? '排队中…' : '单句重配'}
                </button>
              )}
            </article>
          ))}
          {voiceLines.length === 0 && !loading ? <p className="vwb-muted">还没有配音数据。</p> : null}
          {hasActiveJob(voiceJobs, 'voice') ? <p className="vwb-muted">配音任务在跑/排队中（一次一个重任务）。</p> : null}
        </div>
      ) : null}

      {tab === 'render' ? (
        <div className="vwb-produce-list" role="list">
          {renderRows.map((shot, index) => {
            // mock 演示：中文镜名用配音同一套 key 展示（真实项目镜 id 本身就是 key）
            const displayId = /^[a-z][a-z0-9-]*$/i.test(String(shot.id ?? '')) ? shot.id : voiceLines[index]?.key ?? shot.id
            return (
              <article
                key={displayId}
                className="vwb-produce-row vwb-produce-row--compact"
                role="listitem"
                data-kind="render"
                data-vwb-ref={displayId}
                data-selected={selected?.includes(displayId) ? 'true' : 'false'}
              >
                <input
                  type="checkbox"
                  aria-label={`选中 @${displayId}`}
                  checked={Boolean(selected?.includes(displayId))}
                  onChange={() => toggleSelect(displayId)}
                />
                <code className="vwb-mono vwb-produce-id">@{displayId}</code>
                {shot.frameRel ? (
                  <img className="vwb-produce-thumb vwb-produce-thumb--small" src={api.mediaUrl(slug, shot.frameRel)} alt={`${displayId} 样帧`} title={shot.frameRel} />
                ) : (
                  <span className="vwb-produce-thumb vwb-produce-thumb--small vwb-produce-thumb--empty">—</span>
                )}
                <span className="vwb-produce-stat" data-ok={shot.renderStatus === 'error' ? 'false' : 'true'}>
                  渲染：{shot.renderStatus === 'error' ? '出错' : renderStage.tone === 'done' || shot.renderStatus === 'rendered' ? '已渲' : '待渲'}
                </span>
                <span className="vwb-produce-stat">样帧：{shot.frameRel ? '已有' : '未生成'}</span>
                <span className="vwb-muted vwb-produce-at">样帧时间点：{Number.isFinite(Number(shot.sampleSeconds)) ? `${Number(shot.sampleSeconds).toFixed(2)} s` : shot.sampleAt || '—'}</span>
                <button
                  type="button"
                  className="vwb-btn vwb-btn--xs"
                  disabled={busy === `render:${shot.id}`}
                  onClick={() => rerenderOne(shot)}
                >
                  {busy === `render:${shot.id}` ? '重抽中…' : '重抽样帧'}
                </button>
                <button
                  type="button"
                  className="vwb-btn vwb-btn--xs"
                  disabled
                  title="待 core 支持按镜渲染（--shots）；已记 docs/gaps.md"
                >
                  单镜重渲
                </button>
              </article>
            )
          })}
          {renderRows.length === 0 && !loading ? <p className="vwb-muted">还没有分镜数据。</p> : null}
        </div>
      ) : null}

      {tab === 'timeline' ? (
        <div className="vwb-timeline">
          <p className="vwb-muted">时间线版本：{timelineView.timelineVersion || '接口未给'} · 总长 {timelineView.duration.toFixed(2)} s（只做选中与 @，不做拖动剪辑）</p>
          {timelineView.tracks.map((track) => (
            <div className="vwb-timeline-track" key={track.kind} data-track={track.kind}>
              <span className="vwb-timeline-label">{track.label}</span>
              <div className="vwb-timeline-lane">
                {track.segments.map((segment) => (
                  <button
                    type="button"
                    key={`${track.kind}:${segment.id}`}
                    className="vwb-timeline-seg"
                    data-kind="clip"
                    data-track={track.kind}
                    data-vwb-ref={segment.id}
                    data-selected={selected?.includes(segment.id) ? 'true' : 'false'}
                    style={{ width: `${segmentWidthPercent(segment, timelineView.duration)}%` }}
                    data-silent={segment.silent ? 'true' : 'false'}
                    title={`${track.label} · ${segment.id}${segment.silent ? '（静音）' : ''} · ${segment.duration.toFixed(2)} s`}
                    onClick={() => toggleSelect(segment.id)}
                  >
                    {segment.silent ? '静音' : segment.id}
                  </button>
                ))}
                {track.kind === 'shot'
                  ? timelineView.cuts.map((cut) => (
                      <button
                        type="button"
                        key={cut.id}
                        className="vwb-timeline-cut"
                        data-kind="cut"
                        data-vwb-ref={cut.id}
                        style={{ left: `${cutLeftPercent(cut.at, timelineView.duration)}%` }}
                        title={`切点 ${cut.id} · ${cut.at.toFixed(2)} s`}
                        aria-label={`切点 ${cut.id} @ ${cut.at.toFixed(2)} s`}
                        onClick={() => toggleSelect(cut.id)}
                      />
                    ))
                  : null}
              </div>
            </div>
          ))}
          {timelineView.tracks.length === 0 ? <p className="vwb-muted">还没有时间线数据（接口未返回）。</p> : null}
          {Array.isArray(selected) && selected.length > 0 ? (
            <p className="vwb-muted">已引用：{selected.map((id) => `@${id}`).join('、')}</p>
          ) : null}
        </div>
      ) : null}

      {tab === 'mix' ? (
        <div className="vwb-mix">
          <p className="vwb-muted">合成成片 = 混音 → 渲染 → QC；上游版本没变就复用，不重跑。QC 每次必跑。</p>
          <ol className="vwb-mix-steps">
            {(producePlan.length > 0 ? producePlan : MIX_STEPS.map((step) => ({ ...step, action: 'run', reason: '' }))).map((step, index, list) => {
              const activeIndex = mixRun ? list.findIndex((item) => item.key === mixRun.step) : -1
              return (
                <li key={step.key} data-active={mixRun && mixRun.step === step.key ? 'true' : 'false'} data-done={mixRun && index < activeIndex ? 'true' : 'false'}>
                  {step.label}
                  <span className="vwb-muted">
                    {' '}
                    {step.action === 'skip' ? `（复用：${step.reason || '版本未变'}）` : `（跑：${step.reason || '有变更'}）`}
                  </span>
                </li>
              )
            })}
          </ol>
          <button
            type="button"
            className="vwb-btn vwb-btn--primary"
            disabled={Boolean(mixRun?.running)}
            onClick={() => runMix()}
          >
            {mixRun?.running ? '合成中…' : '合成成片'}
          </button>
          {mixRun ? (
            <div className="vwb-mix-progress" role="progressbar" aria-valuenow={mixRun.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="vwb-mix-progress-bar" style={{ width: `${mixRun.percent}%` }} />
              <span className="vwb-mix-progress-text">{mixRun.percent}% · 当前步：{mixRun.stepLabel}</span>
            </div>
          ) : null}
          {qcCard && !qcCard.ok ? (
            <div className="vwb-qc-card" role="alert">
              <p className="vwb-qc-title">QC 失败（勾选可 @ 给 AI 修）：</p>
              {qcCard.items.map((item) => (
                <label key={item.id} className="vwb-qc-item" data-kind="qc" data-vwb-ref={item.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(selected?.includes(item.id))}
                    onChange={() => toggleSelect(item.id)}
                  />
                  <code className="vwb-mono">@{item.id}</code>
                  <span>项目：{item.project || slug}</span>
                  <span>实测：{item.measured || '—'}</span>
                  <span>阈值：{item.threshold || '—'}</span>
                  <code className="vwb-inline-error">{item.rawError || '（接口未给原始错误）'}</code>
                </label>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
