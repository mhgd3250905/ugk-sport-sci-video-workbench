/**
 * 一期 · 成片（契约 §10.1 + §10.2 + §13，路由 `#/p/<slug>/final`）
 *
 *  - 顶部四块指标：时长 / 帧数·fps / 响度 LUFS·真峰 / QC 通过数。
 *  - 主区：`<video controls src={final.url}>`；没有成片时是空态 + 「去渲染」（滚到渲染队列）。
 *  - 横幅按 `final.mode` 区分：
 *      placeholder-subtitles → 占位画面提示（深色底 + 逐句字幕，素材到位后换真画面）；
 *      imported-run-video    → 中性信息条（画面来自渲染机 run，音轨是工作台自己的混音），不出现「占位」。
 *  - **EP.103 #7**：模板渲染时若发现 tl 与当前混音时长不一致，core 会自动按最新配音重排画面，
 *    final 上带 `recomposed: true`；这里给一条黄底提示条「配音已更新，已按新配音重排画面」，
 *    按 `recomposed + 文件名` 去重，带「知道了」收起（sessionStorage 记已读，刷新不重复堆）。
 *  - **EP.103 #10**：成片文件显示项目内完整路径（`projects/<slug>/out/<文件名>`）+「复制路径」。
 *  - QC 面板用 QcTable；6 帧抽图用 contactSheetUrl，点开走右栏 openMedia（rel 从 url 的 query 里解）。
 *  - **W8 渲染前置三步条**（P0-2）：05 工程搭建 → 08 画面合成 → 09 关键帧自查，每步一个按钮，
 *    走完显示 ✓；09 没做过时禁用「渲染成片」并在队列面板里给「先做关键帧自查」一键入口。
 *  - **W8 模板渲染卡**（P0-3）：三步条下方、渲染队列上方的独立小卡片，按钮直接入队
 *    `POST /projects/<slug>/template-render`。
 *  - 底部是 RenderQueuePanel：入队渲染 / 混音、队列自动刷新（有任务在跑每 2 s 一次）、取消任务、
 *    失败看日志+重试、跑质检；任意任务进终态都会回调这里刷新成片（EP.103 #6）。
 *
 * 媒体缺失（演示数据里没有真实 mp4/jpg）时显示「预览不可用」占位并静默降级，不弹 toast。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import Icon from '../components/Icons.jsx'
import QcTable from '../components/QcTable.jsx'
import RenderQueuePanel from '../components/RenderQueuePanel.jsx'
import StageFlowBar from '../components/StageFlowBar.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'
import { Field } from '../components/FormField.jsx'
import { copyText } from '../components/Utils.jsx'

const PLACEHOLDER_MODE = 'placeholder-subtitles'
const IMPORTED_MODE = 'imported-run-video'

/** 渲染前置三步（04 素材单在素材页，这里从 05 开始）。 */
const FLOW_STEPS = [
  {
    id: 'scaffold',
    title: '05 工程搭建',
    hint: '复制 TEMPLATE src 到项目 src/template，填 episode.json 与品牌资源',
  },
  {
    id: 'compose',
    title: '08 画面合成',
    hint: '写 assets/tl-zh.json：把时间线、场景、字幕块合成可渲的工程',
  },
  {
    id: 'sheet',
    title: '09 关键帧自查',
    hint: '抽 6 帧拼成一张图先看画面；没过这一步渲染会被闸门挡住',
  },
]

/** 默认 TEMPLATE src：EP.05 资产到位前先用模板；到位后改成本期自己的 src。 */
const DEFAULT_TEMPLATE_SRC =
  'E:\\AII-DeepSeek-Harness\\DS-Pose-Video-Worker\\workbench\\TEMPLATE\\src'
/** 从已导入的 run 视频抽帧时的默认相对路径（素材页导入后就在这个位置）。 */
const DEFAULT_RUN_VIDEO = 'assets/run-zh/video-only.mp4'

const MODE_LABEL = {
  'placeholder-subtitles': '占位画面（字幕）',
  'imported-run-video': '导入画面（渲染机 run）',
  'rendered-frames': '真实渲帧',
  'template-frames': '模板渲帧',
  'shots-engine': '逐镜引擎渲帧',
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

/**
 * 与 core.template-scenes.validateCopyScenes 同口径（同一份中文提示）。
 * Host 的 template-render 在段落键对不上时返回 400，`message` 就是这段文字；
 * 界面先本地校验一遍，能在入队前就把完整原因显示出来（不用等几分钟的渲染失败）。
 */
function validateCopyScenesLocally(copyLines, scenes) {
  const templateKeys = new Set(scenes.map((scene) => scene.key))
  const nameOf = new Map(scenes.map((scene) => [scene.key, scene.name]))
  const copyKeys = (Array.isArray(copyLines) ? copyLines : [])
    .map((line) => String(line?.key ?? ''))
    .filter(Boolean)
  const unknown = copyKeys.filter((key) => !templateKeys.has(key))
  const used = copyKeys.filter((key) => templateKeys.has(key))
  const ok = unknown.length === 0 && used.length > 0
  if (ok) return { ok, message: '' }
  const describe = (key) => `${key}${nameOf.get(key) ? `（${nameOf.get(key)}）` : ''}`
  const parts = []
  parts.push('文案段落和模板对不上，模板渲染会出不了 3D 画面。')
  parts.push(`模板需要这些段落键：${scenes.map((scene) => describe(scene.key)).join('、')}`)
  if (copyKeys.length) parts.push(`你现在的文案键：${copyKeys.join('、')}`)
  if (unknown.length) {
    parts.push(
      `模板不认识的键：${unknown.join('、')}（请到「文案」页把它们改成模板段落键，或按模板新建项目）`,
    )
  }
  if (used.length === 0) parts.push('至少要有 1 个段落键与模板一致才能渲 3D。')
  return { ok, message: parts.join('\n') }
}

/** 时长统一 1 位小数：77.2s。 */
function formatDuration(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return `${number.toFixed(1)}s`
}

/** 大小统一 MB、2 位小数。 */
function formatMb(bytes) {
  const number = Number(bytes)
  if (!Number.isFinite(number) || number <= 0) return '0.00 MB'
  return `${(number / 1024 / 1024).toFixed(2)} MB`
}

/** 响度 / 真峰：1 位小数。 */
function formatDb(value, unit) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return `${number.toFixed(1)} ${unit}`
}

