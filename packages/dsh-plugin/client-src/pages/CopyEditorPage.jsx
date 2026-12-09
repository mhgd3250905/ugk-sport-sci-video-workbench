/**
 * 一期 · 文案编辑器（契约 §3.1，路由 `#/p/<slug>/copy`）
 *
 *  - 左：逐句编辑卡（段落键下拉 + 中文段名 / 自适应 textarea / 字数 / 估算秒数 / 静音句 / 增删与上下移）
 *  - 顶：实时指标条（总字数 / 口播秒 / 示范动作 / 估算总长 vs 90 s，超预算变红）
 *  - 右：模型助手面板 + 问题清单（禁词红 / 数字黄 / 长句黄 / 风格灰，点一条跳到对应句）
 *  - 底：版本下拉（历史只读）、与上一版对比（diff 视图）、跑文案自检、保存为新版本
 *
 * **W8 第二轮（按模板新建 / 模板段落）**
 *  - GET /template 拿模板段落（key + 中文段名）；段落键下拉可改，行上显示中文段名。
 *  - 骨架识别：`copy.lines` 为空但最新版本 lines>0 && chars=0（core 的 skeleton 版本）→ 按模板段落
 *    展开成可编辑草稿行，空正文标「待填」。骨架版本不算当前稿，所以保存会生成下一版。
 *  - 模板不认识的键（L1/L2/L3…）实时给黄条提示，但**不拦保存**（老项目要能救）；真正拦截在模板渲染。
 *  - 保存后 copy 阶段回到「待开哥确认」时给提示（需要回看板再通过一次）。
 *  - 顶部指标 / 右侧统计一律按编辑区现算，不能出现编辑区 3 句、统计 0 句（EP.109 #7）。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from '../components/Icons.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'
import CopyMetricsBar, { countChars, formatSeconds } from '../components/CopyMetricsBar.jsx'
import ProblemList from '../components/ProblemList.jsx'
import ModelPanel from '../components/ModelPanel.jsx'

const ANALYZE_DEBOUNCE_MS = 250
const CPS = 5

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function blankLine(key = '') {
  return { key, text: '', silent: null }
}

function cloneLines(lines) {
  return (Array.isArray(lines) ? lines : []).map((line) => ({
    key: String(line?.key ?? ''),
    text: String(line?.text ?? ''),
    silent: typeof line?.silent === 'number' && line.silent > 0 ? line.silent : null,
  }))
}

function linesSignature(lines) {
  return JSON.stringify(cloneLines(lines))
}

/** 模板 key → 中文段名。 */
function templateNameOf(template, key) {
  const scene = (template?.scenes ?? []).find((item) => item.key === key)
  return scene?.name ?? ''
}

