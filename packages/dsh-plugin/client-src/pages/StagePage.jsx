/**
 * UI v2 · 阶段工作台（P1）：上方画布 + 底部对话坞（docs/UI-V2.md §1–§3）。
 *
 *  - 顶部 StageBar：6 个阶段 + 4 个确认点；通过按钮只调 POST /projects/<slug>/approve（人点）。
 *  - 画布：按阶段渲染 `GET /chat?stage=` 的 refs.items（口播=句卡片，分镜=镜卡片，选题=字段卡片）；
 *    单击 / Ctrl·⌘ 多选 / Shift 连选 / 拖拽框选；选中项挂 @ 标签，变化写 `POST /chat/state`。
 *  - 底部 ChatDock：输入 + 消息流 + ```vwb-card / ```vwb-patch 渲染；补丁先 preview 再 apply。
 *  - 出片页复用 RearProgress（P4 占位）；成片确认页展示成片路径 + 「成片通过」（人点 approve）。
 *  - 版本：卡片上显示当前版本；「恢复上一版」只调现有 GET/POST /versions，不编接口。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from '../components/Icons.jsx'
import StageBar from '../components/StageBar.jsx'
import ChatDock from '../components/ChatDock.jsx'
import SelectionHint from '../components/SelectionHint.jsx'
import RearProgress from '../components/RearProgress.jsx'
import { gateShortLabel, gateStages } from '../components/ConfirmGates.jsx'
import { ErrorPanel } from '../components/EmptyState.jsx'
import { PageLoading } from '../components/Skeleton.jsx'

/** 6 个界面阶段；chat = 后端 CHAT_STAGES 的键（成片确认复用 produce 的 refs）。 */
const UI_STAGES = [
  { key: 'topic', chat: 'topic', label: '选题', hint: '标准对话流：AI 给选题卡，你点「定题」才往下走' },
  { key: 'script', chat: 'script', label: '口播稿', hint: '每句一张卡；选中 @ 给 AI，只改这几句' },
  { key: 'storyboard', chat: 'storyboard', label: '分镜', hint: '每镜一张卡；画面 = picture，口播 = say，素材缺失标「新画面」' },
  { key: 'preview', chat: 'preview', label: '分镜预览', hint: '独立关卡（P1 先看卡与状态；逐镜通过 / 样帧 P2 接）' },
  { key: 'produce', chat: 'produce', label: '出片', hint: '后段 8 步：失败红条 + 去修；成功 ✓ + 成片路径' },
  { key: 'final', chat: 'produce', label: '成片确认', hint: '成片通过 → 归档；只有人点才生效' },
]

const STAGE_BY_KEY = UI_STAGES.reduce((acc, item) => {
  acc[item.key] = item
  return acc
}, {})

const TOPIC_LABEL = {
  title: '标题',
  audience: '受众',
  hook: '钩子',
  claim: '论点',
  structure: '结构',
  app: '片尾 App',
  style: '语言风格',
}