/** 2315 → 2,315（帧数、文件数这种长数字好读）。 */
function formatCount(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number.toLocaleString('en-US')
}

/** 取第一个有效数字（成片自带的 mix 摘要优先，其次 MixDoc；null 不能当 0 用）。 */
function pickNumber(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue
    const number = Number(value)
    if (Number.isFinite(number)) return number
  }
  return null
}

/** 从 /video-workbench/media?...&rel= 里取回 rel（openMedia 需要 {project, rel}）。 */
function relFromUrl(url) {
  const raw = String(url ?? '')
  if (raw === '' || !raw.includes('?')) return null
  try {
    return new URLSearchParams(raw.slice(raw.indexOf('?') + 1)).get('rel')
  } catch {
    return null
  }
}

/** #7 提示条去重键：同一条 final（文件名 + 渲染时间）只提示一次，轮询/刷新不重复堆。 */
const RECOMPOSED_STORE_PREFIX = 'vwb-final-recomposed-dismissed:'

function recomposedKeyOf(slug, final) {
  return `${slug || 'unknown'}:${final?.name || final?.file || 'final'}:${final?.createdAt || ''}`
}

function recomposedDismissed(key) {
  try {
    return window.sessionStorage.getItem(RECOMPOSED_STORE_PREFIX + key) === '1'
  } catch {
    return false
  }
}

function markRecomposedDismissed(key) {
  try {
    window.sessionStorage.setItem(RECOMPOSED_STORE_PREFIX + key, '1')
  } catch {
    // 隐私模式 / 无 storage：只影响「刷新后是否再提示」，不挡主流程
  }
}

/**
 * 成片在项目里的完整路径（EP.103 #10）：`projects/<slug>/out/<文件名>`。
 * final.file 是项目内相对路径（core 写的是 `out/<name>.mp4`），这里补成可交付的完整形态。
 */
function finalRelPathOf(slug, final) {
  const file = String(final?.file || final?.name || '').replace(/^[\\/]+/, '')
  if (file === '') return ''
  const sub = /[\\/]/.test(file) ? file : `out/${file}`
  return `projects/${slug}/${sub}`
}