export default function CopyEditorPage({ slug, pushToast }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [doc, setDoc] = useState(null)
  const [versions, setVersions] = useState([])
  const [lines, setLines] = useState([])
  const [live, setLive] = useState({ metrics: null, problems: [], ready: false })
  const [analyzing, setAnalyzing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [viewId, setViewId] = useState(null)
  const [historyView, setHistoryView] = useState(null)
  const [diff, setDiff] = useState(null)
  const [report, setReport] = useState(null)
  const [activeKey, setActiveKey] = useState('')
  const [announce, setAnnounce] = useState('')
  const [seed, setSeed] = useState({ action: '', seq: 0 })
  /** 模板段落（GET /template）：文案骨架、段落键下拉、未知键提示都按它判断。 */
  const [template, setTemplate] = useState({
    status: 'loading',
    src: '',
    scenes: [],
    keys: [],
    error: '',
  })
  /** 骨架版本（copy.lines 空但最新版本 lines>0/chars=0 时识别）。 */
  const [skeleton, setSkeleton] = useState(null)
  /** copy 阶段状态：保存后回到「待开哥确认」时页面要提示（W8 第二轮 B）。 */
  const [copyGate, setCopyGate] = useState(null)
  /** 保存后的提醒（模板不认识的 key 等）：不拦保存，但要说清楚。 */
  const [saveNotice, setSaveNotice] = useState(null)

  const analyzeSeq = useRef(0)
  const lineNodes = useRef(new Map())
  const textareaRefs = useRef(new Map())
  const skeletonSeeded = useRef('')

  /** 把 GET /projects 的 copy 阶段状态收成页面提示要用的形状。 */
  const applyProjectGate = useCallback((project) => {
    if (!project || typeof project !== 'object') return
    const stages = Array.isArray(project.stages) ? project.stages : []
    const stage = stages.find((item) => item?.id === 'copy') ?? null
    if (!stage) {
      setCopyGate(null)
      return
    }
    const stale = project.stale && typeof project.stale === 'object' ? project.stale : {}
    setCopyGate({
      state: stage.state,
      stateLabel: stage.stateLabel ?? '',
      version: stage.version ?? '',
      note: stage.note ?? '',
      staleCount: Object.keys(stale).length,
    })
  }, [])

  // 模板段落只读一次：读不出来只是没有下拉/骨架，不影响正常编辑。
  useEffect(() => {
    let alive = true
    api
      .getTemplate()
      .then((data) => {
        if (!alive) return
        const scenes = Array.isArray(data?.scenes) ? data.scenes : []
        setTemplate({
          status: 'ready',
          src: String(data?.src ?? ''),
          scenes,
          keys: Array.isArray(data?.keys) ? data.keys : scenes.map((scene) => scene.key),
          error: '',
        })
      })
      .catch((cause) => {
        if (!alive) return
        setTemplate((current) => ({
          ...current,
          status: 'error',
          error: messageOf(cause),
        }))
      })
    return () => {
      alive = false
    }
  }, [])

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setLoading(true)
      setError('')
      try {
        const [data, projectData] = await Promise.all([
          api.getCopy(slug),
          api.getProject(slug).catch(() => null),
        ])
        const copy = data.copy ?? null
        const nextVersions = Array.isArray(data.versions) ? data.versions : []
        let nextLines = cloneLines(copy?.lines)
        // 骨架识别：当前稿为空，但有一个「0 字 + 有句数」的版本 → 这是 core.seedFromTemplate 的
        // skeleton 版本（copy 阶段 version 还是 null，所以读接口不给正文）。骨架行由模板段落展开。
        let nextSkeleton = null
        if (nextLines.length === 0 && nextVersions.length > 0) {
          const candidate = nextVersions.find((item) => item.current) ?? nextVersions[0]
          const lineCount = Number(candidate?.lines) || 0
          const chars = Number(candidate?.chars) || 0
          if (lineCount > 0 && chars === 0) {
            nextSkeleton = { version: candidate.id, note: candidate.note ?? '' }
          }
        }
        setDoc(copy)
        setVersions(nextVersions)
        setLines(nextLines)
        setSkeleton(nextSkeleton)
        if (!nextSkeleton) skeletonSeeded.current = ''
        setLive({ metrics: copy?.metrics ?? null, problems: copy?.problems ?? [], ready: true })
        setViewId(null)
        setHistoryView(null)
        setDiff(null)
        applyProjectGate(projectData?.project ?? null)
        setSaveNotice(null)
      } catch (cause) {
        if (silent) pushToast?.(`刷新失败：${messageOf(cause)}`, 'bad')
        else setError(messageOf(cause))
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [applyProjectGate, pushToast, slug],
  )

  useEffect(() => {
    load()
  }, [load])

  // 骨架 → 可编辑草稿行（按模板段落顺序：key + 中文段名、正文为空）。每个骨架版本只展开一次。
  useEffect(() => {
    if (!skeleton || lines.length > 0) return
    if (template.status !== 'ready' || template.scenes.length === 0) return
    if (skeletonSeeded.current === skeleton.version) return
    skeletonSeeded.current = skeleton.version
    setLines(template.scenes.map((scene) => blankLine(scene.key)))
  }, [lines.length, skeleton, template])

  // ── 输入防抖 250ms 实时分析（不落盘）──────────────────────────────────
  useEffect(() => {
    if (loading || error || !doc || viewId) return undefined
    const seq = analyzeSeq.current + 1
    analyzeSeq.current = seq
    setAnalyzing(true)
    const timer = window.setTimeout(async () => {
      try {
        const data = await api.analyzeCopyDraft(slug, lines)
        if (analyzeSeq.current !== seq) return
        setLive({
          metrics: data.metrics ?? null,
          problems: Array.isArray(data.problems) ? data.problems : [],
          ready: true,
        })
      } catch {
        if (analyzeSeq.current !== seq) return
        setLive((current) => ({
          metrics: current?.metrics ?? null,
          problems: current?.problems ?? [],
          ready: true,
        }))
      } finally {
        if (analyzeSeq.current === seq) setAnalyzing(false)
      }
    }, ANALYZE_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [doc, error, lines, loading, slug, viewId])

  // textarea 自适应高度
  useEffect(() => {
    for (const node of textareaRefs.current.values()) {
      node.style.height = 'auto'
      node.style.height = `${Math.min(340, node.scrollHeight + 2)}px`
    }
  }, [lines, viewId, historyView])

  const editable = !viewId
  const draftLines = editable ? lines : cloneLines(historyView?.lines)
  const templateKeys = useMemo(
    () => new Set((template.scenes ?? []).map((scene) => scene.key)),
    [template],
  )
  const templateReady = template.status === 'ready' && template.scenes.length > 0
  /** 骨架行的「基线」：正文全空；改没改都以它为基准算 dirty。 */
  const skeletonLines = useMemo(
    () => (skeleton && templateReady ? template.scenes.map((scene) => blankLine(scene.key)) : []),
    [skeleton, template.scenes, templateReady],
  )
  const baselineLines = doc && Array.isArray(doc.lines) && doc.lines.length > 0 ? doc.lines : skeletonLines
  const dirty = useMemo(() => {
    if (!doc) return false
    // 骨架还没展开（模板没读回来）时不算脏，避免一进页面就喊「有未保存改动」。
    if (skeleton && lines.length === 0) return false
    return linesSignature(lines) !== linesSignature(baselineLines)
  }, [baselineLines, doc, lines, skeleton])
  /** 模板不认识的段落键（如 L1/L2/L3）：实时黄条提示，但不拦保存。 */
  const unknownKeys = useMemo(() => {
    if (!templateReady) return []
    return lines
      .map((line) => String(line.key ?? '').trim())
      .filter((key) => key !== '' && !templateKeys.has(key))
  }, [lines, templateKeys, templateReady])
  /** 已填的模板段落数（只算有正文或静音时长的行）。 */
  const filledSceneCount = useMemo(() => {
    if (!templateReady) return 0
    return lines.filter(
      (line) => templateKeys.has(line.key) && (String(line.text ?? '').trim() !== '' || line.silent),
    ).length
  }, [lines, templateKeys, templateReady])
  /** 编辑区句数（口播行 = 非静音行，和 metrics.lines 同口径）——页头/统计都用它，不能读旧版 doc。 */
  const draftSpoken = draftLines.filter((line) => !line.silent).length
  const draftFilled = draftLines.filter(
    (line) => !line.silent && String(line.text ?? '').trim() !== '',
  ).length
  const metrics = viewId ? historyView?.metrics ?? null : live.metrics ?? doc?.metrics ?? null
  const problems = viewId
    ? historyView?.problems ?? []
    : live.ready
      ? live.problems
      : doc?.problems ?? []
  const currentVersionId = doc?.version ?? null
  const viewedVersion = viewId ? versions.find((item) => item.id === viewId) ?? null : null
  const versionValue = viewId ?? currentVersionId ?? ''
  const hasPrevious = versions.length >= 2
  const problemCounts = useMemo(() => {
    const counts = { error: 0, warn: 0, style: 0 }
    for (const problem of problems) {
      if (problem.code === 'banned') counts.error += 1
      else if (problem.code === 'style') counts.style += 1
      else counts.warn += 1
    }
    return counts
  }, [problems])

  const focusLine = useCallback((key) => {
    setActiveKey(key)
    setAnnounce(`已定位到 ${key} 句`)
    const node = lineNodes.current.get(key)
    if (!node) return
    node.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const field = node.querySelector('textarea, input')
    if (field && typeof field.focus === 'function') {
      window.setTimeout(() => field.focus({ preventScroll: true }), 180)
    }
  }, [])

  const switchVersion = async (value) => {
    if (value === '' || value === currentVersionId) {
      setViewId(null)
      setHistoryView(null)
      return
    }
    // 骨架版本没有「正文」可读（copy 阶段还没认它当当前稿）：回编辑区，直接填骨架。
    if (skeleton && value === skeleton.version) {
      setViewId(null)
      setHistoryView(null)
      pushToast?.('这一版是模板骨架（正文待填）：直接在编辑区填，保存后会生成新版本。', 'info')
      return
    }
    if (versions.length < 2) {
      pushToast?.('只有一版历史：保存出新版本后才能单独回看旧版。', 'info')
      return
    }
    const meta = versions.find((item) => item.id === value) ?? null
    setViewId(value)
    setHistoryView({ loading: true, lines: [], metrics: null, problems: [], meta, error: '' })
    try {
      // 契约没有「按版本取全文」的读接口：用「同一版对比自己」拿回每句文本（全部 same）。
      const data = await api.getCopyDiff(slug, value, value)
      const historical = (data.rows ?? []).map((row) => ({
        key: row.key,
        text: row.from ?? '',
        silent: null,
      }))
      const analysis = await api.analyzeCopyDraft(slug, historical)
      setHistoryView({
        loading: false,
        lines: historical,
        metrics: analysis.metrics ?? null,
        problems: Array.isArray(analysis.problems) ? analysis.problems : [],
        meta,
        error: '',
      })
    } catch (cause) {
      setHistoryView({ loading: false, lines: [], metrics: null, problems: [], meta, error: messageOf(cause) })
    }
  }

  const updateLine = (index, patch) => {
    if (!editable) return
    setLines((current) => current.map((line, at) => (at === index ? { ...line, ...patch } : line)))
  }

  const addLine = () => {
    if (!editable) return
    // 不预设 L1/L2/L3：段落键留空，行上按模板顺序提示该选哪个（Hark 2026-12-08 #2）。
    setLines((current) => [...current, blankLine('')])
    setAnnounce('已在末尾加一句：先选段落键，再写正文')
  }

  const removeLine = (index) => {
    if (!editable) return
    setLines((current) => current.filter((_, at) => at !== index))
    setAnnounce('已删除一句')
  }

  const moveLine = (index, delta) => {
    if (!editable) return
    setLines((current) => {
      const to = index + delta
      if (to < 0 || to >= current.length) return current
      const next = [...current]
      const [moved] = next.splice(index, 1)
      next.splice(to, 0, moved)
      return next
    })
  }

  const discardDraft = () => {
    setLines(cloneLines(baselineLines))
    pushToast?.(
      skeleton && !doc?.version
        ? '已回到模板骨架（正文全空），继续填你要用的段落。'
        : '已放弃未保存的改动，回到当前版本内容。',
      'ok',
    )
  }

  const save = async () => {
    if (!dirty || saving || !editable) return
    setSaving(true)
    setSaveNotice(null)
    const wasCopyDone = copyGate?.state === 'done'
    try {
      const data = await api.saveCopy(slug, lines)
      const copy = data.copy ?? null
      const nextVersions = Array.isArray(data.versions) ? data.versions : versions
      setDoc(copy)
      setVersions(nextVersions)
      setLines(cloneLines(copy?.lines))
      setLive({ metrics: copy?.metrics ?? null, problems: copy?.problems ?? [], ready: true })
      setSkeleton(null)
      skeletonSeeded.current = ''
      // 保存后重新读 copy 阶段：已定稿后改稿会退回「待开哥确认」，页面要提示（W8 第二轮 B）。
      const projectData = await api.getProject(slug).catch(() => null)
      applyProjectGate(projectData?.project ?? null)
      // 模板不认识的键：先给提示，但保存已经成功（老项目要能保住内容）；真正拦截在模板渲染。
      if (unknownKeys.length > 0) {
        const text = `已保存为 ${copy?.version ?? '新版本'}，但模板不认识这些段落键：${unknownKeys.join('、')}。模板渲染会被拦，建议在段落键下拉里改成模板段落。`
        setSaveNotice({ tone: 'warn', text })
        pushToast?.(text, 'warn')
      } else {
        pushToast?.(`已保存为 ${copy?.version ?? '新版本'}：新建版本，旧版没被覆盖。`, 'ok')
      }
      if (wasCopyDone) {
        setSaveNotice((current) => current ?? {
          tone: 'info',
          text: `文案已改（${copy?.version ?? '新版本'}）：copy 退回「待开哥确认」，需要回「看板」再通过一次。`,
        })
      }
    } catch (cause) {
      pushToast?.(`保存失败：${messageOf(cause)}`, 'bad')
    } finally {
      setSaving(false)
    }
  }

  const runCheck = async () => {
    if (report?.loading) return
    setReport({ loading: true, error: '', ok: false, text: '', files: [] })
    try {
      const data = await api.runCopyCheck(slug)
      setReport({
        loading: false,
        error: '',
        ok: Boolean(data.ok),
        text: String(data.report ?? ''),
        files: Array.isArray(data.files) ? data.files : [],
      })
      pushToast?.(
        data.ok ? '文案自检通过（PASS）。' : '文案自检没通过（FAIL），展开报告看哪句要改。',
        data.ok ? 'ok' : 'warn',
      )
    } catch (cause) {
      setReport({ loading: false, error: messageOf(cause), ok: false, text: '', files: [] })
    }
  }

  const openDiff = async () => {
    const currentIndex = versions.findIndex((item) => item.id === currentVersionId)
    const previousId = currentIndex >= 0 ? versions[currentIndex + 1]?.id : versions[1]?.id
    if (!previousId) {
      pushToast?.('只有一版文案，没有可对比的上一版。', 'warn')
      return
    }
    setDiff({ loading: true, error: '', from: previousId, to: currentVersionId, rows: [], summary: null })
    try {
      const data = await api.getCopyDiff(slug, previousId, currentVersionId)
      setDiff({
        loading: false,
        error: '',
        from: data.from ?? previousId,
        to: data.to ?? currentVersionId,
        rows: Array.isArray(data.rows) ? data.rows : [],
        summary: data.summary ?? null,
      })
    } catch (cause) {
      setDiff({
        loading: false,
        error: messageOf(cause),
        from: previousId,
        to: currentVersionId,
        rows: [],
        summary: null,
      })
    }
  }

  const applyProposal = useCallback(
    (result) => {
      const proposed = result?.proposal?.lines
      if (!Array.isArray(proposed) || proposed.length === 0) {
        pushToast?.('这次结果没有可填入的逐句草稿。', 'warn')
        return
      }
      setLines(cloneLines(proposed))
      setViewId(null)
      setHistoryView(null)
      pushToast?.(`已把模型草稿填进编辑器（${proposed.length} 句），检查后点「保存为新版本」。`, 'ok')
    },
    [pushToast],
  )

  const startFromModel = () => {
    setSeed((current) => ({ action: 'write-copy', seq: current.seq + 1 }))
    pushToast?.('已让模型助手写一版，结果出来后点「填入编辑器」。', 'ok')
  }

  const startManual = () => {
    // 不默认 L1/L2/L3：段落键留空，行上按模板段落顺序提示（hook / load / gap …），也可以收起来不选。
    setLines([blankLine(''), blankLine(''), blankLine('')])
    setAnnounce('已新建 3 个空行：先选段落键再写正文')
    pushToast?.('已新建 3 个空行：段落键留空，按模板顺序提示 hook / load / gap…；写完点「保存为新版本」。', 'ok')
  }

  const lineProblems = useMemo(() => {
    const map = new Map()
    for (const problem of problems) {
      const list = map.get(problem.key) ?? []
      list.push(problem)
      map.set(problem.key, list)
    }
    return map
  }, [problems])

  const reportVerdict = report && !report.loading && !report.error ? (report.ok ? 'PASS' : 'FAIL') : ''
  const empty = !loading && !error && versions.length === 0 && lines.length === 0 && !doc?.version

  return (
    <div className="vwb-page vwb-copy-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">文案编辑器</h2>
          <p className="vwb-page-sub">
            {loading
              ? `正在读取 ${slug} 的口播稿…`
              : doc?.version
                ? `当前版本 ${doc.version} · 更新 ${doc.updatedAtLabel || '—'} · ${versions.length} 个版本（保存只会新建版本）`
                : skeleton
                  ? `按模板新建的骨架 ${skeleton.version}：${
                      templateReady ? `${template.scenes.length} 段` : '模板段落读取中'
                    }（正文待填）· 编辑区 ${draftSpoken} 句 · 保存后生成新版本`
                  : draftLines.length > 0
                    ? `草稿 ${draftSpoken} 句（未保存）：保存后才有第一个版本；现在没定稿，配音/渲染都还读不到。`
                    : '还没有文案版本：可以从模型写一版，也可以手动新建。'}
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={loading}
          >
            <Icon name="refresh" size={13} className={loading ? 'vwb-spin' : ''} />
            刷新
          </button>
        </div>
      </div>

      {error ? (
        <ErrorPanel
          title="文案没加载出来"
          message={error}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      ) : loading ? (
        <InlineSkeleton lines={6} />
      ) : diff ? (
        <section className="vwb-diff" aria-label="版本对比">
          <header className="vwb-diff-head">
            <div>
              <h3 className="vwb-diff-title">
                版本对比 <span className="vwb-mono">{diff.from}</span> →{' '}
                <span className="vwb-mono">{diff.to}</span>
              </h3>
              <p className="vwb-diff-summary" aria-live="polite">
                {diff.summary
                  ? `改 ${diff.summary.changed} 句 · 增 ${diff.summary.added} · 删 ${diff.summary.removed}${
                      diff.summary.same ? ` · 未变 ${diff.summary.same}` : ''
                    }`
                  : '正在读取两个版本…'}
              </p>
            </div>
            <div className="vwb-btn-row">
              <button type="button" className="vwb-btn" onClick={() => setDiff(null)}>
                返回编辑
              </button>
              <button type="button" className="vwb-btn" onClick={openDiff} disabled={diff.loading}>
                <Icon name="refresh" size={13} className={diff.loading ? 'vwb-spin' : ''} />
                重新对比
              </button>
            </div>
          </header>
          {diff.loading ? (
            <InlineSkeleton lines={6} />
          ) : diff.error ? (
            <ErrorPanel title="对比没取到" message={diff.error} onRetry={openDiff} retryLabel="重新对比" />
          ) : (
            <ol className="vwb-diff-list">
              {diff.rows.map((row) => (
                <li className="vwb-diff-row" data-change={row.change} key={row.key}>
                  <span className="vwb-diff-key">{row.key}</span>
                  <div className="vwb-diff-side" data-side="from">
                    <span className="vwb-diff-tag">上一版</span>
                    <p className="vwb-diff-text">
                      {row.from === null ? (
                        <span className="vwb-diff-empty">（这一版新增）</span>
                      ) : (
                        row.from || '（空句）'
                      )}
                    </p>
                  </div>
                  <div className="vwb-diff-side" data-side="to">
                    <span className="vwb-diff-tag">这一版</span>
                    <p className="vwb-diff-text">
                      {row.to === null ? (
                        <span className="vwb-diff-empty">（这一版删除）</span>
                      ) : (
                        row.to || '（空句）'
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : empty ? (
        <div className="vwb-copy-layout">
          <div className="vwb-copy-main">
            <EmptyState
              icon="film"
              title="还没有口播稿"
              text="先确认选题三件套已定，再让模型按 STYLE 写一版；也可以手动新建 3 句先搭结构。保存后每次都是一版新版本，旧版不会被覆盖。"
              actions={
                <>
                  <button type="button" className="vwb-btn vwb-btn--primary" onClick={startFromModel}>
                    <Icon name="spark" size={14} />
                    从模型写一版
                  </button>
                  <button type="button" className="vwb-btn" onClick={startManual}>
                    <Icon name="plus" size={14} />
                    手动新建
                  </button>
                </>
              }
            />
          </div>
          <aside className="vwb-copy-side">
            <ModelPanel
              slug={slug}
              pushToast={pushToast}
              seedAction={seed.action}
              seedSeq={seed.seq}
              onApplyProposal={applyProposal}
            />
            <ProblemList problems={[]} activeKey={activeKey} analyzing={false} onJump={focusLine} />
          </aside>
        </div>
      ) : (
        <>
          {/* 模板段落提示（按模板新建 / Hark 2026-12-08）：只填要用的段落，没填的不进成片。 */}
          {templateReady ? (
            <div className="vwb-banner vwb-copy-template" role="status">
              <span className="vwb-banner-icon" aria-hidden="true">
                <Icon name="film" size={13} />
              </span>
              <span className="vwb-banner-text">
                本模板需要这 <strong>{template.scenes.length}</strong> 个段落：
                <span className="vwb-copy-template-keys">
                  {template.scenes.map((scene) => `${scene.key} ${scene.name}`).join(' · ')}
                </span>
                。只填你要用的段落即可，没填的不进成片。
              </span>
              {skeleton ? (
                <span className="vwb-badge vwb-badge--brand">骨架 {skeleton.version}</span>
              ) : null}
            </div>
          ) : template.status === 'error' ? (
            <div className="vwb-banner" role="status">
              <span className="vwb-banner-icon" aria-hidden="true">
                <Icon name="alert" size={13} />
              </span>
              <span className="vwb-banner-text">
                模板段落没读出来（{template.error}）：今天没有段落键下拉和中文段名，但文案照常能编辑、保存。
              </span>
            </div>
          ) : null}

          {/* copy 阶段回到「待开哥确认」：保存后要提示再通过一次（W8 第二轮 B）。 */}
          {copyGate?.state === 'needs_review' ? (
            <div className="vwb-banner vwb-copy-gate" role="status">
              <span className="vwb-banner-icon" aria-hidden="true">
                <Icon name="shield" size={13} />
              </span>
              <span className="vwb-banner-text">
                {copyGate.staleCount > 0
                  ? `文案已改（${copyGate.version || '新版本'}），需要重新通过：回「看板」点「通过」后，配音 / 时间线 / 渲染才会继续。`
                  : `文案已保存（${copyGate.version || '新版本'}），copy 阶段在「待开哥确认」：回「看板」点「通过」才会继续往下走。`}
                {copyGate.staleCount > 0
                  ? ` 下游 ${copyGate.staleCount} 个阶段（配音 / 时间线 / 画面合成 / 关键帧自查 / 渲染 / 质检）已标记过期，需要重跑。`
                  : ''}
              </span>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={() => {
                  window.location.hash = `#/p/${encodeURIComponent(slug)}`
                }}
              >
                去看板通过
              </button>
            </div>
          ) : null}

          {/* 模板不认识的键：先提示，不拦保存（老项目要能救）；真正拦截在模板渲染（Host 400）。 */}
          {unknownKeys.length > 0 && editable ? (
            <div className="vwb-banner vwb-copy-unknown" role="status">
              <span className="vwb-banner-icon" aria-hidden="true">
                <Icon name="alert" size={13} />
              </span>
              <span className="vwb-banner-text">
                模板不认识的段落键：<strong>{unknownKeys.join('、')}</strong>
                （模板渲染会出不了 3D，Host 会拦）。可以在每行「段落键」下拉里改成模板段落键；
                保存不会被拦，内容先保住。
              </span>
            </div>
          ) : null}

          {saveNotice ? (
            <div
              className={`vwb-banner${saveNotice.tone === 'warn' ? ' vwb-banner--bad' : ''}`}
              role="status"
            >
              <span className="vwb-banner-icon" aria-hidden="true">
                <Icon name={saveNotice.tone === 'warn' ? 'alert' : 'check'} size={13} />
              </span>
              <span className="vwb-banner-text">{saveNotice.text}</span>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={() => setSaveNotice(null)}
                aria-label="收起这条保存提示"
              >
                知道了
              </button>
            </div>
          ) : null}

          <CopyMetricsBar metrics={metrics} analyzing={editable && analyzing} />

          <div className="vwb-copy-layout">
            <div className="vwb-copy-main">
              {viewId ? (
                <div className="vwb-banner vwb-banner--info" role="status">
                  <span className="vwb-banner-icon" aria-hidden="true">
                    🔖
                  </span>
                  <span className="vwb-banner-text">
                    正在查看历史版本 <strong className="vwb-mono">{viewId}</strong>
                    {viewedVersion?.createdAtLabel ? ` · ${viewedVersion.createdAtLabel}` : ''}
                    {viewedVersion?.chars ? ` · ${viewedVersion.chars} 字` : ''}（只读）
                    {dirty ? '；当前草稿有未保存改动，切回当前版会保留。' : '。'}
                  </span>
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--sm"
                    onClick={() => switchVersion(currentVersionId)}
                  >
                    切回当前版
                  </button>
                </div>
              ) : dirty ? (
                <div className="vwb-banner" role="status">
                  <span className="vwb-banner-icon" aria-hidden="true">
                    ✎
                  </span>
                  <span className="vwb-banner-text">有未保存改动：保存会新建一版，旧版保留。</span>
                  <button type="button" className="vwb-btn vwb-btn--sm" onClick={discardDraft}>
                    放弃改动
                  </button>
                </div>
              ) : null}

              {viewId && historyView?.loading ? (
                <InlineSkeleton lines={6} />
              ) : viewId && historyView?.error ? (
                <ErrorPanel
                  title="这一版没读出来"
                  message={historyView.error}
                  onRetry={() => switchVersion(viewId)}
                />
              ) : (
                <ol className="vwb-lines">
                  {draftLines.map((line, index) => {
                    const items = lineProblems.get(line.key) ?? []
                    const chars = countChars(line.text)
                    const sceneName = templateNameOf(template, line.key)
                    const keyKnown = line.key === '' || templateKeys.has(line.key)
                    const suggested = template.scenes[index] ?? null
                    const blankText = !line.silent && String(line.text ?? '').trim() === ''
                    return (
                      <li
                        key={`${line.key}-${index}`}
                        className="vwb-line"
                        data-silent={line.silent ? 'true' : 'false'}
                        data-active={activeKey === line.key ? 'true' : 'false'}
                        data-key-unknown={!keyKnown && templateReady ? 'true' : 'false'}
                        data-blank={blankText ? 'true' : 'false'}
                        ref={(node) => {
                          if (node) lineNodes.current.set(line.key, node)
                          else lineNodes.current.delete(line.key)
                        }}
                      >
                        <div className="vwb-line-head">
                          {editable && templateReady ? (
                            <span className="vwb-line-keypick">
                              <select
                                className="vwb-select vwb-select--sm vwb-line-key-select"
                                value={line.key}
                                aria-label={`第 ${index + 1} 行段落键（模板段落）`}
                                onChange={(event) => updateLine(index, { key: event.target.value })}
                              >
                                <option value="">选段落键…</option>
                                {template.scenes.map((scene) => (
                                  <option key={scene.key} value={scene.key}>
                                    {scene.key} {scene.name}
                                  </option>
                                ))}
                                {!keyKnown && line.key !== '' ? (
                                  <option value={line.key}>{line.key}（模板不认）</option>
                                ) : null}
                              </select>
                              {line.key === '' ? (
                                <span className="vwb-line-scene-hint">
                                  {suggested
                                    ? `第 ${index + 1} 段建议 ${suggested.key} ${suggested.name}`
                                    : '还没选段落键'}
                                </span>
                              ) : keyKnown ? null : (
                                <span className="vwb-line-scene-name" data-tone="bad">
                                  模板不认
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="vwb-line-key" title="句子 key">
                              {line.key || '（未选段落）'}
                              {sceneName ? (
                                <span className="vwb-line-scene-name">{sceneName}</span>
                              ) : null}
                            </span>
                          )}
                          {blankText ? (
                            <span className="vwb-line-todo" title="正文还没填，这一行不会进成片">
                              待填
                            </span>
                          ) : null}
                          <span className="vwb-line-stat">
                            {line.silent
                              ? `静音 ${formatSeconds(line.silent)} s · 不计字`
                              : `${chars} 字 · 估 ${formatSeconds(chars / CPS)} s`}
                          </span>
                          {items.length > 0 ? (
                            <span
                              className="vwb-line-flag"
                              data-tone={items.some((item) => item.code === 'banned') ? 'error' : 'warn'}
                              title={items.map((item) => item.message).join('；')}
                            >
                              {items.length} 条提示
                            </span>
                          ) : null}
                          {editable ? (
                            <span className="vwb-line-actions">
                              <label
                                className="vwb-line-silent-toggle"
                                title="标记为静音句（只留停顿/示范，不计字）"
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(line.silent)}
                                  onChange={(event) =>
                                    updateLine(index, {
                                      silent: event.target.checked ? line.silent || 2.5 : null,
                                    })
                                  }
                                />
                                静音
                              </label>
                              {line.silent ? (
                                <input
                                  type="number"
                                  min="0.1"
                                  step="0.5"
                                  className="vwb-input vwb-line-seconds"
                                  value={line.silent ?? ''}
                                  aria-label={`${line.key} 静音秒数`}
                                  onChange={(event) => {
                                    const value = Number(event.target.value)
                                    updateLine(index, {
                                      silent: Number.isFinite(value) && value > 0 ? value : null,
                                    })
                                  }}
                                />
                              ) : null}
                              <button
                                type="button"
                                className="vwb-btn vwb-btn--icon"
                                aria-label={`${line.key} 上移`}
                                title="上移一句"
                                disabled={index === 0}
                                onClick={() => moveLine(index, -1)}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                className="vwb-btn vwb-btn--icon"
                                aria-label={`${line.key} 下移`}
                                title="下移一句"
                                disabled={index === lines.length - 1}
                                onClick={() => moveLine(index, 1)}
                              >
                                ↓
                              </button>
                              <button
                                type="button"
                                className="vwb-btn vwb-btn--icon"
                                aria-label={`删除 ${line.key} 句`}
                                title="删除这一句"
                                onClick={() => removeLine(index)}
                              >
                                <Icon name="close" size={12} />
                              </button>
                            </span>
                          ) : null}
                        </div>

                        {editable ? (
                          <textarea
                            className="vwb-line-input"
                            rows={2}
                            value={line.text}
                            aria-label={`${line.key} 句口播`}
                            placeholder={line.silent ? '静音句可以写画面提示（不计字数）' : '写这一句口播…'}
                            onChange={(event) => updateLine(index, { text: event.target.value })}
                            ref={(node) => {
                              // 按行号存：同一版里可能有多个空段落键的行，用 key 会互相覆盖。
                              if (node) textareaRefs.current.set(index, node)
                              else textareaRefs.current.delete(index)
                            }}
                          />
                        ) : (
                          <p className="vwb-line-readonly">{line.text || '（空句）'}</p>
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}

              {editable && !(viewId && historyView?.loading) ? (
                <button type="button" className="vwb-add-line" onClick={addLine}>
                  <Icon name="plus" size={14} />
                  加一句
                </button>
              ) : null}

              {report ? (
                <div className="vwb-report-card">
                  {report.loading ? (
                    <p className="vwb-muted">正在跑文案自检…</p>
                  ) : report.error ? (
                    <ErrorPanel
                      title="自检没跑成"
                      message={report.error}
                      onRetry={runCheck}
                      retryLabel="重新自检"
                    />
                  ) : (
                    <details className="vwb-report" open={!report.ok}>
                      <summary>
                        文案自检报告 ·{' '}
                        <strong data-verdict={reportVerdict === 'PASS' ? 'ok' : 'bad'}>
                          {reportVerdict}
                        </strong>
                        {reportVerdict === 'FAIL' ? '（展开看哪句要改）' : ''}
                      </summary>
                      <pre className="vwb-report-text">{report.text}</pre>
                      {report.files.length > 0 ? (
                        <p className="vwb-report-files">写出的文件：{report.files.join('、')}</p>
                      ) : null}
                    </details>
                  )}
                </div>
              ) : null}
            </div>

            <aside className="vwb-copy-side">
              <ModelPanel slug={slug} pushToast={pushToast} onApplyProposal={applyProposal} />
              <ProblemList
                problems={problems}
                activeKey={activeKey}
                analyzing={editable && analyzing}
                onJump={focusLine}
              />
              <section className="vwb-panel" aria-label="问题统计">
                <header className="vwb-panel-head">
                  <h3 className="vwb-panel-title">本版概况</h3>
                </header>
                <ul className="vwb-mini-list">
                  <li>
                    <span>禁词</span>
                    <strong data-tone={problemCounts.error > 0 ? 'bad' : 'ok'}>
                      {problemCounts.error} 处
                    </strong>
                  </li>
                  <li>
                    <span>数字 / 长句</span>
                    <strong data-tone={problemCounts.warn > 0 ? 'warn' : 'ok'}>
                      {problemCounts.warn} 条
                    </strong>
                  </li>
                  <li>
                    <span>风格提示</span>
                    <strong>{problemCounts.style} 条</strong>
                  </li>
                  <li>
                    <span>句数</span>
                    <strong>{metrics?.lines ?? draftSpoken} 句口播</strong>
                  </li>
                  {templateReady ? (
                    <li>
                      <span>模板段落</span>
                      <strong data-tone={filledSceneCount > 0 ? 'ok' : 'warn'}>
                        已填 {filledSceneCount} / {template.scenes.length} 段
                      </strong>
                    </li>
                  ) : null}
                </ul>
              </section>
            </aside>
          </div>

          <div className="vwb-actionbar">
            <label className="vwb-version-pick">
              <span className="vwb-version-label">版本</span>
              <select
                className="vwb-select"
                value={versionValue}
                aria-label="切换查看文案版本"
                onChange={(event) => switchVersion(event.target.value)}
                disabled={versions.length === 0}
              >
                {versions.length === 0 ? <option value="">还没有版本</option> : null}
                {versions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id}
                    {item.current ? '（当前）' : ''} · {item.createdAtLabel || '时间未知'} · {item.chars}{' '}
                    字
                    {item.ok ? '' : ' · 有问题'}
                  </option>
                ))}
              </select>
            </label>

            <div className="vwb-actionbar-right">
              <span className="vwb-actionbar-state" role="status" aria-live="polite">
                {dirty ? '有未保存改动' : currentVersionId ? `已保存 ${currentVersionId}` : '未保存'}
              </span>
              <button
                type="button"
                className="vwb-btn"
                onClick={openDiff}
                disabled={!hasPrevious || Boolean(viewId) || Boolean(diff)}
                title={hasPrevious ? '与上一版逐句对比' : '只有一版，没有上一版可对比'}
              >
                与上一版对比
              </button>
              <button
                type="button"
                className="vwb-btn"
                onClick={runCheck}
                disabled={Boolean(report?.loading)}
              >
                {report?.loading ? '自检中…' : '跑文案自检'}
              </button>
              <button
                type="button"
                className="vwb-btn vwb-btn--primary"
                onClick={save}
                disabled={!dirty || saving || !editable}
                title={dirty ? '保存为新版本（旧版保留）' : '没有改动'}
              >
                {saving ? '保存中…' : '保存为新版本'}
              </button>
            </div>
          </div>
        </>
      )}

      <span className="vwb-visually-hidden" aria-live="polite">
        {announce}
      </span>
    </div>
  )
}