/** 从 GET /projects/<slug> 的阶段状态推「进项目该去哪个阶段」（UI-V2 §4）。 */
function deriveUiStage(project) {
  const next = project?.nextStage?.id ?? ''
  if (next === 'brief') return 'topic'
  if (next === 'copy') return 'script'
  if (next === 'storyboard') return 'storyboard'
  if (next === 'asset-spec' || next === 'scaffold') return 'preview'
  if (['voice', 'timeline', 'compose', 'contact-sheet', 'render', 'mux', 'qc'].includes(next)) {
    return 'produce'
  }
  return 'final'
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

/** 口播卡片上的估算秒数（5 字/秒，仅展示用；真值以 core 检查为准）。 */
function estimateSeconds(text) {
  const chars = String(text ?? '').replace(/[|^]/g, '').length
  return chars > 0 ? Math.max(0.4, chars / 5) : 0
}

function RefCard({ item, index, stage, version, selected, onSelect }) {
  const kind = stage === 'storyboard' || stage === 'preview' ? 'shot' : stage === 'topic' ? 'field' : 'line'
  const label = kind === 'field' ? TOPIC_LABEL[item.id] ?? item.label ?? item.id : item.label ?? item.id
  const silent = Number(item.silent)
  return (
    <article
      className="vwb-ref-card"
      data-vwb-ref={item.id}
      data-kind={kind}
      data-selected={selected ? 'true' : 'false'}
      data-stage={stage}
      role="option"
      aria-selected={selected}
      tabIndex={0}
      onClick={(event) => onSelect(event, item, index)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect(event, item, index)
        }
      }}
    >
      <header className="vwb-ref-card-head">
        <span className="vwb-ref-card-no" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
        <span className="vwb-ref-card-title">{label}</span>
        <code className="vwb-ref-card-id">@{item.id}</code>
        {version ? (
          <span className="vwb-ref-card-version vwb-mono" title="当前版本">
            {version}
          </span>
        ) : null}
        {silent > 0 ? <span className="vwb-chip">静音 {silent} s</span> : null}
        {kind === 'shot' && !String(item.asset ?? '').trim() ? (
          <span className="vwb-chip vwb-chip--warn">新画面</span>
        ) : null}
      </header>

      {kind === 'shot' ? (
        <>
          {item.say ? (
            <p className="vwb-ref-card-say">
              <span className="vwb-ref-card-tag">口播</span>
              {item.say}
            </p>
          ) : null}
          <p className="vwb-ref-card-text">{item.text || '（还没有画面描述）'}</p>
          {item.asset ? (
            <p className="vwb-ref-card-meta">
              <span className="vwb-ref-card-tag">素材</span>
              <code>{item.asset}</code>
              {Number.isFinite(Number(item.seconds)) && Number(item.seconds) > 0 ? (
                <span className="vwb-muted"> · {Number(item.seconds)} s</span>
              ) : null}
            </p>
          ) : null}
        </>
      ) : (
        <p className="vwb-ref-card-text">
          {item.text || <span className="vwb-muted">（空，等 AI 或你补）</span>}
          {kind === 'line' && item.text ? (
            <span className="vwb-ref-card-est"> ≈ {estimateSeconds(item.text).toFixed(1)} s</span>
          ) : null}
        </p>
      )}
    </article>
  )
}

/** 成片确认（P4 只读占位）：成片路径 + QC 摘要 + 「成片通过」（人点 approve stage=qc）。 */
function FinalPanel({ items, project, busy, onApprove, onRefresh }) {
  const finalItem = (items ?? []).find((item) => item.id === 'final') ?? null
  const qcItem = (items ?? []).find((item) => item.id === 'qc') ?? null
  const qcStage = (project?.stages ?? []).find((stage) => stage.id === 'qc') ?? null
  const checks = Array.isArray(qcItem?.checks) ? qcItem.checks : []
  const canApprove = qcStage?.state === 'needs_review'
  return (
    <div className="vwb-final">
      <section className="vwb-final-card">
        <h4 className="vwb-final-card-title">
          <Icon name="film" size={13} />
          成片
        </h4>
        {finalItem ? (
          <p className="vwb-final-ok">
            <Icon name="check" size={13} />
            <code>{finalItem.text || '（接口没给路径）'}</code>
          </p>
        ) : (
          <p className="vwb-final-wait">
            还没有成片：去「出片」页把后段 8 步跑完（哪步失败会在红条里写原因）。
          </p>
        )}
        <div className="vwb-final-actions">
          <button type="button" className="vwb-btn vwb-btn--sm" onClick={onRefresh}>
            <Icon name="refresh" size={12} />
            刷新
          </button>
        </div>
      </section>

      <section className="vwb-final-card">
        <h4 className="vwb-final-card-title">
          <Icon name="shield" size={13} />
          质检摘要
        </h4>
        {qcItem ? (
          <p className="vwb-final-qc">
            QC {qcItem.text}
            {checks.length > 0 ? ` · ${checks.length} 项检查` : ''}
          </p>
        ) : (
          <p className="vwb-final-wait">还没跑质检：出片页最后一步「QC」。</p>
        )}
        {canApprove ? (
          <button
            type="button"
            className="vwb-btn vwb-btn--primary"
            onClick={() => onApprove?.(qcStage)}
            disabled={busy}
            title="只有人点才会调 POST /projects/<slug>/approve（stage=qc）"
          >
            <Icon name="check" size={13} />
            {busy ? '提交中…' : '成片通过'}
          </button>
        ) : (
          <p className="vwb-final-rule">
            {qcStage?.state === 'done'
              ? `成片已通过${qcStage.version ? `（${qcStage.version}）` : ''}，可以归档。`
              : '「成片通过」只在质检停在「待开哥确认」时可点。'}
          </p>
        )}
        <p className="vwb-final-rule">
          <Icon name="shield" size={12} />
          关卡只认人点：AI 不能替你点「成片通过」。
        </p>
      </section>
    </div>
  )
}