function FinalPageInner({ slug, pushToast, openMedia }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bundle, setBundle] = useState(null)
  const [videoBroken, setVideoBroken] = useState(false)
  const [sheetBroken, setSheetBroken] = useState(false)
  /** #7「按新配音重排画面」黄条：{ key, name }；同一条 final 只提示一次。 */
  const [recomposedNote, setRecomposedNote] = useState(null)
  const queueRef = useRef(null)

  // ── W8：渲染前置三步（05 / 08 / 09）─────────────────────────────────────
  const [project, setProject] = useState(null)
  const [srcPath, setSrcPath] = useState(DEFAULT_TEMPLATE_SRC)
  const [videoRel, setVideoRel] = useState(DEFAULT_RUN_VIDEO)
  const [timesText, setTimesText] = useState('')
  const [flowBusy, setFlowBusy] = useState('')
  const [flowError, setFlowError] = useState('')
  const [sheetResult, setSheetResult] = useState(null)
  const [sheetResultBroken, setSheetResultBroken] = useState(false)
  const flowLockRef = useRef('')

  // ── W8：模板渲染（TEMPLATE 自己渲画面 + 烧我们自己的字幕）──────────────────
  const [templateBusy, setTemplateBusy] = useState(false)
  /** 模板渲染错误：`{ title, message, status }`；message 原样展示（可能是多行 Host 提示）。 */
  const [templateError, setTemplateError] = useState(null)
  const [templateJob, setTemplateJob] = useState(null)
  /** 队列面板的重挂载计数：加一 = 复用面板自己的 GET /queue 读取，把新任务刷出来。 */
  const [queueNonce, setQueueNonce] = useState(0)
  const templateLockRef = useRef(false)
  /** 上一次读到的成片时间线版本：变了也能判断「刚才自动重排过」（#8）。 */
  const prevTimelineVersionRef = useRef('')

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setLoading(true)
      setError('')
      try {
        const next = await api.getFinal(slug)
        const finalDoc =
          next.final && typeof next.final === 'object' ? next.final : { exists: false }
        setBundle({
          final: finalDoc,
          mix: next.mix && typeof next.mix === 'object' ? next.mix : null,
          qc: next.qc && typeof next.qc === 'object' ? next.qc : { exists: false },
          placeholder: next.placeholder === true,
        })
        setVideoBroken(false)
        setSheetBroken(false)
        // #7 / #8：这次模板渲染如果按最新配音重排过画面（recomposed，或成片的时间线版本和刚才
        // 读到的不一样），给一条黄条说明；同一条 final 只提示一次。
        const timelineVersion = String(finalDoc.mix?.timelineVersion ?? finalDoc.timelineVersion ?? '')
        const previousTimelineVersion = prevTimelineVersionRef.current
        prevTimelineVersionRef.current = timelineVersion
        const versionChanged =
          previousTimelineVersion !== '' &&
          timelineVersion !== '' &&
          previousTimelineVersion !== timelineVersion
        const reflowed = finalDoc.exists === true && (finalDoc.recomposed === true || versionChanged)
        if (reflowed) {
          const key = recomposedKeyOf(slug, finalDoc)
          if (!recomposedDismissed(key)) {
            setRecomposedNote({
              key,
              name: finalDoc.name || finalDoc.file || '',
              timelineVersion,
              versionChanged,
            })
          }
        } else {
          setRecomposedNote(null)
        }
      } catch (cause) {
        if (silent) pushToast?.(`刷新成片数据失败：${messageOf(cause)}`, 'bad')
        else setError(messageOf(cause))
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [pushToast, slug],
  )

  /** 读项目阶段状态：三步条的 ✓ / 「渲染被闸门挡住」都按它判断。 */
  const loadProject = useCallback(async () => {
    if (!slug) return
    try {
      const data = await api.getProject(slug)
      setProject(data?.project && typeof data.project === 'object' ? data.project : null)
    } catch {
      // 读不到阶段状态不该挡成片页主流程：三步条退化成「全部未做」，不拦渲染。
      setProject(null)
    }
  }, [slug])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    loadProject()
  }, [loadProject])

  const stageOf = useCallback(
    (stageId) => {
      const stages = Array.isArray(project?.stages) ? project.stages : []
      return stages.find((stage) => stage.id === stageId) ?? null
    },
    [project],
  )

  const stageDone = useCallback(
    (stageId) => stageOf(stageId)?.state === 'done',
    [stageOf],
  )

  const sheetStage = stageOf('contact-sheet')
  // 阶段状态读不到（接口失败）时不拦渲染，避免把按钮焊死成死路。
  const contactSheetKnown = Boolean(project)
  const contactSheetDone = contactSheetKnown ? sheetStage?.state === 'done' : true
  const renderBlocked = contactSheetKnown && !contactSheetDone

  /**
   * 过期阶段（Host 的 `stages[].stale` / `project.stale`）：上游改过，这步需要重跑。
   * 文案改过之后 core 会把 voice / timeline / compose / contact-sheet / render / qc 一起标过期。
   */
  const staleStages = useMemo(() => {
    const stages = Array.isArray(project?.stages) ? project.stages : []
    return stages
      .filter((stage) => stage?.stale?.stale)
      .map((stage) => ({
        id: stage.id,
        title: stage.title ?? stage.id,
        reason: String(stage.stale.reason ?? ''),
      }))
  }, [project])
  const staleById = useMemo(
    () => new Map(staleStages.map((item) => [item.id, item])),
    [staleStages],
  )
  const staleReason = staleStages.find((item) => item.reason)?.reason ?? ''
  const goTimeline = useCallback(() => {
    window.location.hash = `#/p/${encodeURIComponent(slug)}/timeline`
  }, [slug])

  /**
   * 跑一步机器阶段：scaffold / compose 用 TEMPLATE src，sheet 默认也用 src；
   * `mode === 'video'` 时从已导入的 run 视频抽帧（`{ video, times }`）。
   */
  const runFlowStep = useCallback(
    async (stepId, options = {}) => {
      if (!slug) return
      if (flowLockRef.current) {
        pushToast?.('上一步还在执行：等它跑完再点，别重复提交。', 'info')
        return
      }
      const mode = options.mode === 'video' ? 'video' : 'template'
      const src = String(options.src ?? srcPath).trim()
      if (stepId !== 'sheet' || mode === 'template') {
        if (src === '') {
          setFlowError('先填 TEMPLATE src 路径（默认是 workbench\\TEMPLATE\\src）。')
          return
        }
      }
      const video = String(options.video ?? videoRel).trim()
      if (stepId === 'sheet' && mode === 'video' && video === '') {
        setFlowError('从视频抽帧要填视频相对路径（默认 assets/run-zh/video-only.mp4）。')
        return
      }
      const times =
        mode === 'video'
          ? String(timesText)
              .split(/[\s,，]+/)
              .map((item) => Number(item))
              .filter((value) => Number.isFinite(value) && value >= 0)
          : []

      flowLockRef.current = stepId
      setFlowBusy(stepId)
      setFlowError('')
      try {
        if (stepId === 'scaffold') {
          const data = await api.runScaffold(slug, { src })
          pushToast?.(`工程搭建完成：${data?.version ?? '新版本'}（从 ${src} 复制）。`, 'ok')
        } else if (stepId === 'compose') {
          const data = await api.runCompose(slug, { src })
          pushToast?.(
            `画面合成完成：${data?.version ?? '新版本'}，写了 ${
              Array.isArray(data?.manifest?.wrote) ? data.manifest.wrote.join('、') : 'assets/tl-zh.json'
            }。`,
            'ok',
          )
        } else {
          const data =
            mode === 'video'
              ? await api.runContactSheet(slug, { video, times })
              : await api.runContactSheet(slug, { src, times })
          setSheetResult({ ...data, mode: data?.mode ?? mode, times: data?.times ?? times })
          setSheetResultBroken(false)
          pushToast?.(
            `关键帧自查完成：${(data?.times ?? times).length} 帧拼图已出，可以直接看画面了。`,
            'ok',
          )
        }
        await Promise.all([load({ silent: true }), loadProject()])
      } catch (cause) {
        const message = messageOf(cause)
        setFlowError(`${FLOW_STEPS.find((step) => step.id === stepId)?.title ?? stepId}失败：${message}`)
        pushToast?.(`执行失败：${message}`, 'bad')
      } finally {
        flowLockRef.current = ''
        setFlowBusy('')
      }
    },
    [load, loadProject, pushToast, slug, srcPath, timesText, videoRel],
  )

  /**
   * 模板渲染：TEMPLATE 自己逐帧渲画面 + 烧我们自己的字幕（= CLI `render --picture template`），
   * 产物是 template-frames 成片。这里只负责入队 + 让队列面板重读一次；
   * 进度由队列面板自己的轮询/刷新显示，不在成片页另起一条轮询。
   *
   * W8 第二轮 C：
   *  - 入队前先按 core 同口径校验「文案键 vs 模板段落」：对不上就把完整提示原样显示成红条
   *    （Host 会 400，且 CLI 渲染要跑几分钟，不值得等它失败）；接口真返回 400 时同样原样展示 message。
   *  - Host 连点去重返回 `{deduped:true, job}` → toast「已在渲染中，已合并本次点击」，不重复入队。
   */
  const runTemplateRender = useCallback(async () => {
    if (!slug) return
    if (templateLockRef.current) {
      pushToast?.('模板渲染正在提交：等这一下返回，别重复点（重复点不会多入队）。', 'info')
      return
    }
    if (renderBlocked) {
      setTemplateError({ title: '模板渲染没开始', message: '09 关键帧自查还没跑过：先做关键帧自查，再模板渲染。', status: null })
      pushToast?.('先做 09 关键帧自查，再模板渲染。', 'info')
      return
    }
    templateLockRef.current = true
    setTemplateBusy(true)
    setTemplateError(null)
    try {
      // 段落键校验（不落盘）：拿当前文案与所选模板 src 的段落比，对不上则先给完整提示。
      const copyData = await api.getCopy(slug).catch(() => null)
      const tplData = await api.getTemplate(srcPath).catch(() => null)
      const scenes = Array.isArray(tplData?.scenes) ? tplData.scenes : []
      if (scenes.length > 0) {
        const check = validateCopyScenesLocally(copyData?.copy?.lines ?? [], scenes)
        if (!check.ok) {
          setTemplateError({
            title: '模板渲染没开始：文案段落键和模板对不上',
            message: check.message,
            status: 400,
          })
          pushToast?.('模板渲染被拦下：文案段落键和模板对不上，红条里有完整原因。', 'bad')
          return
        }
      }
      const data = await api.startTemplateRender(slug, { src: srcPath })
      const job = data?.job ?? null
      // 不管有没有任务号，都让队列面板重挂载读一次 GET /queue：真机这里已经把任务排进去了。
      setQueueNonce((value) => value + 1)
      if (data?.deduped === true) {
        setTemplateJob(job)
        pushToast?.('已在渲染中，已合并本次点击（不会重复入队）。', 'info')
        return
      }
      if (!job?.id) {
        setTemplateError({
          title: '模板渲染没入队',
          message: '服务端没有返回任务号：看下面「渲染队列」里有没有排进去。',
          status: null,
        })
        return
      }
      setTemplateJob(job)
      await load({ silent: true })
      pushToast?.(`模板渲染已入队：${job.label ?? `模板渲染 ${slug}`}。进度在下面「渲染队列」里看。`, 'ok')
    } catch (cause) {
      const message = messageOf(cause)
      const mismatch = cause?.status === 400
      setTemplateError({
        title: mismatch ? '模板渲染没开始：文案段落键和模板对不上' : '模板渲染失败',
        message,
        status: cause?.status ?? null,
      })
      pushToast?.(
        mismatch
          ? '模板渲染被拦下：文案段落键和模板对不上，红条里有完整原因。'
          : `模板渲染失败：${message}`,
        'bad',
      )
    } finally {
      templateLockRef.current = false
      setTemplateBusy(false)
    }
  }, [load, pushToast, renderBlocked, slug, srcPath])

  const templateRenderDisabled = templateBusy || renderBlocked || Boolean(flowBusy)
  const templateRenderTitle = renderBlocked
    ? '前置阶段没走完：先做关键帧自查（09）再模板渲染'
    : templateBusy
      ? '正在提交：等这一下返回'
      : flowBusy
        ? '三步流程还在跑：等它跑完再模板渲染'
        : '入队跑 CLI template-render：TEMPLATE 逐帧渲画面 + 烧我们自己的字幕，不需要导入 run 画面'

  const flowSteps = useMemo(
    () =>
      FLOW_STEPS.map((step) => ({
        id: step.id,
        title: step.title,
        hint: step.hint,
        state: stageOf(step.id === 'sheet' ? 'contact-sheet' : step.id)?.state ?? 'todo',
        done: stageDone(step.id === 'sheet' ? 'contact-sheet' : step.id),
        // 上游改过 → 这一步过期，按钮高亮（W8 第二轮 B）。
        stale: staleById.has(step.id === 'sheet' ? 'contact-sheet' : step.id),
        busy: flowBusy === step.id,
        onClick: () => runFlowStep(step.id),
      })),
    [flowBusy, runFlowStep, stageOf, stageDone, staleById],
  )

  // 渲染 / 混音 / 质检结束后统一刷新成片数据（不弹重复 toast，面板自己会报结果）。
  const handleJobDone = useCallback(async () => {
    await load({ silent: true })
  }, [load])

  const final = bundle?.final ?? { exists: false }
  const mix = bundle?.mix ?? null
  const qc = bundle?.qc ?? { exists: false }
  const hasFinal = final.exists === true
  // mode 是唯一真相源：有 mode 就按 mode 判断，旧接口没有 mode 才回落到 placeholder 布尔。
  const placeholder = hasFinal && (final.mode ? final.mode === PLACEHOLDER_MODE : bundle?.placeholder === true)
  const importedPicture = hasFinal && final.mode === IMPORTED_MODE

  /** #10：成片完整路径 + 一键复制。 */
  const finalPath = useMemo(() => (hasFinal ? finalRelPathOf(slug, final) : ''), [final, hasFinal, slug])
  const copyFinalPath = useCallback(async () => {
    if (!finalPath) return
    const ok = await copyText(finalPath)
    pushToast?.(
      ok ? `成片路径已复制：${finalPath}` : '复制失败，请手动选中路径文字复制。',
      ok ? 'ok' : 'warn',
    )
  }, [finalPath, pushToast])

  /** #7：收起「按新配音重排画面」提示（同一条 final 不再出现）。 */
  const dismissRecomposed = useCallback(() => {
    if (recomposedNote?.key) markRecomposedDismissed(recomposedNote.key)
    setRecomposedNote(null)
  }, [recomposedNote])

  const lufs = pickNumber(final.mix?.lufs, mix?.lufs)
  const truePeak = pickNumber(final.mix?.truePeak, mix?.truePeak)

  const qcExists = qc.exists === true
  const qcPassed = Number.isFinite(Number(qc.passed)) ? Number(qc.passed) : null
  const qcTotal = Number.isFinite(Number(qc.total)) ? Number(qc.total) : null
  const qcWarnings = Array.isArray(qc.warnings) ? qc.warnings.length : 0
  const qcTone = !qcExists ? 'todo' : qc.ok === true ? (qcWarnings > 0 ? 'warn' : 'ok') : 'bad'
  const qcText = qcExists && qcPassed !== null && qcTotal !== null ? `${qcPassed}/${qcTotal}` : '—'
  const qcNote = !qcExists
    ? '还没跑质检'
    : qc.ok !== true
      ? `${Array.isArray(qc.errors) ? qc.errors.length : 0} 项不合格`
      : qcWarnings > 0
        ? `通过 · ${qcWarnings} 项提醒`
        : '全部通过'

  const sheetRel = useMemo(() => relFromUrl(final.contactSheetUrl), [final.contactSheetUrl])

  const scrollToQueue = useCallback(() => {
    const node = queueRef.current
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    pushToast?.('下面的「渲染队列」里点「渲染成片」就会入队，跑完这里会自动刷新。', 'info')
  }, [pushToast])

  const openSheet = useCallback(() => {
    const url = String(final.contactSheetUrl ?? '')
    if (sheetRel && typeof openMedia === 'function') {
      openMedia({ project: slug, rel: sheetRel, kind: 'image', title: '成片 6 帧抽图' })
      return
    }
    if (url !== '' && !url.startsWith('data:')) {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }, [final.contactSheetUrl, openMedia, sheetRel, slug])

  const canOpenSheet = Boolean(sheetRel) && typeof openMedia === 'function'

  /** 关键帧自查结果的缩略图地址：mock 直接给 sheetUrl（data URI），正式环境按 rel 走 /media。 */
  const sheetImageUrl = useMemo(() => {
    if (!sheetResult) return ''
    if (sheetResult.sheetUrl) return String(sheetResult.sheetUrl)
    return sheetResult.sheet ? api.mediaUrl(slug, sheetResult.sheet) : ''
  }, [sheetResult, slug])

  const sheetTimes = Array.isArray(sheetResult?.times) ? sheetResult.times : []

  return (
    <div className="vwb-page vwb-final-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">成片</h2>
          <p className="vwb-page-sub">
            {loading
              ? `正在读取 ${slug} 的成片数据…`
              : hasFinal
                ? `成片 ${final.name || final.file || '—'} · 渲染于 ${final.createdAt || '—'} · 响度与 QC 都以这一版为准`
                : '这一期还没有成片：在下面的渲染队列里点「渲染成片」，跑完这里会自动刷新。'}
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={loading}
            aria-label="刷新成片数据"
          >
            <Icon name="refresh" size={13} className={loading ? 'vwb-spin' : ''} />
            刷新
          </button>
        </div>
      </div>

      {error ? (
        <ErrorPanel
          title="成片数据没加载出来"
          message={error}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      ) : loading ? (
        <InlineSkeleton lines={8} />
      ) : (
        <>
          {recomposedNote ? (
            <div className="vwb-banner vwb-final-banner vwb-final-recomposed" role="status">
              <span className="vwb-banner-icon" aria-hidden="true">
                <Icon name="alert" size={13} />
              </span>
              <span className="vwb-banner-text">
                配音已更新，已按新配音重排画面（这次模板渲染用的是最新配音）。
                {/* #8 时长口径：自动重排会压掉句间停顿，所以成片比配音总时长略短，别以为配音丢了。 */}
                自动重排会压缩句间停顿
                {recomposedNote.timelineVersion
                  ? `，时间线已写入新版本 ${recomposedNote.timelineVersion}`
                  : ''}
                ，所以成片时长会比配音总时长略短；音轨与画面时长已经对齐，可以直接重跑质检。
              </span>
              {recomposedNote.name ? (
                <span className="vwb-final-banner-note vwb-mono">{recomposedNote.name}</span>
              ) : null}
              <button
                type="button"
                className="vwb-btn vwb-btn--sm vwb-final-recomposed-dismiss"
                onClick={dismissRecomposed}
                aria-label="知道了，收起这条提示"
                title="同一条成片只提示一次"
              >
                知道了
              </button>
            </div>
          ) : null}

          {/* W8 第二轮 B：上游改过 → 这一步过期，黄条 + 对应按钮高亮。 */}
          {staleStages.length > 0 ? (
            <div className="vwb-banner vwb-final-banner vwb-final-stale" role="status">
              <span className="vwb-banner-icon" aria-hidden="true">
                <Icon name="alert" size={13} />
              </span>
              <span className="vwb-banner-text">
                上游改过，这步需要重跑：<strong>{staleStages.map((item) => item.title).join('、')}</strong>
                {staleReason ? `（原因：${staleReason}）` : ''}。重跑成功后过期标记会自动清掉。
              </span>
              <span className="vwb-final-stale-actions">
                {staleById.has('timeline') ? (
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--sm vwb-btn--stale"
                    data-stale="true"
                    onClick={goTimeline}
                    aria-label="去时间线页按最新配音重建时间线"
                    title="时间线过期：先回时间线页「按配音重建」，再回来渲染"
                  >
                    去时间线重建
                  </button>
                ) : null}
                {staleById.has('compose') ? (
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--sm vwb-btn--stale"
                    data-stale="true"
                    onClick={() => runFlowStep('compose')}
                    disabled={Boolean(flowBusy)}
                  >
                    重跑画面合成
                  </button>
                ) : null}
                {staleById.has('contact-sheet') ? (
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--sm vwb-btn--stale"
                    data-stale="true"
                    onClick={() => runFlowStep('sheet')}
                    disabled={Boolean(flowBusy)}
                  >
                    重跑关键帧自查
                  </button>
                ) : null}
                {staleById.has('render') || staleById.has('qc') || staleById.has('mux') ? (
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--sm vwb-btn--primary vwb-btn--stale"
                    data-stale="true"
                    onClick={scrollToQueue}
                    aria-label="滚到渲染队列，重跑渲染 / 质检"
                  >
                    去重跑渲染 / 质检
                  </button>
                ) : null}
              </span>
            </div>
          ) : null}

          {placeholder ? (
            <div className="vwb-banner vwb-final-banner" role="status">
              <span className="vwb-banner-icon" aria-hidden="true">
                <Icon name="alert" size={13} />
              </span>
              <span className="vwb-banner-text">
                当前是占位画面（深色底 + 逐句字幕），3D 素材到位后同一管线替换为真实渲帧。
              </span>
              {final.note ? <span className="vwb-final-banner-note">{final.note}</span> : null}
            </div>
          ) : null}

          {importedPicture ? (
            <div className="vwb-banner vwb-banner--info vwb-final-banner" role="status">
              <span className="vwb-banner-icon" aria-hidden="true">
                <Icon name="spark" size={13} />
              </span>
              <span className="vwb-banner-text">
                画面来自渲染机 run（已导入），音轨是工作台自己的混音。
              </span>
            </div>
          ) : null}

          <section className="vwb-metrics" aria-label="成片指标">
            <div className="vwb-metric">
              <span className="vwb-metric-label">时长</span>
              <span className="vwb-metric-value">
                <strong>{hasFinal ? formatDuration(final.durationSeconds) : '—'}</strong>
              </span>
              <span className="vwb-metric-unit">
                {mix && mix.exists === true
                  ? `音轨 ${formatDuration(mix.durationSeconds)} · ${mix.channels ?? 1} 声道`
                  : '成片渲完后按时长自动量'}
              </span>
            </div>

            <div className="vwb-metric">
              <span className="vwb-metric-label">帧数 · fps</span>
              <span className="vwb-metric-value">
                <strong>{hasFinal ? formatCount(final.frames) : '—'}</strong>
                <span className="vwb-metric-unit">帧</span>
              </span>
              <span className="vwb-metric-unit">
                {final.fps ? `${final.fps} fps` : '—'}
                {final.width && final.height ? ` · ${final.width}×${final.height}` : ''}
              </span>
            </div>

            <div className="vwb-metric">
              <span className="vwb-metric-label">响度</span>
              <span className="vwb-metric-value">
                <strong>{lufs === null ? '—' : formatDb(lufs, 'LUFS')}</strong>
              </span>
              <span className="vwb-metric-unit">
                真峰 {truePeak === null ? '—' : formatDb(truePeak, 'dB')}
                {mix && mix.exists === true && Number.isFinite(Number(mix.placed))
                  ? ` · 铺了 ${Number(mix.placed)} 段音频`
                  : ''}
              </span>
            </div>

            <div className="vwb-metric">
              <span className="vwb-metric-label">QC 通过数</span>
              <span className="vwb-metric-value">
                <strong data-tone={qcTone === 'todo' ? undefined : qcTone}>{qcText}</strong>
              </span>
              <span className="vwb-metric-unit">{qcNote}</span>
            </div>
          </section>

          <section className="vwb-final-stage" aria-label="成片播放区">
            {hasFinal && final.url && !videoBroken ? (
              <video
                key={`${final.name ?? ''}-${final.createdAt ?? ''}`}
                className="vwb-final-video"
                src={final.url}
                controls
                preload="metadata"
                playsInline
                aria-label="成片播放器"
                onError={() => setVideoBroken(true)}
              />
            ) : hasFinal ? (
              <div className="vwb-final-missing" role="img" aria-label="成片预览不可用">
                <Icon name="film" size={22} />
                <span className="vwb-final-missing-title">预览不可用</span>
                <span className="vwb-final-missing-text">
                  {final.url
                    ? '浏览器加载不了这个地址（演示数据里没有真实 mp4；正式环境是 /video-workbench/media 的字节流）。成片本身的数据和 QC 仍然可看。'
                    : '成片记录里没有可播放的地址，只能看下面的指标与 QC。'}
                </span>
              </div>
            ) : (
              <EmptyState
                icon="film"
                title="还没渲染成片"
                text="成片是「混音 → 字幕 → 编码 → 抽帧」一次跑完的产物。往下滚到渲染队列，点「渲染成片」就会入队，跑完这里自动刷新。"
                actions={
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--primary"
                    onClick={scrollToQueue}
                    aria-label="去渲染队列"
                  >
                    <Icon name="film" size={13} />
                    去渲染
                  </button>
                }
              />
            )}
          </section>

          {hasFinal ? (
            <div className="vwb-final-meta" aria-label="成片文件信息">
              <span className="vwb-final-meta-item vwb-final-meta-item--path">
                <span className="vwb-final-meta-key">成片路径</span>
                <span className="vwb-final-path">
                  <code className="vwb-mono" title={finalPath || '—'}>
                    {finalPath || '—'}
                  </code>
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--sm vwb-final-copy"
                    onClick={copyFinalPath}
                    disabled={finalPath === ''}
                    aria-label="复制成片完整路径"
                    title="复制 projects/<slug>/out/<文件名> 到剪贴板"
                  >
                    <Icon name="copy" size={12} />
                    复制路径
                  </button>
                </span>
              </span>
              <span className="vwb-final-meta-item">
                <span className="vwb-final-meta-key">大小</span>
                <span className="vwb-mono">{formatMb(final.sizeBytes)}</span>
              </span>
              <span className="vwb-final-meta-item">
                <span className="vwb-final-meta-key">模式</span>
                <span>{MODE_LABEL[final.mode] ?? final.mode ?? '—'}</span>
              </span>
              <span className="vwb-final-meta-item">
                <span className="vwb-final-meta-key">渲染时间</span>
                <span>{final.createdAt || '—'}</span>
              </span>
              {mix && mix.exists === true && mix.stale === true ? (
                <span className="vwb-final-meta-item vwb-final-meta-item--warn">
                  <span className="vwb-final-meta-key">提醒</span>
                  <span>混音比当前时间线旧，建议先「只混音」再渲染</span>
                </span>
              ) : null}
            </div>
          ) : null}

          <QcTable qc={qc} />

          <section className="vwb-panel vwb-final-sheet" aria-label="6 帧抽图">
            <div className="vwb-panel-head">
              <h3 className="vwb-panel-title">
                6 帧抽图
                <span className="vwb-panel-count">
                  {final.contactSheet ? '关键帧自查' : '还没有抽帧图'}
                </span>
              </h3>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={openSheet}
                disabled={!canOpenSheet}
                aria-label="在右栏放大查看 6 帧抽图"
                title={
                  canOpenSheet
                    ? '在右栏「媒体预览」里看大图'
                    : '演示数据没有真实 jpg；正式环境里会打开右栏大图'
                }
              >
                放大查看
              </button>
            </div>

            {final.contactSheetUrl && !sheetBroken ? (
              <button
                type="button"
                className="vwb-final-sheet-open"
                onClick={openSheet}
                disabled={!canOpenSheet}
                aria-label="点开 6 帧抽图看大图（右栏媒体预览）"
                title={
                  canOpenSheet
                    ? '在右栏「媒体预览」里看大图'
                    : '演示数据没有真实 jpg；正式环境里会打开右栏大图'
                }
              >
                <img
                  className="vwb-final-sheet-img"
                  src={final.contactSheetUrl}
                  alt="成片 6 帧抽图（开头 / 三个动作 / 错误示范 / 收尾）"
                  loading="lazy"
                  onError={() => setSheetBroken(true)}
                />
              </button>
            ) : (
              <div
                className="vwb-final-missing vwb-final-missing--sheet"
                role="img"
                aria-label={hasFinal ? '6 帧抽图预览不可用' : '还没有抽帧图'}
              >
                <Icon name="film" size={20} />
                <span className="vwb-final-missing-title">
                  {hasFinal ? '预览不可用' : '还没有抽帧图'}
                </span>
                <span className="vwb-final-missing-text">
                  {hasFinal
                    ? '演示数据里没有真实 jpg；正式环境里这里是 out/check/*-frames.jpg 的 6 帧拼图。'
                    : '成片渲完后会自动抽 6 张关键帧拼成一张图，用来在整片交付前抽查画面。'}
                </span>
              </div>
            )}

            <p className="vwb-final-sheet-note">
              一张图 6 帧：开头钩子 / 三个动作 / 错误示范 / 收尾，用来在整片渲完前抽查画面。
            </p>
          </section>

          <section className="vwb-panel vwb-render-flow" aria-label="渲染前置">
            <div className="vwb-panel-head">
              <h3 className="vwb-panel-title">
                渲染前置
                <span className="vwb-panel-count">05 工程搭建 → 08 画面合成 → 09 关键帧自查</span>
              </h3>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={loadProject}
                disabled={Boolean(flowBusy)}
                aria-label="重新读取三步的阶段状态"
                title="重新读 GET /projects/<slug>，按阶段状态刷新 ✓"
              >
                <Icon name="refresh" size={12} className={flowBusy ? 'vwb-spin' : ''} />
                刷新阶段
              </button>
            </div>

            <Field
              id="vwb-template-src"
              label="TEMPLATE src"
              hint="默认用 workbench 的模板 src；EP.05 的 3D 资产到位后，改成本期自己的 src 再跑 08 / 09。"
            >
              <input
                id="vwb-template-src"
                className="vwb-input vwb-input--mono"
                type="text"
                value={srcPath}
                onChange={(event) => setSrcPath(event.target.value)}
                placeholder={DEFAULT_TEMPLATE_SRC}
                autoComplete="off"
                spellCheck={false}
                disabled={Boolean(flowBusy)}
              />
            </Field>

            <StageFlowBar steps={flowSteps} busyId={flowBusy} />

            <div className="vwb-flowsheet-extra">
              <span className="vwb-flowsheet-label">或从已导入的 run 视频抽帧：</span>
              <input
                className="vwb-input vwb-input--mono vwb-flowsheet-video"
                type="text"
                value={videoRel}
                onChange={(event) => setVideoRel(event.target.value)}
                placeholder={DEFAULT_RUN_VIDEO}
                aria-label="已导入视频的相对路径"
                autoComplete="off"
                spellCheck={false}
                disabled={Boolean(flowBusy)}
              />
              <input
                className="vwb-input vwb-input--mono vwb-flowsheet-times"
                type="text"
                value={timesText}
                onChange={(event) => setTimesText(event.target.value)}
                placeholder="时间点秒，留空=自动 6 帧"
                aria-label="抽帧时间点（秒，逗号分隔，留空自动）"
                autoComplete="off"
                spellCheck={false}
                disabled={Boolean(flowBusy)}
              />
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={() => runFlowStep('sheet', { mode: 'video' })}
                disabled={Boolean(flowBusy)}
                aria-label="从已导入的 run 视频抽 6 帧做关键帧自查"
                title="传 { video, times } 抽帧：不用等模板工程，直接看已导入画面"
              >
                {flowBusy === 'sheet' ? <Icon name="refresh" size={12} className="vwb-spin" /> : null}
                从视频抽帧
              </button>
            </div>

            {flowError ? (
              <p className="vwb-queue-error" role="alert">
                {flowError}
              </p>
            ) : null}

            {sheetResult ? (
              <div className="vwb-flowsheet-result" role="status">
                {sheetImageUrl !== '' && !sheetResultBroken ? (
                  <img
                    className="vwb-flowsheet-img"
                    src={sheetImageUrl}
                    alt="关键帧自查拼图"
                    loading="lazy"
                    onError={() => setSheetResultBroken(true)}
                  />
                ) : (
                  <div className="vwb-flowsheet-missing" role="img" aria-label="关键帧拼图预览不可用">
                    <Icon name="film" size={18} />
                    <span>{sheetImageUrl === '' ? '拼图地址为空' : '预览不可用'}</span>
                  </div>
                )}
                <div className="vwb-flowsheet-meta">
                  <span className="vwb-flowsheet-title">
                    关键帧自查 · {sheetResult.version ?? '新版本'} ·{' '}
                    {sheetResult.mode === 'from-video' ? '从视频抽帧' : '模板抽帧'}
                  </span>
                  <span>
                    时间点（{sheetTimes.length} 帧）：
                    {sheetTimes.length > 0 ? sheetTimes.map((time) => `${time}s`).join(' / ') : '—'}
                  </span>
                  <span className="vwb-mono">{sheetResult.sheet || '—'}</span>
                </div>
              </div>
            ) : null}
          </section>

          <section className="vwb-panel vwb-template-render" aria-label="模板渲染">
            <div className="vwb-panel-head">
              <h3 className="vwb-panel-title">
                模板渲染（自己渲画面）
                <span className="vwb-panel-count">TEMPLATE 逐帧 → 成片</span>
              </h3>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm vwb-btn--primary"
                data-stale={staleById.has('render') ? 'true' : 'false'}
                onClick={runTemplateRender}
                disabled={templateRenderDisabled}
                aria-label="模板渲染成片（用 TEMPLATE 逐帧渲画面 + 烧字幕，入队）"
                title={
                  staleById.has('render')
                    ? 'render 阶段过期（上游改过）：这版模板渲染重跑后才会清掉过期标记'
                    : templateRenderTitle
                }
              >
                {templateBusy ? (
                  <Icon name="refresh" size={12} className="vwb-spin" />
                ) : (
                  <Icon name="film" size={12} />
                )}
                {templateBusy ? '入队中…' : '模板渲染成片'}
              </button>
            </div>

            <p className="vwb-template-render-note">
              用 TEMPLATE 逐帧渲画面 + 烧我们自己的字幕（等同 CLI{' '}
              <code>render --picture template</code>），不需要导入 run 画面。前置：09 关键帧自查完成。
            </p>

            {templateJob ? (
              <p className="vwb-template-render-job" role="status">
                <strong>已入队：{templateJob.label ?? `模板渲染 ${slug}`}</strong>
                <span className="vwb-mono">{templateJob.id}</span>
                <span className="vwb-muted">
                  实时状态与进度以下面「渲染队列」为准：队列每 2 秒自动刷新，跑完本页自动刷新成片。
                </span>
              </p>
            ) : null}

            {templateError ? (
              <div className="vwb-template-error" role="alert">
                <div className="vwb-template-error-head">
                  <Icon name="alert" size={14} />
                  <strong>{templateError.title}</strong>
                  {templateError.status ? (
                    <span className="vwb-chip vwb-mono">HTTP {templateError.status}</span>
                  ) : null}
                </div>
                {/* Host 的 message 可能有多行（模板键 / 你现在键 / 怎么改）：原样展示，可展开收起。 */}
                <details className="vwb-template-error-detail" open>
                  <summary>
                    完整原因（{templateError.message.split('\n').length} 行）
                    <span className="vwb-muted"> · 点开/收起</span>
                  </summary>
                  <pre className="vwb-template-error-text">{templateError.message}</pre>
                </details>
              </div>
            ) : null}
          </section>

          <div ref={queueRef}>
            <RenderQueuePanel
              key={`queue-${queueNonce}`}
              slug={slug}
              pushToast={pushToast}
              onJobDone={handleJobDone}
              canQc={hasFinal}
              renderBlocked={renderBlocked}
              staleStages={staleStages.map((item) => item.id)}
              renderBlockedHint={
                contactSheetKnown
                  ? `09 关键帧自查 ${sheetStage?.stateLabel ?? '待定'}`
                  : ''
              }
              onFixRender={() => runFlowStep('sheet')}
              fixingRender={flowBusy === 'sheet'}
            />
          </div>
        </>
      )}
    </div>
  )
}

export default function FinalPage(props) {
  return (
    <ErrorBoundary label="成片">
      <FinalPageInner {...props} />
    </ErrorBoundary>
  )
}
