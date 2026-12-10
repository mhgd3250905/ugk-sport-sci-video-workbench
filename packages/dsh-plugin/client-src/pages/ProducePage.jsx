/**
 * ⑤ 出片页（P4-A → Hark 2026-12-09）：配音 → 时间线 → 样片（画面 + 合成两步）→ 终稿。
 * 样片 = 画面草稿配上配音动起来看节奏；终稿 = AI 按成片制作包重新制作（或内置导演快速出）。
 * 缺素材 / 缺样帧不阻塞：缺素材用占位框（只给黄字），缺样帧先自动补；只有配音/台词缺失才真正阻塞。
 * 门控：④「预览通过」未点 → 只显示提示，不进入任务。
 */
/** @jsx h */
import { createElement as h, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import { askConfirm } from '../components/AppConfirm.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import {
  PRODUCE_TABS,
  FLOW_RUNNING_LABEL,
  canEnterProduce,
  canStartTask,
  hasActiveJob,
  tabStatus,
  planOneClick,
  oneClickSummary,
  stepGate,
  materialStats,
  jobFinished,
  jobFailure,
  PRODUCE_DISPLAY_LABEL,
  FINAL_TAB,
  PRODUCE_HEAD_NOTE,
  missingMaterialNotice,
  framesToFill,
  shotRerenderGate,
} from '../lib/produce.js'
import QcTable from '../components/QcTable.jsx'
import { buildTimelineView, buildFallbackTimeline, timelineRefs, segmentWidthPercent, segmentLeftPercent, cutLeftPercent } from '../lib/timeline.js'
import { planMixSteps, qcProblemCard, MIX_STEPS } from '../lib/mix.js'
import { LineWave, useLineAudio } from '../components/LineAudio.jsx'

function voiceRunningNow(flowRun, job) {
  return flowRun?.key === 'voice' || Boolean(job)
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause ?? '未知错误')
}

const HEAVY_STAGES = ['voice', 'render', 'mux', 'produce']
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** 子页签 chip：一键出片进度 > 失败 > 出片现状 > 阶段记录兜底。 */
function flowChip({ key, flow, flowRun, stepErrors, project, stage, renderOverall = null, renderPhase = '' }) {
  // 画面步的百分比与顶部同口径：取渲染器帧进度（以前取 flowRun.percent，一直 0%，开哥 22:43）
  if (key === 'render' && renderPhase) return { label: renderPhase === 'encode' ? '编码整片中' : `${FLOW_RUNNING_LABEL.render} ${renderOverall ?? 0}%`, tone: 'run' }
  if (flowRun?.key === key) {
    return { label: `${FLOW_RUNNING_LABEL[key]} ${Math.round(Number(flowRun.percent) || 0)}%`, tone: 'run' }
  }
  if (stepErrors?.[key]) return { label: '出错', tone: 'error' }
  if (flow) {
    if (key === 'voice') {
      if (flow.voice?.complete && !flow.voice?.stale) return { label: '已完成', tone: 'ok' }
      if (Number(flow.voice?.total) > 0) return { label: `待配 ${Number(flow.voice.todo) || 0} 句`, tone: 'idle' }
    }
    if (key === 'timeline' && flow.timeline?.version) {
      return flow.timeline.stale ? { label: '过期', tone: 'warn' } : { label: '已完成', tone: 'ok' }
    }
    if (key === 'render' && flow.picture?.done) return { label: '已完成', tone: 'ok' }
    if (key === 'mix') {
      if (flow.mix?.qcOk === false) return { label: 'QC 没过', tone: 'error' }
      if (flow.mix?.finalExists && flow.mix?.qcOk === true) return { label: '已完成', tone: 'ok' }
    }
    return { label: '待跑', tone: 'idle' }
  }
  return tabStatus(project, stage)
}

/** 每页签空状态 / 头部：一句说明 + 自己的开始按钮（前置不满足置灰写原因）+ 失败原因与重试。 */
function StepStart({ stepKey, title, text, label, gate, running, disabled, error, onStart, extra }) {
  return (
    <div className="vwb-produce-start" data-step={stepKey} data-error={error ? 'true' : 'false'}>
      <div className="vwb-produce-start-copy">
        <strong>{title}</strong>
        <span className="vwb-muted">{text}</span>
        {extra ? <span className="vwb-produce-start-note">{extra}</span> : null}
        {!gate.ok ? <span className="vwb-produce-start-note">{gate.reason}</span> : null}
        {error ? <code className="vwb-inline-error">失败原因：{error}</code> : null}
      </div>
      <button
        type="button"
        className={`vwb-btn vwb-btn--sm${error ? '' : ' vwb-btn--primary'}`}
        disabled={!gate.ok || disabled}
        title={!gate.ok ? gate.reason : ''}
        onClick={onStart}
      >
        {running ? `${FLOW_RUNNING_LABEL[stepKey] ?? '进行中'}…` : error ? '重试这一步' : label}
      </button>
    </div>
  )
}

function fmtSec(value) {
  return Number.isFinite(value) ? value.toFixed(2) : '0.00'
}