export default function StagePage({ slug, pushToast, onNavigate, onProjectUpdated }) {
  const [uiStage, setUiStage] = useState('script')
  const [chat, setChat] = useState(null)
  const [project, setProject] = useState(null)
  const [history, setHistory] = useState([])
  const [selected, setSelected] = useState([])
  const [versions, setVersions] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [gateBusy, setGateBusy] = useState('')
  const [restoring, setRestoring] = useState(false)
  const [focusToken, setFocusToken] = useState(0)
  const [dragBox, setDragBox] = useState(null)

  const canvasRef = useRef(null)
  const dragRef = useRef(null)
  const lastIndexRef = useRef(null)
  const bootedFor = useRef('')
  const selectionTimer = useRef(0)

  const stageDef = STAGE_BY_KEY[uiStage] ?? UI_STAGES[1]
  const chatStage = stageDef.chat
  const refs = chat?.refs ?? {}
  const items = Array.isArray(refs.items) ? refs.items : []
  const chatStages = chat?.stages ?? {}
  const chatGates = chat?.gates ?? {}
  const currentVersion = refs.source ?? null

  const loadStageData = useCallback(
    async (nextUi, options = {}) => {
      if (!slug) return
      const def = STAGE_BY_KEY[nextUi] ?? UI_STAGES[1]
      if (options.silent) setRefreshing(true)
      else setLoading(true)
      setError('')
      try {
        const [chatData, detail] = await Promise.all([
          api.getChat(slug, def.chat),
          options.detail ? Promise.resolve(options.detail) : api.getProject(slug),
        ])
        setChat(chatData)
        setProject(detail?.project ?? null)
        setHistory(Array.isArray(detail?.history) ? detail.history : [])
        onProjectUpdated?.(detail?.project)
        const nextItems = Array.isArray(chatData?.refs?.items) ? chatData.refs.items : []
        const ids = new Set(nextItems.map((item) => item.id))
        if (options.clearSelection) {
          setSelected([])
        } else {
          setSelected((previous) => {
            const source = options.keepSelection
              ? previous
              : chatData?.refs?.selection ?? chatData?.selection ?? []
            return Array.isArray(source) ? source.filter((id) => ids.has(id)) : []
          })
        }
      } catch (cause) {
        setError(messageOf(cause))
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [onProjectUpdated, slug],
  )

  const boot = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const detail = await api.getProject(slug)
      const initialUi = deriveUiStage(detail.project)
      setUiStage(initialUi)
      await loadStageData(initialUi, { silent: true, detail })
    } catch (cause) {
      setError(messageOf(cause))
      setLoading(false)
    }
  }, [loadStageData, slug])

  useEffect(() => {
    if (!slug || bootedFor.current === slug) return
    bootedFor.current = slug
    boot()
  }, [boot, slug])

  // 版本列表只读现有 GET /versions；没有数据就只展示 project/refs 里的版本号。
  useEffect(() => {
    if (!slug) return
    let alive = true
    api
      .getVersions(slug)
      .then((data) => {
        if (alive) setVersions(data ?? null)
      })
      .catch(() => {
        if (alive) setVersions(null)
      })
    return () => {
      alive = false
    }
  }, [slug])

  // 选中变化写 chat/state（节流 350ms；服务端补丁校验会读这份 selected）。
  useEffect(() => {
    if (!chat || !slug) return undefined
    window.clearTimeout(selectionTimer.current)
    selectionTimer.current = window.setTimeout(() => {
      api.saveChatState(slug, { stage: chatStage, selected }).catch(() => {})
    }, 350)
    return () => window.clearTimeout(selectionTimer.current)
  }, [chat, chatStage, selected, slug])

  const switchStage = useCallback(
    (next) => {
      if (!STAGE_BY_KEY[next] || next === uiStage) return
      setUiStage(next)
      setSelected([])
      lastIndexRef.current = null
      const def = STAGE_BY_KEY[next]
      api.saveChatState(slug, { stage: def.chat, selected: [] }).catch(() => {})
      loadStageData(next, { silent: true, clearSelection: true })
    },
    [loadStageData, slug, uiStage],
  )

  const refresh = useCallback(
    (options = {}) => loadStageData(uiStage, { silent: true, keepSelection: true, ...options }),
    [loadStageData, uiStage],
  )

  const reloadVersions = useCallback(() => {
    api
      .getVersions(slug)
      .then((data) => setVersions(data ?? null))
      .catch(() => setVersions(null))
  }, [slug])

  const handleSelect = useCallback(
    (event, item, index) => {
      const additive = Boolean(event.metaKey || event.ctrlKey)
      if (event.shiftKey && lastIndexRef.current !== null) {
        const from = Math.min(lastIndexRef.current, index)
        const to = Math.max(lastIndexRef.current, index)
        setSelected(items.slice(from, to + 1).map((entry) => entry.id))
        return
      }
      lastIndexRef.current = index
      setSelected((previous) => {
        if (additive) {
          return previous.includes(item.id)
            ? previous.filter((id) => id !== item.id)
            : [...previous, item.id]
        }
        return [item.id]
      })
    },
    [items],
  )

  const removeSelected = useCallback((id) => {
    setSelected((previous) => previous.filter((entry) => entry !== id))
  }, [])

  // ── 拖拽框选：只在画布空白处起手，卡片点击不干扰 ─────────────────────────
  const onCanvasPointerDown = useCallback((event) => {
    if (event.button !== 0) return
    const target = event.target
    if (!target || typeof target.closest !== 'function') return
    if (target.closest('[data-vwb-ref]') || target.closest('button, a, input, textarea')) return
    const container = canvasRef.current
    if (!container || !container.contains(target)) return
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      additive: Boolean(event.metaKey || event.ctrlKey),
      active: false,
    }
    try {
      container.setPointerCapture(event.pointerId)
    } catch {
      // 指针捕获失败时仍靠容器上的 move/up 收尾
    }
  }, [])

  const onCanvasPointerMove = useCallback((event) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.active && Math.hypot(dx, dy) < 5) return
    drag.active = true
    setDragBox({
      left: Math.min(drag.startX, event.clientX),
      top: Math.min(drag.startY, event.clientY),
      width: Math.abs(dx),
      height: Math.abs(dy),
    })
  }, [])

  const onCanvasPointerUp = useCallback((event) => {
    const drag = dragRef.current
    dragRef.current = null
    setDragBox(null)
    if (!drag) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.active || Math.hypot(dx, dy) < 6) {
      if (!drag.additive) setSelected([])
      lastIndexRef.current = null
      return
    }
    const box = {
      left: Math.min(drag.startX, event.clientX),
      right: Math.max(drag.startX, event.clientX),
      top: Math.min(drag.startY, event.clientY),
      bottom: Math.max(drag.startY, event.clientY),
    }
    const container = canvasRef.current
    const nodes = container ? Array.from(container.querySelectorAll('[data-vwb-ref]')) : []
    const hits = []
    for (const node of nodes) {
      const rect = node.getBoundingClientRect()
      const overlaps =
        rect.right >= box.left &&
        rect.left <= box.right &&
        rect.bottom >= box.top &&
        rect.top <= box.bottom
      if (overlaps) hits.push(node.getAttribute('data-vwb-ref'))
    }
    setSelected((previous) =>
      drag.additive ? Array.from(new Set([...previous, ...hits])) : hits,
    )
    lastIndexRef.current = null
  }, [])

  const onCanvasPointerCancel = useCallback(() => {
    dragRef.current = null
    setDragBox(null)
  }, [])

  // ── 关卡（只有人点按钮能通过）─────────────────────────────────────────────
  const approveGate = useCallback(
    async (gate) => {
      if (!gate?.id || gateBusy) return
      setGateBusy(gate.id)
      try {
        const result = await api.approveStage(slug, gate.id, '')
        if (result?.project) {
          setProject(result.project)
          setHistory(result.history ?? [])
          onProjectUpdated?.(result.project)
        }
        pushToast?.(
          `已通过「${gate.label}」：${gate.id} 记为已定。这一步只有你点了才会调 approve，AI 不能代点。`,
          'ok',
        )
        await loadStageData(uiStage, { silent: true, keepSelection: true })
      } catch (cause) {
        pushToast?.(`通过失败：${messageOf(cause)}`, 'bad')
      } finally {
        setGateBusy('')
      }
    },
    [gateBusy, loadStageData, onProjectUpdated, pushToast, slug, uiStage],
  )

  // ── 版本恢复（只调现有 /versions，不编接口）────────────────────────────────
  const restoreStageId =
    uiStage === 'topic'
      ? 'brief'
      : uiStage === 'script'
        ? 'copy'
        : uiStage === 'storyboard' || uiStage === 'preview'
          ? 'storyboard'
          : ''
  const versionStage = restoreStageId
    ? (versions?.stages ?? []).find((stage) => stage.id === restoreStageId) ?? null
    : null
  const previousVersion = useMemo(() => {
    if (!versionStage || !Array.isArray(versionStage.versions)) return null
    const index = versionStage.versions.findIndex((item) => item.id === versionStage.current)
    if (index < 0) return null
    return versionStage.versions[index + 1] ?? null
  }, [versionStage])

  const restoreVersion = useCallback(async () => {
    if (!versionStage || !previousVersion || restoring) return
    setRestoring(true)
    try {
      await api.setCurrentVersion(slug, versionStage.id, previousVersion.id)
      pushToast?.(
        `已把「${stageDef.label}」恢复到 ${previousVersion.id}（只挪版本指针，旧文件不删）`,
        'ok',
      )
      await loadStageData(uiStage, { silent: true, keepSelection: true })
      reloadVersions()
    } catch (cause) {
      pushToast?.(`恢复失败：${messageOf(cause)}`, 'bad')
    } finally {
      setRestoring(false)
    }
  }, [
    loadStageData,
    previousVersion,
    pushToast,
    reloadVersions,
    restoring,
    slug,
    stageDef.label,
    uiStage,
    versionStage,
  ])

  // ── 组装阶段条 / 确认点数据（只从服务端数据映射，不编）──────────────────────
  const projectStages = project?.stages ?? []
  const barStages = useMemo(() => {
    const findStage = (id) => projectStages.find((stage) => stage.id === id) ?? null
    const qc = findStage('qc')
    const qcStatus = qc
      ? qc.state === 'done'
        ? 'passed'
        : qc.state === 'needs_review'
          ? 'awaiting_confirm'
          : qc.state === 'failed'
            ? 'rejected'
            : qc.state === 'running'
              ? 'active'
              : 'open'
      : 'open'
    return UI_STAGES.map((def) => {
      if (def.key === 'final') {
        return {
          key: def.key,
          label: def.label,
          hint: def.hint,
          status: chatGates.film ? 'passed' : qcStatus,
          version: qc?.version ?? null,
        }
      }
      const state = chatStages[def.key]
      return {
        key: def.key,
        label: def.label,
        hint: def.hint,
        status: state?.status ?? 'open',
        version: state?.version ?? null,
      }
    })
  }, [chatGates.film, chatStages, projectStages])

  const gates = useMemo(
    () =>
      gateStages(projectStages).map((stage) => ({
        id: stage.id,
        label: gateShortLabel(stage),
        state: stage.state,
        version: stage.version ?? '',
        note: stage.note ?? '',
      })),
    [projectStages],
  )

  const handleRearProjectUpdated = useCallback(
    (nextProject) => {
      if (!nextProject) return
      setProject(nextProject)
      onProjectUpdated?.(nextProject)
    },
    [onProjectUpdated],
  )

  if (loading) {
    return (
      <div className="vwb-page">
        <PageLoading label={`正在读取 ${slug} 的阶段工作台…`} />
      </div>
    )
  }

  if (error && !chat) {
    return (
      <div className="vwb-page">
        <ErrorPanel
          title="阶段工作台没加载出来"
          message={error}
          onRetry={boot}
          retryLabel="重新加载"
        />
      </div>
    )
  }

  const isRefStage = ['topic', 'script', 'storyboard', 'preview'].includes(uiStage)
  const canRestore = Boolean(restoreStageId)

  return (
    <div className="vwb-page vwb-v2-page">
      <StageBar
        stages={barStages}
        current={uiStage}
        onSelect={switchStage}
        gates={gates}
        gateBusy={gateBusy}
        onApproveGate={approveGate}
        onOpenConfirmPage={() => onNavigate?.({ name: 'project', slug, tab: 'gates' })}
      />

      <div className="vwb-v2-body">
        <section
          className="vwb-v2-canvas"
          aria-label={`${stageDef.label}画布`}
          data-dragging={dragBox ? 'true' : 'false'}
          ref={canvasRef}
          onPointerDown={onCanvasPointerDown}
          onPointerMove={onCanvasPointerMove}
          onPointerUp={onCanvasPointerUp}
          onPointerCancel={onCanvasPointerCancel}
        >
          <header className="vwb-v2-canvas-head">
            <div className="vwb-v2-canvas-title">
              <h3>
                {stageDef.label}
                <span className="vwb-v2-canvas-hint">{stageDef.hint}</span>
              </h3>
              <p className="vwb-v2-canvas-sub">
                {uiStage === 'produce'
                  ? '后段进度 · 8 步：失败红条 + 去修；成功 ✓ + 成片路径'
                  : uiStage === 'final'
                    ? '成片确认 · 只读摘要 + 「成片通过」（人点 approve）'
                    : `画布 · ${items.length} 项；点选 / Ctrl·⌘ 多选 / Shift 连选 / 拖拽框选${
                        selected.length > 0 ? ` · 已引用 ${selected.length} 项` : ''
                      }`}
              </p>
            </div>
            <div className="vwb-v2-canvas-actions">
              {isRefStage && currentVersion ? (
                <span className="vwb-chip vwb-mono" title="当前阶段版本（来自 refs.source）">
                  当前 {currentVersion}
                </span>
              ) : null}
              {canRestore ? (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--sm"
                  disabled={!previousVersion || restoring}
                  onClick={restoreVersion}
                  title={
                    versionStage == null
                      ? '版本接口没有这一阶段的版本记录（界面只展示现有版本号，不编接口）'
                      : previousVersion == null
                        ? '已经是最早的一版，没有可恢复的上一版'
                        : `恢复 ${versionStage.title ?? restoreStageId} 到 ${previousVersion.id}`
                  }
                >
                  <Icon name="left" size={12} />
                  {restoring
                    ? '恢复中…'
                    : `恢复上一版${previousVersion ? ` ${previousVersion.id}` : ''}`}
                </button>
              ) : null}
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={() => {
                  refresh()
                  reloadVersions()
                }}
                disabled={refreshing}
                aria-label="刷新画布"
              >
                <Icon name="refresh" size={13} className={refreshing ? 'vwb-spin' : ''} />
                {refreshing ? '刷新中…' : '刷新'}
              </button>
            </div>
          </header>

          {uiStage === 'produce' ? (
            <RearProgress
              key={`${slug}-produce`}
              slug={slug}
              embedded
              pushToast={pushToast}
              onNavigate={onNavigate}
              onProjectUpdated={handleRearProjectUpdated}
            />
          ) : uiStage === 'final' ? (
            <FinalPanel
              items={items}
              project={project}
              busy={gateBusy === 'qc'}
              onApprove={(stage) =>
                approveGate({ id: stage.id, label: gateShortLabel(stage) })
              }
              onRefresh={refresh}
            />
          ) : items.length === 0 ? (
            <div className="vwb-v2-empty">
              <p>
                <Icon name="inbox" size={14} />
                {stageDef.label}还没有内容。
              </p>
              <p className="vwb-muted">
                可以在对话坞里让 AI 先产出，或去「高级」里的旧页（文案 / 分镜）补一版再回来。
              </p>
            </div>
          ) : (
            <div
              className="vwb-v2-grid"
              role="listbox"
              aria-multiselectable="true"
              aria-label="画布对象"
            >
              {items.map((item, index) => (
                <RefCard
                  key={item.id}
                  item={item}
                  index={index}
                  stage={uiStage}
                  version={currentVersion}
                  selected={selected.includes(item.id)}
                  onSelect={handleSelect}
                />
              ))}
            </div>
          )}

          <SelectionHint
            selected={selected}
            onAsk={() => setFocusToken((token) => token + 1)}
            onClear={() => setSelected([])}
          />

          {dragBox ? (
            <div
              className="vwb-v2-dragbox"
              style={{
                left: `${dragBox.left}px`,
                top: `${dragBox.top}px`,
                width: `${dragBox.width}px`,
                height: `${dragBox.height}px`,
              }}
              aria-hidden="true"
            />
          ) : null}
        </section>

        <ChatDock
          slug={slug}
          stage={chatStage}
          stageLabel={stageDef.label}
          selected={selected}
          onRemoveSelected={removeSelected}
          onClearSelected={() => setSelected([])}
          pushToast={pushToast}
          focusToken={focusToken}
          onApplied={() => {
            refresh({ clearSelection: true })
            reloadVersions()
          }}
          onGateChanged={(nextProject, nextHistory) => {
            if (nextProject) {
              setProject(nextProject)
              setHistory(Array.isArray(nextHistory) ? nextHistory : [])
              onProjectUpdated?.(nextProject)
            }
          }}
          onAdvanceStage={switchStage}
        />
      </div>

      {history.length > 0 ? (
        <p className="vwb-v2-footnote">
          {slug} · 最近操作：
          {history
            .slice(0, 2)
            .map((entry) => `${entry.atLabel ?? ''} ${entry.note ?? entry.action ?? ''}`)
            .join('；')}
        </p>
      ) : null}
    </div>
  )
}