/** 配音条目：配好的句子整条背景是音轨波形，播放走进度、点/拖跳转（开哥 22:30）。 */
function VoiceLineRow({ line, rowProps, children, stateLabel }) {
  const silent = Number(line.silent) > 0
  const audio = useLineAudio(silent ? null : line.url)
  const hasWave = !silent && line.url
  return (
    <article {...rowProps} data-wave={hasWave ? 'true' : 'false'} data-playing={audio.playing ? 'true' : 'false'}>
      {hasWave ? <LineWave line={audio} /> : null}
      {children}
      <span className="vwb-produce-voice-time">
        {audio.playing || audio.progress > 0 ? `${fmtSec(audio.progress * (audio.duration || Number(line.durationSeconds) || 0))} / ` : ''}
        {stateLabel}
      </span>
      {hasWave ? (
        <button
          type="button"
          className="vwb-btn vwb-btn--xs vwb-produce-play"
          disabled={!audio.ready}
          onClick={audio.toggle}
          aria-label={audio.playing ? `暂停 @${line.key}` : `播放 @${line.key}`}
          title={audio.error || ''}
        >
          {audio.error ? '取音频失败' : !audio.ready ? '载入…' : audio.playing ? '暂停' : '播放'}
        </button>
      ) : null}
    </article>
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
  const [flow, setFlow] = useState(null)
  const [materials, setMaterials] = useState(null)
  const [flowRun, setFlowRun] = useState(null)
  // 开跑前自检（合成 tab 常驻显示；点合成/渲染/单镜重渲前再查一次）
  const [preflight, setPreflight] = useState(null)
  const [stepErrors, setStepErrors] = useState({})
  const [runningAll, setRunningAll] = useState(false)
  const [confirmMissing, setConfirmMissing] = useState(null)
  const [finalCut, setFinalCut] = useState(null)
  // 样片播放：合成产物（core 的 final），出片页直接看，不必跳到成片确认页
  const [sample, setSample] = useState(null)
  useEffect(() => {
    let alive = true
    api.getFinalCut(slug).then((doc) => { if (alive) setFinalCut(doc) }).catch(() => {})
    return () => { alive = false }
  }, [slug])
  // 用户在「还缺素材，继续出片吗？」点了继续 → 画面/合成请求带 allowPlaceholders（缺素材的镜用占位框）
  const allowPlaceholdersRef = useRef(false)
  const shotOnlyRef = useRef('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const runningRef = useRef(false)
  // 一键出样片进行中：自检里「会很久」的提示不再弹确认（用户已选一键跑完）
  const runningAllRef = useRef(false)

  const load = useCallback(async () => {
    if (!slug) return
    setLoading(true)
    setError('')
    try {
      const [voiceData, previewChat, queue, timelineResult, planResult, flowResult, materialsResult] = await Promise.all([
        api.getVoice(slug),
        api.getChat(slug, 'preview'),
        api.getQueue().catch(() => ({ jobs: [] })),
        api.getTimeline(slug).catch(() => null),
        api.getProducePlan(slug).catch(() => null),
        api.getProduceFlow(slug).catch(() => null),
        api.getMaterials(slug).catch(() => null),
      ])
      api.getPreflight(slug, 'mix').then((doc) => setPreflight(doc ?? null)).catch(() => setPreflight(null))
      api.getFinal(slug).then((doc) => setSample(doc?.final && doc.final.exists === true ? doc.final : null)).catch(() => setSample(null))
      setFlow(flowResult ?? null)
      setMaterials(materialsResult?.list ?? null)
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
  // 还没配过音时 voice.lines 为空：用配音计划的句子列出来（标「待配」），别显示一片空白
  const voiceLines = (voice?.voice?.lines?.length ? voice.voice.lines : voice?.plan?.lines ?? []).filter(
    (line) => line.status !== 'empty',
  )
  const renderRows = preview?.refs?.items ?? []
  const renderRowsRef = useRef(renderRows)
  renderRowsRef.current = renderRows
  const voiceJobs = jobs.filter((job) => String(job.stage ?? '') === 'voice')
  // 逐句配音进度（开哥 21:53：哪一条在配，就让那一条的背景走 loading）：从任务进度行「[i/n] key」读出正在配的句子
  const activeVoiceJob = voiceJobs.find((job) => ['queued', 'running'].includes(String(job.status ?? '')))
  const voiceProgressLine = flowRun?.key === 'voice' ? String(flowRun.line ?? '') : String(activeVoiceJob?.progress?.line ?? '')
  // 「[i/n] ▶ key」= 正在配这句；「[i/n] key」= 这句刚配完（下一句马上开始）
  const voiceMatch = /\[(\d+)\/(\d+)\]\s*(▶\s*)?([A-Za-z0-9_-]+)/.exec(voiceProgressLine)
  const voiceActiveKey = (flowRun?.key === 'voice' || activeVoiceJob) && voiceMatch && voiceMatch[3] ? voiceMatch[4] : ''
  const voiceJustDone = voiceMatch && !voiceMatch[3] ? voiceMatch[4] : ''
  const voiceStep = voiceMatch ? `${voiceMatch[1]}/${voiceMatch[2]}` : ''
  const voiceDoneRef = useRef(new Set())
  const voicePrevRef = useRef('')
  const voiceRunning = flowRun?.key === 'voice' || Boolean(activeVoiceJob)
  if (voicePrevRef.current && voicePrevRef.current !== voiceActiveKey) voiceDoneRef.current.add(voicePrevRef.current)
  if (voiceRunningNow(flowRun, activeVoiceJob) && voiceJustDone) voiceDoneRef.current.add(voiceJustDone)
  voicePrevRef.current = voiceActiveKey
  if (!voiceRunning && voiceDoneRef.current.size > 0 && !voiceActiveKey) {
    voiceDoneRef.current = new Set()
    voicePrevRef.current = ''
  }
  const voiceStateOf = (key) => (key === voiceActiveKey ? 'active' : voiceRunning && voiceDoneRef.current.has(key) ? 'done' : '')
  const renderStage = tabStatus(project, 'render')
  const timelineView = useMemo(() => {
    // 卡结构（timeline.py 的 tl-zh.json 原样）优先：口播/字幕都在里面；没有才用 core 同步版
    const raw = timelineData?.card ?? timelineData?.timeline ?? timelineData ?? null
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
  // 逐镜渲染进度（开哥 22:04：进度放到对应镜头条目上）：引擎每秒打一行「i / n 9.0s t=12.30 @cause」
  const activeRenderJob = jobs.find((job) => ['queued', 'running'].includes(String(job.status ?? '')) && ['render', 'picture', 'produce', 'mux'].includes(String(job.stage ?? '')) && (!job.projectSlug || job.projectSlug === slug))
  const renderProgressLine = flowRun?.key === 'render' ? String(flowRun.line ?? '') : String(activeRenderJob?.progress?.line ?? '')
  const renderFrameMatch = /(\d+)\s*\/\s*(\d+)\s+[\d.]+s(?:\s+t=([\d.]+))?(?:\s+@([A-Za-z0-9_-]+))?/.exec(renderProgressLine)
  const renderRunning = flowRun?.key === 'render' || Boolean(activeRenderJob)
  const shotSegs = (timelineView.tracks.find((track) => track.kind === 'shot')?.segments ?? []).filter((seg) => seg.key)
  const renderNow = renderRunning && renderFrameMatch
    ? (renderFrameMatch[3] !== undefined ? Number(renderFrameMatch[3]) : (Number(renderFrameMatch[1]) / Math.max(1, Number(renderFrameMatch[2]))) * (timelineView.duration || 0))
    : null
  const renderOverall = renderRunning && renderFrameMatch ? Math.round((Number(renderFrameMatch[1]) / Math.max(1, Number(renderFrameMatch[2]))) * 100) : null
  const singleShotKey = /^单镜重渲 @([A-Za-z0-9_-]+)/.exec(String(activeRenderJob?.label ?? ''))?.[1] ?? ''
  // 帧渲完后任务还要编码整片（+6 帧抽图、写记录），这段不是「渲染中」：单独标「编码整片中」
  const renderEncoding = renderRunning && /^(done\s+\d+|编码\s|\s*编码)/m.test(renderProgressLine.trim())
  const renderPhase = !renderRunning ? '' : renderEncoding ? 'encode' : 'frames'
  // 切走再回来（开哥 23:23）：页面重挂后 waitJob 的轮询没了，进度停在旧值。
  // 只要本项目还有渲染/合成任务在跑、且不是本页正在等的那个，就自己轮询队列；任务结束后重新拉一次数据。
  const watchJobId = !flowRun && !mixRun?.running ? String(activeRenderJob?.id ?? '') : ''
  useEffect(() => {
    if (!watchJobId) return undefined
    let stopped = false
    const timer = setInterval(async () => {
      const queue = await api.getQueue().catch(() => null)
      if (stopped || !Array.isArray(queue?.jobs)) return
      setJobs(queue.jobs)
      const found = queue.jobs.find((item) => String(item.id) === watchJobId)
      if (!found || !['queued', 'running'].includes(String(found.status ?? ''))) {
        stopped = true
        clearInterval(timer)
        load()
      }
    }, 1500)
    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, [watchJobId, load])
  const renderStateOf = (key) => {
    if (singleShotKey && key !== singleShotKey) return { state: '' }
    if (renderEncoding) return { state: 'done' }
    if (renderNow === null) return { state: '' }
    const seg = shotSegs.find((item) => item.key === key)
    const activeByKey = renderFrameMatch?.[4]
    if (activeByKey ? key === activeByKey : seg && renderNow >= seg.start && renderNow < seg.start + seg.duration) {
      const pct = seg && seg.duration > 0 ? Math.min(100, Math.max(0, ((renderNow - seg.start) / seg.duration) * 100)) : null
      return { state: 'active', pct }
    }
    if (seg && renderNow >= seg.start + seg.duration) return { state: 'done' }
    return { state: 'queued' }
  }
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

  // ── ⑤ 一键出片 / 单步开始 ───────────────────────────────────────────
  const oneClickPlan = useMemo(() => planOneClick(flow), [flow])
  const oneClick = useMemo(() => oneClickSummary(oneClickPlan), [oneClickPlan])
  const matStats = useMemo(() => materialStats(materials), [materials])
  const heavyBusy = jobs.some(
    (job) => HEAVY_STAGES.includes(String(job?.stage ?? '')) && ['queued', 'running'].includes(String(job?.status ?? '')),
  )
  // 别的重任务在跑时按钮置灰：每 3 秒看一眼队列，它结束了按钮自己亮（不用刷新页面）
  useEffect(() => {
    if (!heavyBusy || runningAll) return undefined
    const timer = setInterval(async () => {
      const queue = await api.getQueue().catch(() => null)
      if (Array.isArray(queue?.jobs)) setJobs(queue.jobs)
    }, 3000)
    return () => clearInterval(timer)
  }, [heavyBusy, runningAll])
  const stepLabel = (key) => PRODUCE_TABS.find((item) => item.key === key)?.label ?? key

  /** 入队（或同步跑）一步；返回队列任务（同步步骤返回 null）。 */
  const startStep = useCallback(
    async (key) => {
      if (key === 'voice') {
        const result = await api.startVoice(slug, {})
        return result?.queued ? result.job ?? null : null
      }
      if (key === 'timeline') {
        setFlowRun({ key, percent: 30, line: '按配音重排时间线…' })
        await api.buildTimeline(slug)
        return null
      }
      // 缺素材不阻塞（开哥 2026-12-09）：一律带 allowPlaceholders，缺的镜用占位框
      const allow = { allowPlaceholders: true }
      // 开跑前自检（开哥 23:29）：必然失败的直接拦；会很久的（整片重渲、单镜退回整片）先问一声，别白等
      if (key === 'mix' || key === 'render') {
        const action = key === 'mix' ? 'mix' : shotOnlyRef.current ? 'shot' : 'render'
        const check = await api.getPreflight(slug, action).catch(() => null)
        if (check) {
          if (key === 'mix') setPreflight(check)
          if (check.ok === false) {
            shotOnlyRef.current = ''
            throw new Error(`开跑前自检没过：${(check.blockers ?? []).join('；')}`)
          }
          const slow = Array.isArray(check.slow) ? check.slow : []
          if (slow.length > 0 && !runningAllRef.current) {
            const go = await askConfirm({ title: '这一步会跑很久，现在开始吗？', message: slow.join('\n'), confirmLabel: '开始' })
            if (!go) {
              shotOnlyRef.current = ''
              return { cancelled: true }
            }
          }
        }
      }
      if (key === 'render' && shotOnlyRef.current) {
        // 真单镜重渲（开哥 22:22）：只重渲这一镜的帧，其余复用；帧对不上时间线时后台自动退回整片
        const shotKey = shotOnlyRef.current
        shotOnlyRef.current = ''
        return (await api.startPictureRender(slug, { ...allow, shotKey }))?.job ?? null
      }
      if (key === 'render') {
        // 缺样帧不阻塞：先把没样帧的镜自动补上（逐镜，失败不拦）
        const missing = framesToFill(renderRowsRef.current)
        for (let i = 0; i < missing.length; i += 1) {
          setFlowRun({ key, percent: Math.round((i / Math.max(1, missing.length)) * 10), line: `先补样帧 @${missing[i]}（${i + 1}/${missing.length}）` })
          await api.renderPreviewFrame(slug, missing[i]).catch(() => null)
        }
        return (await api.startPictureRender(slug, allow))?.job ?? null
      }
      if (key === 'mix') return (await api.startProduce(slug, allow))?.job ?? null
      throw new Error(`未知步骤 ${key}`)
    },
    [slug],
  )

  /** 轮询队列直到这个任务结束（最多约 2 小时），进度写到页签 chip。 */
  const waitJob = useCallback(async (key, job) => {
    let latest = job
    for (let attempt = 0; attempt < 4800; attempt += 1) {
      if (jobFinished(latest)) return latest
      await sleep(1500)
      const queue = await api.getQueue().catch(() => null)
      if (Array.isArray(queue?.jobs)) setJobs(queue.jobs)
      const found = (queue?.jobs ?? []).find((item) => item.id === job.id)
      if (found) {
        latest = found
        const percent = Number(found.progress?.percent)
        setFlowRun({ key, percent: Number.isFinite(percent) ? percent : 0, line: String(found.progress?.line ?? found.label ?? '') })
      }
    }
    throw new Error('等了 2 小时任务还没结束，去渲染队列看看')
  }, [])

  /** 跑一步：成功 true；失败停下、toast、页签标红并记原因。 */
  const runStep = useCallback(
    async (key) => {
      setStepErrors((previous) => ({ ...previous, [key]: '' }))
      setFlowRun({ key, percent: 0, line: '已入队' })
      if (key === 'mix') setQcCard(null)
      try {
        const job = await startStep(key)
        if (job?.cancelled) {
          pushToast?.(`${stepLabel(key)}没开始（你取消了）`, 'info')
          return false
        }
        if (job?.id) {
          const latest = await waitJob(key, job)
          if (latest.status !== 'completed') {
            const failure = jobFailure(latest)
            if (key === 'mix' && failure.report) setQcCard(qcProblemCard(failure.report))
            throw new Error(failure.message)
          }
        }
        return true
      } catch (cause) {
        const message = messageOf(cause)
        setStepErrors((previous) => ({ ...previous, [key]: message }))
        setTab(key)
        pushToast?.(`${stepLabel(key)}失败：${message}`, 'bad')
        return false
      } finally {
        setFlowRun(null)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pushToast, startStep, waitJob],
  )

  /** 按计划串行跑；keys 不给 = 一键出片（重新读现状排计划），给了 = 只跑这几步。 */
  const runSteps = useCallback(
    async (keys = null) => {
      if (runningRef.current) return
      if (heavyBusy) {
        pushToast?.('已有一个重任务在跑（一次只跑一个），等它结束再点。', 'warn')
        return
      }
      runningRef.current = true
      runningAllRef.current = !keys
      setRunningAll(true)
      let allOk = true
      try {
        let order = keys
        if (!order) {
          const fresh = await api.getProduceFlow(slug)
          setFlow(fresh)
          const plan = planOneClick(fresh)
          const summary = oneClickSummary(plan)
          if (!summary.ok) {
            pushToast?.(`一键出片没开始：${summary.reason}`, 'warn')
            return
          }
          order = plan.filter((step) => step.action === 'run').map((step) => step.key)
          if (order.length === 0) {
            pushToast?.('四步都已完成，没有要重跑的。去⑥成片确认看片吧。', 'info')
            return
          }
        }
        for (const key of order) {
          setTab(key)
          const ok = await runStep(key)
          await load()
          if (!ok) {
            allOk = false
            break
          }
        }
        if (allOk && !keys) pushToast?.('出片完成：去⑥成片确认看片，通过要你来点。', 'ok')
      } catch (cause) {
        allOk = false
        pushToast?.(`一键出片失败：${messageOf(cause)}`, 'bad')
      } finally {
        runningRef.current = false
        runningAllRef.current = false
        setRunningAll(false)
      }
    },
    [heavyBusy, load, pushToast, runStep, slug],
  )

  /** 一键出片入口：缺素材不再弹确认（页内黄字提示），直接跑。 */
  const startOneClick = useCallback(() => {
    allowPlaceholdersRef.current = true
    runSteps(null)
  }, [runSteps])

  /** 单步开始（页签里的按钮 / 重试这一步）。 */
  const startSingle = useCallback(
    (key) => {
      if (key === 'mix') {
        runSteps(['mix'])
        return
      }
      runSteps([key])
    },
    [runSteps],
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
      if (startResult?.rerender) pushToast?.(`画面过期（${startResult.rerender}），先自动重渲画面再质检，整片要几分钟`, 'info')
      setMixRun({ running: true, step: startResult?.rerender ? 'render' : 'mix', stepLabel: job?.progress?.line || (startResult?.rerender ? '画面过期，先重渲' : '已入队'), percent: Number(job?.progress?.percent) || 5 })
      // 合成可能带整片重渲（十几分钟），轮询上限放到约 2 小时，别中途丢了进度
      for (let attempt = 0; attempt < 4800; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500))
        const queue = await api.getQueue().catch(() => null)
        const latest = (queue?.jobs ?? []).find((item) => item.id === job?.id) ?? null
        if (latest) {
          job = latest
          const line = String(latest.progress?.line || latest.label || '')
          const stepKey = /质检|^qc|\bQC\b/i.test(line) ? 'qc' : /^render|\brender\b|渲|帧|编码/.test(line) ? 'render' : /^mix|\bmix\b|混音/.test(line) ? 'mix' : (startResult?.rerender ? 'render' : 'mix')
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
        let status = flowChip({ key: item.key, flow, flowRun, stepErrors, project, stage: item.stage, renderOverall, renderPhase })
        if (item.key === 'mix' && mixRun?.running) {
          status = { state: 'running', label: `合成中 ${Math.round(Number(mixRun.percent) || 0)}%`, tone: 'run' }
        }
        return { ...item, label: PRODUCE_DISPLAY_LABEL[item.key] ?? item.label, status }
      }).concat([{ ...FINAL_TAB, status: finalCut?.final ? (finalCut.final.qc?.ok ? { label: 'QC 通过', tone: 'ok' } : { label: 'QC 没过', tone: 'error' }) : { label: '待导入', tone: 'idle' } }]),
    [project, mixRun, flow, flowRun, stepErrors, finalCut],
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
      <header className="vwb-produce-head">
        <div className="vwb-produce-head-copy">
          <strong>出片</strong>
          <span className="vwb-muted">
            {runningAll && flowRun
              ? flowRun.key === 'render' && renderEncoding ? '正在跑：画面帧已渲完，编码整片中…' : `正在跑：${stepLabel(flowRun.key)} ${flowRun.key === 'render' && renderOverall !== null ? renderOverall : Math.round(Number(flowRun.percent) || 0)}%${flowRun.key === 'voice' || (flowRun.key === 'render' && renderNow !== null) ? ' · 进度见下方各条' : flowRun.line ? ` · ${flowRun.line}` : ''}`
              : `配音 → 时间线 → 样片（画面+合成+QC）→ 终稿，跑完的会复用。${oneClick.reason}`}
          </span>
          <span className="vwb-produce-head-note" data-testid="produce-head-note">{PRODUCE_HEAD_NOTE}</span>
          {!runningAll && matStats.missing > 0 ? (
            <span className="vwb-produce-start-note" data-testid="missing-notice">{missingMaterialNotice(matStats)}</span>
          ) : null}
        </div>
        <button
          type="button"
          className="vwb-btn vwb-btn--primary"
          data-testid="produce-one-click"
          disabled={runningAll || !oneClick.ok || heavyBusy || Boolean(mixRun?.running)}
          title={!oneClick.ok ? oneClick.reason : heavyBusy ? '已有重任务在跑' : ''}
          onClick={startOneClick}
        >
          {runningAll ? '样片出片中…' : '一键出样片'}
        </button>
      </header>
      {confirmMissing ? (
        <ConfirmDialog
          title="还缺素材，继续出片吗？"
          description={`${confirmMissing.count} 镜还缺素材，会用占位框出片，继续吗？`}
          confirmLabel="继续出片"
          cancelLabel="先去补素材"
          tone="primary"
          onClose={() => setConfirmMissing(null)}
          onConfirm={() => {
            const keys = confirmMissing.keys
            setConfirmMissing(null)
            allowPlaceholdersRef.current = true
            runSteps(keys)
          }}
        />
      ) : null}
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

      {tab === 'voice' && (!flow?.voice?.complete || stepErrors.voice || flowRun?.key === 'voice') ? (
        <StepStart
          stepKey="voice"
          title={flow?.voice?.complete ? '配音已完成' : '还没配音'}
          text="整批合成口播（edge-tts），每句量出真实时长。"
          label={`开始配音（${Number(flow?.voice?.todo) || Number(flow?.voice?.total) || 0} 句）`}
          gate={stepGate(flow, 'voice')}
          running={flowRun?.key === 'voice'}
          disabled={runningAll || heavyBusy}
          error={stepErrors.voice}
          onStart={() => startSingle('voice')}
        />
      ) : null}
      {tab === 'timeline' && (!flow?.timeline?.version || flow?.timeline?.stale || stepErrors.timeline || flowRun?.key === 'timeline') ? (
        <StepStart
          stepKey="timeline"
          title={flow?.timeline?.stale ? '时间线过期了' : '还没有时间线'}
          text="按配音排每段起止、字幕和切点。"
          label="生成时间线"
          gate={stepGate(flow, 'timeline')}
          running={flowRun?.key === 'timeline'}
          disabled={runningAll}
          error={stepErrors.timeline}
          onStart={() => startSingle('timeline')}
        />
      ) : null}
      {tab === 'render' && flow?.picture?.contactSheet?.rel ? (
        <section className="vwb-produce-sheet" aria-label="关键帧自查拼图">
          <button type="button" className="vwb-produce-sheet-thumb" title="点开看大图" onClick={() => setSheetOpen(true)}>
            <img src={api.mediaUrl(slug, flow.picture.contactSheet.rel)} alt="关键帧 6 帧拼图" />
          </button>
          <div className="vwb-produce-sheet-text">
            <strong>关键帧自查 · {flow.picture.contactSheet.frames ?? 6} 帧拼图</strong>
            <span className="vwb-muted">画面步第一小步，整片渲染前先看有没有画错{flow.picture.contactSheet.createdAt ? ` · ${flow.picture.contactSheet.createdAt}` : ''}</span>
            {flow.picture.contactSheet.placeholders?.length ? (
              <span className="vwb-produce-sheet-warn">{flow.picture.contactSheet.placeholders.length} 镜为占位框（{flow.picture.contactSheet.placeholders.join('、')}）</span>
            ) : null}
          </div>
        </section>
      ) : null}
      {sheetOpen && flow?.picture?.contactSheet?.rel ? (
        <div className="vwb-produce-sheet-overlay" role="dialog" aria-label="关键帧拼图大图" onClick={() => setSheetOpen(false)}>
          <img src={api.mediaUrl(slug, flow.picture.contactSheet.rel)} alt="关键帧 6 帧拼图（大图）" />
        </div>
      ) : null}
      {tab === 'render' && (!flow?.picture?.done || stepErrors.render || flowRun?.key === 'render') ? (
        <StepStart
          stepKey="render"
          title={flowRun?.key === 'render' ? '正在渲画面' : '还没渲画面'}
          text="先混音，再出 6 帧关键帧拼图自查，然后逐帧渲 3D 画面、烧字幕（整片要几分钟以上）。"
          label="渲染画面"
          gate={stepGate(flow, 'render')}
          running={flowRun?.key === 'render'}
          disabled={runningAll || heavyBusy}
          error={stepErrors.render}
          extra={missingMaterialNotice(matStats)}
          onStart={() => {
            allowPlaceholdersRef.current = true
            startSingle('render')
          }}
        />
      ) : null}
      {tab === 'mix' && stepErrors.mix ? (
        <StepStart
          stepKey="mix"
          title="合成没过"
          text="混音 → 渲染 → QC，上游没变的复用。"
          label="合成成片"
          gate={stepGate(flow, 'mix')}
          running={flowRun?.key === 'mix'}
          disabled={runningAll || heavyBusy}
          error={stepErrors.mix}
          onStart={() => startSingle('mix')}
        />
      ) : null}

      {tab === 'voice' ? (
        <div className="vwb-produce-list" role="list">
          {voiceLines.map((line) => (
            <VoiceLineRow
              key={line.key}
              line={line}
              rowProps={{
                className: 'vwb-produce-row',
                role: 'listitem',
                'data-kind': 'voice',
                'data-voice-state': voiceStateOf(line.key),
                'aria-busy': voiceStateOf(line.key) === 'active' ? 'true' : undefined,
                'data-vwb-ref': line.key,
                'data-selected': selected?.includes(line.key) ? 'true' : 'false',
              }}
              stateLabel={
                voiceStateOf(line.key) === 'active'
                  ? `配音中 ${voiceStep}`
                  : voiceStateOf(line.key) === 'done'
                    ? '✓ 刚配好'
                    : Number(line.silent) > 0
                      ? `（静音）${Number(line.silent).toFixed(1)} s`
                      : Number(line.durationSeconds) > 0
                        ? `${Number(line.durationSeconds).toFixed(2)} s`
                        : '待配'
              }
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
              {Number(line.silent) > 0 ? null : (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--xs vwb-produce-redub"
                  disabled={busy === `voice:${line.key}` || !canStartTask(jobs, 'voice')}
                  onClick={() => redubOne(line)}
                >
                  {busy === `voice:${line.key}` ? '排队中…' : '单句重配'}
                </button>
              )}
            </VoiceLineRow>
          ))}
          {voiceLines.length === 0 && !loading ? <p className="vwb-muted">文案里还没有要配的句子：回②口播定稿补上。</p> : null}
          {hasActiveJob(voiceJobs, 'voice') ? <p className="vwb-muted">配音任务在跑/排队中（一次一个重任务）。</p> : null}
        </div>
      ) : null}

      {tab === 'render' ? <DirectorPanel slug={slug} pushToast={pushToast} /> : null}
      {tab === 'final' ? (
        <FinalCutPanel
          slug={slug}
          pushToast={pushToast}
          finalCut={finalCut}
          onChange={setFinalCut}
          busy={runningAll || heavyBusy}
          onQuick={() => {
            allowPlaceholdersRef.current = true
            runSteps(['render', 'mix'])
          }}
        />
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
                data-render-state={renderStateOf(displayId).state}
                style={renderStateOf(displayId).pct != null ? { '--vwb-row-pct': `${renderStateOf(displayId).pct.toFixed(0)}%` } : undefined}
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
                {renderStateOf(displayId).state ? (
                  <span className="vwb-produce-stat vwb-render-state">
                    {renderStateOf(displayId).state === 'active'
                      ? `渲染中${renderStateOf(displayId).pct != null ? ` ${renderStateOf(displayId).pct.toFixed(0)}%` : ''}`
                      : renderStateOf(displayId).state === 'done'
                        ? '✓ 本镜渲完'
                        : '排队中'}
                  </span>
                ) : (
                <span className="vwb-produce-stat" data-ok={shot.renderStatus === 'error' ? 'false' : 'true'}>
                  草稿镜头：{shot.renderStatus === 'error' ? '出错' : renderStage.tone === 'done' || shot.renderStatus === 'rendered' ? '已渲' : '待渲'}
                </span>
                )}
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
                  data-testid={`shot-rerender-${displayId}`}
                  disabled={!shotRerenderGate(shot, busy).ok || runningAll || heavyBusy}
                  title={shotRerenderGate(shot, busy).hint}
                  onClick={async () => {
                    if (!shot.frameRel) await rerenderOne(shot)
                    allowPlaceholdersRef.current = true
                    shotOnlyRef.current = String(displayId)
                    startSingle('render')
                  }}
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
                    style={{ left: `${segmentLeftPercent(segment, timelineView.duration)}%`, width: `${segmentWidthPercent(segment, timelineView.duration)}%` }}
                    data-silent={segment.silent ? 'true' : 'false'}
                    title={`${track.label} · ${segment.label ?? segment.id}${segment.silent ? '（静音）' : ''} · ${segment.start.toFixed(2)}–${(segment.start + segment.duration).toFixed(2)} s`}
                    onClick={() => toggleSelect(segment.id)}
                  >
                    {segment.silent ? '静音' : segment.label ?? segment.id}
                  </button>
                ))}
                {track.kind === 'shot'
                  ? timelineView.cuts.map((cut) => (
                      <button
                        type="button"
                        key={cut.id}
                        className="vwb-timeline-cut"
                        data-ab={cut.ab ? 'true' : 'false'}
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
          {sample?.url ? (
            <section className="vwb-panel vwb-sample" aria-label="样片播放" data-testid="sample-player">
              <h3 className="vwb-panel-title">样片{sample.createdAt ? <span className="vwb-muted"> · {sample.createdAt}</span> : null}</h3>
              <p className="vwb-muted">看节奏：每镜意思、动作素材、重音落点。画面细节不用抠，终稿会重做。</p>
              <video key={`${sample.name ?? ''}-${sample.createdAt ?? ''}`} className="vwb-finalcut-video" src={sample.url} controls preload="metadata" playsInline />
            </section>
          ) : (
            <p className="vwb-muted" data-testid="sample-empty">还没有样片：点「一键出样片」，画面和合成跑完后在这里播放。</p>
          )}
          {preflight && Array.isArray(preflight.items) && preflight.items.length > 0 ? (
            <section className={`vwb-panel vwb-preflight${preflight.ok ? '' : ' vwb-preflight--block'}`} aria-label="合成前自检" data-testid="preflight">
              <h3 className="vwb-panel-title">
                合成前自检
                <span className="vwb-muted"> · {preflight.ok ? (preflight.slow?.length ? '能合成，但要先重渲画面' : '可以合成') : '有问题，合成会失败'}</span>
              </h3>
              <ul className="vwb-preflight-list">
                {preflight.items.map((item) => (
                  <li key={item.id} data-state={item.state}>
                    <span className="vwb-preflight-mark" aria-hidden="true">{item.state === 'ok' ? '✓' : item.state === 'block' ? '✗' : '!'}</span>
                    <b>{item.label}</b>
                    <span className="vwb-preflight-detail">{item.detail}</span>
                    {item.state !== 'ok' && item.fix && ['voice', 'timeline', 'render'].includes(item.fix) && item.fix !== 'render' ? (
                      <button type="button" className="vwb-btn vwb-btn--xs" onClick={() => setTab(item.fix)}>
                        去{stepLabel(item.fix)}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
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
            disabled={Boolean(mixRun?.running) || runningAll || heavyBusy || !stepGate(flow, 'mix').ok || preflight?.ok === false}
            title={stepGate(flow, 'mix').ok ? '' : stepGate(flow, 'mix').reason}
            onClick={() => (flow ? startSingle('mix') : runMix())}
          >
            {mixRun?.running || flowRun?.key === 'mix' ? '合成中…' : '合成成片'}
          </button>
          {flow && !stepGate(flow, 'mix').ok ? <p className="vwb-produce-start-note">{stepGate(flow, 'mix').reason}</p> : null}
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


/** ⑤样片·画面：成片导演说明（每镜一句 + 开哥批注）+ 重新导演整片/一镜。 */
function DirectorPanel({ slug, pushToast }) {
  const [doc, setDoc] = useState(null)
  const [busy, setBusy] = useState('')
  const load = useCallback(() => api.getDirector(slug).then(setDoc).catch(() => setDoc({ director: null })), [slug])
  useEffect(() => { load() }, [load])
  const redo = async (key = '') => {
    setBusy(key || '*')
    try {
      const result = await api.redirectFilm(slug, key)
      setDoc(result)
      pushToast?.(result?.message ?? '已重新导演', 'ok')
    } catch (cause) {
      pushToast?.(`重新导演失败：${messageOf(cause)}`, 'bad')
    } finally {
      setBusy('')
    }
  }
  const shots = doc?.director?.shots ?? []
  return (
    <section className="vwb-panel vwb-director" aria-label="成片导演" data-testid="director-panel">
      <div className="vwb-panel-head">
        <h3 className="vwb-panel-title">成片导演 {doc?.director ? <span className="vwb-muted vwb-mono">{doc.director.version} · {doc.director.model || 'rules'}</span> : null}</h3>
        <button type="button" className="vwb-btn vwb-btn--xs" disabled={Boolean(busy)} onClick={() => redo('')}>{busy === '*' ? '导演中…' : '重新导演整片'}</button>
      </div>
      <p className="vwb-muted">画面草稿只是骨架；渲样片前会自动按草稿 + 模板视觉语言 + 配音时长导演每一镜（构图、镜头运动、字幕动效、强调、转场）。</p>
      {doc?.staleMessage ? <p className="vwb-director-stale">{doc.staleMessage}</p> : null}
      {shots.length === 0 ? <p className="vwb-muted">还没有导演稿：跑完配音 + 时间线后，渲样片时自动导演，或点「重新导演整片」。</p> : null}
      <ul className="vwb-director-list">
        {shots.map((shot) => (
          <li key={shot.key} className="vwb-director-row">
            <code className="vwb-mono">@{shot.key}</code>
            <span className="vwb-director-note">{shot.note}</span>
            {doc?.notes?.[shot.key] ? <span className="vwb-director-memo" title="开哥批注">✎ {doc.notes[shot.key]}</span> : null}
            {shot.notesHandling ? <span className="vwb-muted vwb-director-handling">批注处理：{shot.notesHandling}</span> : null}
            <button type="button" className="vwb-btn vwb-btn--xs" disabled={Boolean(busy)} onClick={() => redo(shot.key)}>{busy === shot.key ? '导演中…' : '重新导演这一镜'}</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * ⑤终稿（Hark 2026-12-10 开哥）：同一个交接包（完整设计稿 + 材料 + 任务书），两条路交给 AI：
 *  ① 派给 AI：工作台在 DSH 里开一个新会话，让负责的 AI 去做；
 *  ② 导出交接包：说明文件 + 材料（+zip），开哥发给外部 AI。
 * 两条路的成片都放进收件箱，工作台自动导入 + 质检。内置导演快速出是兜底（就是样片同款引擎）。成片确认关卡仍只由开哥点。
 */
const HANDOFF_STATUS = { waiting: '等成片', imported: '已收到成片', 'dispatch-failed': '派单失败' }
const AGENT_STATE = { running: '在做', idle: '空闲（可能做完或在等你）', unknown: '查不到' }

function CopyPath({ label, value, pushToast }) {
  if (!value) return null
  return (
    <div className="vwb-finalcut-path">
      <span className="vwb-muted">{label}</span>
      <code className="vwb-mono">{value}</code>
      <button
        type="button"
        className="vwb-btn vwb-btn--ghost vwb-btn--sm"
        onClick={() => {
          navigator.clipboard?.writeText(value).then(() => pushToast?.('已复制', 'ok'), () => pushToast?.('复制失败，手动选中复制', 'bad'))
        }}
      >
        复制
      </button>
    </div>
  )
}

function FinalCutPanel({ slug, pushToast, finalCut, onChange, busy, onQuick }) {
  const [path, setPath] = useState('')
  const [working, setWorking] = useState('')
  const final = finalCut?.final ?? null
  const handoff = finalCut?.handoff ?? null
  const preflight = finalCut?.preflight ?? { ok: true, problems: [] }
  const agentOk = Boolean(finalCut?.agent?.available)
  const waiting = handoff?.status === 'waiting'

  // 等成片时每 10 秒查一次收件箱（写完的 mp4 自动导入 + 质检），顺带刷新 AI 会话状态
  useEffect(() => {
    if (!waiting) return undefined
    let alive = true
    const tick = async () => {
      try {
        const result = await api.checkFinalInbox(slug)
        if (!alive) return
        onChange?.(result)
        if (result?.message) pushToast?.(result.message, result.importedNow?.every((r) => r.qcOk) ? 'ok' : 'bad')
      } catch { /* 下次再查 */ }
    }
    const timer = setInterval(tick, 10000)
    return () => { alive = false; clearInterval(timer) }
  }, [slug, waiting, onChange, pushToast])

  const handOff = async (target) => {
    setWorking(target)
    try {
      const result = await api.createFinalHandoff(slug, target)
      onChange?.(result)
      pushToast?.(result?.message ?? '交接包已生成', 'ok')
    } catch (cause) {
      pushToast?.(messageOf(cause), 'bad')
      try { onChange?.(await api.getFinalCut(slug)) } catch { /* ignore */ }
    } finally {
      setWorking('')
    }
  }
  const checkInbox = async () => {
    setWorking('inbox')
    try {
      const result = await api.checkFinalInbox(slug)
      onChange?.(result)
      pushToast?.(result?.message || (result?.inbox?.files?.length ? '收件箱里的文件还在写入，15 秒没变化后自动导入' : '收件箱还是空的'), result?.importedNow?.length ? 'ok' : 'ok')
    } catch (cause) {
      pushToast?.(`查收件箱失败：${messageOf(cause)}`, 'bad')
    } finally {
      setWorking('')
    }
  }
  const importCut = async () => {
    if (!path.trim()) return
    setWorking('import')
    try {
      const result = await api.importFinalCut(slug, path.trim())
      onChange?.(result)
      pushToast?.(result?.message ?? '终稿已导入', result?.final?.qc?.ok ? 'ok' : 'bad')
    } catch (cause) {
      pushToast?.(`导入失败：${messageOf(cause)}`, 'bad')
    } finally {
      setWorking('')
    }
  }
  const blocked = !preflight.ok
  return (
    <section className="vwb-panel vwb-finalcut" aria-label="终稿" data-testid="finalcut-panel">
      <p className="vwb-muted">终稿 = AI 拿完整设计稿和材料重新制作。定死的只有台词与配音时间轴（混音 + 字幕时间）；画面草稿、意图、批注、模板、样片都是参考。</p>

      {blocked ? (
        <div className="vwb-preflight vwb-preflight--block" data-testid="handoff-preflight">
          <strong>交给 AI 前要先处理：</strong>
          <ul>{preflight.problems.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      ) : null}

      <div className="vwb-finalcut-routes">
        <div className="vwb-finalcut-route">
          <div className="vwb-finalcut-route-head"><strong>派给 AI 做</strong><span className="vwb-muted">工作台内</span></div>
          <p className="vwb-muted">在 DSH 里开一个新会话，把设计稿、批注、混音、字幕、样片和参考素材交给负责的 AI。它做完把成片放进收件箱，这里自动导入并质检。</p>
          <button type="button" className="vwb-btn vwb-btn--primary" data-testid="dispatch-final-agent" disabled={blocked || !agentOk || Boolean(working) || waiting} title={!agentOk ? '这台 DSH 缺会话接口' : waiting ? '上一份交接还在等成片' : ''} onClick={() => handOff('agent')}>
            {working === 'agent' ? '派单中…' : '派给 AI 做终稿'}
          </button>
          {!agentOk ? <p className="vwb-muted vwb-small">这台 DSH 接不上会话接口，先用右边的交接包。</p> : null}
        </div>
        <div className="vwb-finalcut-route">
          <div className="vwb-finalcut-route-head"><strong>导出交接包</strong><span className="vwb-muted">给外部 AI</span></div>
          <p className="vwb-muted">生成一个文件夹（Windows 上另附 zip）：任务书 HANDOFF.md + 全部材料。发给外部 AI，做好的 mp4 放回收件箱即可。</p>
          <button type="button" className="vwb-btn" data-testid="export-handoff" disabled={blocked || Boolean(working)} onClick={() => handOff('external')}>
            {working === 'external' ? '导出中…' : '导出交接包'}
          </button>
        </div>
        <div className="vwb-finalcut-route vwb-finalcut-route--quiet">
          <div className="vwb-finalcut-route-head"><strong>内置导演快速出</strong><span className="vwb-muted">兜底</span></div>
          <p className="vwb-muted">程序按模板直接出，和样片同一套引擎，几分钟出一版先看。</p>
          <button type="button" className="vwb-btn vwb-btn--ghost" data-testid="quick-final" disabled={busy || Boolean(working)} title="走 director.json + 逐镜引擎出片（兜底）" onClick={onQuick}>用内置导演快速出</button>
        </div>
      </div>

      {handoff ? (
        <div className="vwb-finalcut-handoff" data-testid="handoff-status">
          <div className="vwb-finalcut-route-head">
            <strong>交接包 {handoff.id}</strong>
            <span className="vwb-muted">{handoff.target === 'agent' ? '派给工作台内 AI' : '外部 AI'} · {HANDOFF_STATUS[handoff.status] ?? handoff.status}</span>
          </div>
          {handoff.agent?.sessionId ? (
            <p className="vwb-muted">AI 会话：{AGENT_STATE[handoff.agent.state] ?? handoff.agent.state ?? '—'}（DSH 左侧{handoff.agent.group ? `「${handoff.agent.group}」分组` : '会话列表'}里的「{handoff.agent.title ?? `终稿 ${handoff.id}`}」）{handoff.agent.lastText ? <><br />最近回复：{handoff.agent.lastText}</> : null}</p>
          ) : null}
          {handoff.agent?.error ? <p className="vwb-error-text">派单失败：{handoff.agent.error}</p> : null}
          <CopyPath label="任务书" value={handoff.handoffAbs} pushToast={pushToast} />
          {handoff.target === 'external' ? <CopyPath label={handoff.zipAbs ? 'zip' : '文件夹'} value={handoff.zipAbs ?? handoff.dirAbs} pushToast={pushToast} /> : null}
          <CopyPath label="收件箱" value={handoff.inbox} pushToast={pushToast} />
          <p className="vwb-muted vwb-small">成片文件名 <code className="vwb-mono">{handoff.expectedFile}</code>；放进收件箱 15 秒没再变化就自动导入。{handoff.assetsCopied === false ? '参考素材体积大没拷进包，任务书里列了本机路径。' : ''}</p>
          {finalCut?.inbox?.files?.length ? <p className="vwb-muted vwb-small">收件箱里：{finalCut.inbox.files.map((f) => `${f.name}${f.ready ? '' : '（写入中）'}`).join('、')}</p> : null}
          <div className="vwb-finalcut-actions">
            <button type="button" className="vwb-btn vwb-btn--ghost vwb-btn--sm" data-testid="check-inbox" disabled={Boolean(working)} onClick={checkInbox}>{working === 'inbox' ? '查收件箱…' : '现在查收件箱'}</button>
          </div>
        </div>
      ) : null}

      <details className="vwb-finalcut-manual">
        <summary>手动导入 mp4（文件不在收件箱时）</summary>
        <div className="vwb-finalcut-import">
          <input id="vwb-final-path" className="vwb-input" aria-label="终稿 mp4 本机路径" value={path} placeholder="例如 E:\renders\EP.07-final.mp4" onChange={(event) => setPath(event.target.value)} />
          <input
            type="file"
            accept="video/mp4"
            aria-label="选本机 mp4"
            onChange={(event) => {
              const file = event.target.files?.[0]
              // DSH 桌面端 File 带本机绝对路径（.path）；浏览器拿不到时请手填路径
              if (file && file.path) setPath(file.path)
              else if (file) pushToast?.('拿不到这个文件的本机路径，请在左边手填路径', 'bad')
            }}
          />
          <button type="button" className="vwb-btn" data-testid="import-final" disabled={!path.trim() || Boolean(working)} onClick={importCut}>{working === 'import' ? '导入并质检中…' : '导入终稿'}</button>
        </div>
      </details>

      {final ? (
        <div className="vwb-finalcut-result">
          <p>
            终稿 <code className="vwb-mono">{final.version}</code>：{final.rel}
            {final.url ? <video className="vwb-finalcut-video" src={final.url} controls preload="metadata" /> : null}
          </p>
          <QcTable qc={{ ...(final.qc ?? {}), exists: true }} />
          <p className="vwb-muted">「成片确认」关卡仍只由开哥点。</p>
        </div>
      ) : null}
    </section>
  )
}
