/**
 * 一期 · 时间线（契约 §7.2，路由 `#/p/<slug>/timeline`）
 *
 *  - 顶部：总长（`totalSeconds` s，同时按 `fps` 换帧数）、段数、issues 数、版本与创建时间。
 *  - 每段一行：左侧 key + 起止秒（两位小数）+ 时长；右侧波形条（`peaks` 画 SVG 竖线）；
 *    静音段画灰斜纹 + 「静音」标签。
 *  - 拖拽：每段右边缘一个 `role="slider"` 的拖拽柄，pointerdown → setPointerCapture →
 *    pointermove 实时改 end，**下一段 start 跟着走、end 不动**（于是两段时长联动、始终首尾相接），
 *    松手置 dirty；最小段长 0.05 s，避免拖成 0。键盘 ←/→ 微调 ±0.05 s。
 *  - 点波形条播放该段音频：rel 由 VoiceDoc 的 url 取；没有就用契约给的
 *    `stages/voice/<version>/voice/zh/<NN>-<key>.wav` 拼；拼不出来就只展示、不播放，并标「先配音」。
 *  - issues 黄条：每条显示 message 与 at 秒，点击滚动定位到对应段并高亮 1.5 s。
 *
 * 保存只发 `{ scenes: [{key,start,end,...}] }`：画面/素材/静音标记必须原样带回去——
 * 服务端 normalizeScenes 会读这些字段，只发 key/start/end 会把整条时间线洗成「缺素材 / 未对齐」。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import Icon from '../components/Icons.jsx'
import Waveform from '../components/Waveform.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'

/** 最小段长（秒）：拖到这个值就停住，绝不拖成 0 或负数。 */
const MIN_SEGMENT_SEC = 0.05
/** 按段拖拽的键盘步长。 */
const KEY_STEP_SEC = 0.05
/** 最后一段往后最多还能拖多少秒（给 aria-valuemax 一个有限上界）。 */
const HARD_EXTEND_SEC = 30

const ISSUE_LABEL = {
  overlap: '重叠',
  zero: '零时长',
  'missing-asset': '缺素材',
  unmapped: '未对齐分镜',
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function round3(value) {
  return Math.round(value * 1000) / 1000
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

/** 时间统一两位小数（契约要求起止秒保留两位）。 */
function formatSeconds(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number.toFixed(2)
}

/** issue.message 形如「hook」与前一段重叠 0.35s，key 就在「」里。 */
function keyOfIssue(issue) {
  const match = /「(.+?)」/.exec(String(issue?.message ?? ''))
  return match ? match[1] : ''
}

function cloneScenes(raw) {
  return (Array.isArray(raw) ? raw : []).map((scene) => ({
    ...scene,
    peaks: Array.isArray(scene?.peaks) ? scene.peaks.slice(0, 240) : [],
  }))
}

/** 把某段的段尾改到 end：下一段 start 整体跟随（它的 end 不变 → 两段时长联动）。 */
function applyBoundary(scenes, index, end) {
  const list = scenes.map((scene) => ({ ...scene }))
  const scene = list[index]
  if (!scene) return scenes
  scene.end = end
  scene.duration = round3(end - scene.start)
  if (index < list.length - 1) {
    const next = list[index + 1]
    next.start = end
    next.duration = round3(next.end - end)
  }
  return list
}

/** 这一段拖拽柄的允许区间（起止秒，已收敛到三位小数）。 */
function boundsOf(scenes, index, hardMax) {
  const scene = scenes[index]
  const minEnd = round3(scene.start + MIN_SEGMENT_SEC)
  if (index < scenes.length - 1) {
    return { minEnd, maxEnd: Math.max(minEnd, round3(scenes[index + 1].end - MIN_SEGMENT_SEC)) }
  }
  return { minEnd, maxEnd: Math.max(minEnd, round3(hardMax)) }
}

/** 从 VoiceLine.url 里取 rel；取不到返回 null。 */
function relFromUrl(url) {
  const raw = String(url ?? '')
  if (raw === '') return null
  try {
    return new URLSearchParams(raw.slice(raw.indexOf('?') + 1)).get('rel')
  } catch {
    return null
  }
}

function TimelinePageInner({ slug, pushToast, openMedia }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [doc, setDoc] = useState(null)
  const [scenes, setScenes] = useState([])
  const [voice, setVoice] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState('')
  const [highlight, setHighlight] = useState('')
  const [playingKey, setPlayingKey] = useState('')
  const [audioError, setAudioError] = useState('')
  const [announce, setAnnounce] = useState('')

  const rowNodes = useRef(new Map())
  const dragRef = useRef(null)
  const audioRef = useRef(null)
  const highlightTimer = useRef(0)
  const hardMaxRef = useRef(90)

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setLoading(true)
      setError('')
      try {
        const [timelineResult, voiceResult] = await Promise.allSettled([
          api.getTimeline(slug, { buckets: 160 }),
          api.getVoice(slug),
        ])
        if (timelineResult.status !== 'fulfilled') throw timelineResult.reason
        const timeline = timelineResult.value?.timeline ?? null
        setDoc(timeline)
        setScenes(cloneScenes(timeline?.scenes))
        setDirty(false)
        setHighlight('')
        setPlayingKey('')
        setAudioError('')
        const total = Number(timeline?.totalSeconds) || 0
        hardMaxRef.current = Math.max(total, MIN_SEGMENT_SEC) + HARD_EXTEND_SEC
        // 读不到配音（还没跑过配音）不影响画时间线，只是没有音频可播。
        setVoice(voiceResult.status === 'fulfilled' ? voiceResult.value?.voice ?? null : null)
      } catch (cause) {
        if (silent) pushToast?.(`刷新时间线失败：${messageOf(cause)}`, 'bad')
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

  useEffect(
    () => () => {
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current)
    },
    [],
  )

  /** key → rel（用 VoiceDoc 的 url；没有 url 的按 NN-key.wav 规律拼）。 */
  const relByKey = useMemo(() => {
    const map = new Map()
    for (const line of voice?.lines ?? []) {
      if (!line || line.silent) continue
      const fromUrl = relFromUrl(line.url)
      const rel =
        fromUrl ??
        (voice?.version
          ? `stages/voice/${voice.version}/voice/zh/${pad2(line.index)}-${line.key}.wav`
          : null)
      if (rel) map.set(line.key, rel)
    }
    return map
  }, [voice])

  const relOf = useCallback(
    (scene) => {
      if (!scene || scene.silent) return null
      const known = relByKey.get(scene.key)
      if (known) return known
      if (!voice?.version) return null
      return `stages/voice/${voice.version}/voice/zh/${pad2(scene.index)}-${scene.key}.wav`
    },
    [relByKey, voice],
  )

  const fps = Number(doc?.fps) > 0 ? Math.round(Number(doc.fps)) : 30
  const issues = Array.isArray(doc?.issues) ? doc.issues : []
  const liveTotal = useMemo(
    () => round3(scenes.reduce((max, scene) => Math.max(max, Number(scene.end) || 0), 0)),
    [scenes],
  )
  const frameCount = Math.round(liveTotal * fps)

  // ── 播放 ────────────────────────────────────────────────────────────────
  const playScene = useCallback(
    (scene) => {
      const rel = relOf(scene)
      const node = audioRef.current
      if (!rel || !node) {
        pushToast?.(scene?.silent ? '静音段没有音频，只画画面。' : '这段还没配音：先点「按配音重建」前那次配音。', 'info')
        return
      }
      const url = api.mediaUrl(slug, rel)
      setAudioError('')
      setPlayingKey(scene.key)
      node.src = url
      const promise = node.play()
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          setPlayingKey('')
          setAudioError(
            `第 ${scene.index} 段（${scene.key}）音频没播起来：可能还没配音，或演示数据没有真实 wav。`,
          )
        })
      }
    },
    [pushToast, relOf, slug],
  )

  // ── 拖拽改边界 ──────────────────────────────────────────────────────────
  const handleDragStart = (index, event) => {
    if (event.button !== 0) return
    const scene = scenes[index]
    if (!scene) return
    const track = event.currentTarget.parentElement?.querySelector('[data-track]')
    const rect = track && typeof track.getBoundingClientRect === 'function' ? track.getBoundingClientRect() : null
    const width = rect && rect.width > 0 ? rect.width : 0
    if (width === 0) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // 极老的浏览器没有 pointer capture：退化成普通拖动（不影响正确性）
    }
    const { minEnd, maxEnd } = boundsOf(scenes, index, hardMaxRef.current)
    dragRef.current = {
      index,
      pointerId: event.pointerId,
      startX: event.clientX,
      width,
      // 整条波形宽度 = 这一段当前的时长：拖多少比例就改多少比例，短段也能拖得动
      span: Math.max(0.2, round3(scene.end - scene.start)),
      startEnd: scene.end,
      minEnd,
      maxEnd,
      lastEnd: scene.end,
    }
  }

  const handleDragMove = (event) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const perPixel = drag.span / Math.max(1, drag.width)
    let end = round3(drag.startEnd + (event.clientX - drag.startX) * perPixel)
    end = round3(Math.min(Math.max(end, drag.minEnd), drag.maxEnd))
    if (end === drag.lastEnd) return
    drag.lastEnd = end
    setScenes((current) => applyBoundary(current, drag.index, end))
    setDirty(true)
  }

  const handleDragEnd = (event) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      /* 已经释放过了 */
    }
    if (drag.lastEnd !== drag.startEnd) {
      setDirty(true)
      setAnnounce(
        `第 ${drag.index + 1} 段段尾改为 ${formatSeconds(drag.lastEnd)} 秒，下一段起点已跟随。`,
      )
    }
  }

  const nudge = (index, delta) => {
    const scene = scenes[index]
    if (!scene) return
    const { minEnd, maxEnd } = boundsOf(scenes, index, hardMaxRef.current)
    const end = round3(Math.min(Math.max(scene.end + delta, minEnd), maxEnd))
    if (end === scene.end) return
    setScenes((current) => applyBoundary(current, index, end))
    setDirty(true)
    setAnnounce(`第 ${index + 1} 段段尾 ${formatSeconds(end)} 秒`)
  }

  const handleKeyDown = (index, event) => {
    const step = event.shiftKey ? KEY_STEP_SEC * 10 : KEY_STEP_SEC
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      nudge(index, -step)
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      nudge(index, step)
    } else if (event.key === 'Home') {
      event.preventDefault()
      const { minEnd } = boundsOf(scenes, index, hardMaxRef.current)
      setScenes((current) => applyBoundary(current, index, minEnd))
      setDirty(true)
    } else if (event.key === 'End') {
      event.preventDefault()
      const { maxEnd } = boundsOf(scenes, index, hardMaxRef.current)
      setScenes((current) => applyBoundary(current, index, maxEnd))
      setDirty(true)
    }
  }

  const focusIssue = useCallback(
    (issue) => {
      const key = keyOfIssue(issue)
      let index = scenes.findIndex((scene) => scene.key === key)
      if (index < 0) {
        const at = Number(issue?.at)
        if (Number.isFinite(at)) {
          index = scenes.findIndex((scene) => at >= scene.start - 1e-6 && at < scene.end + 1e-6)
        }
      }
      if (index < 0) index = 0
      const scene = scenes[index]
      if (!scene) return
      const node = rowNodes.current.get(scene.key)
      if (node && typeof node.scrollIntoView === 'function') {
        node.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
      setHighlight(scene.key)
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current)
      highlightTimer.current = window.setTimeout(() => {
        setHighlight('')
        highlightTimer.current = 0
      }, 1500)
    },
    [scenes],
  )

  // ── 两个写操作：按配音重建 / 保存新版本 ─────────────────────────────────
  const rebuild = async () => {
    if (busy) return
    setBusy('building')
    try {
      const data = await api.buildTimeline(slug)
      const timeline = data?.timeline ?? null
      setDoc(timeline)
      setScenes(cloneScenes(timeline?.scenes))
      setDirty(false)
      const total = Number(timeline?.totalSeconds) || 0
      hardMaxRef.current = Math.max(total, MIN_SEGMENT_SEC) + HARD_EXTEND_SEC
      pushToast?.(
        `已按配音重建为 ${data?.built ?? timeline?.version ?? '新版本'}：${timeline?.scenes?.length ?? 0} 段 / ${formatSeconds(total)} s${
          dirty ? '（本页未保存的拖拽已丢弃）' : ''
        }。`,
        'ok',
      )
    } catch (cause) {
      pushToast?.(`按配音重建失败：${messageOf(cause)}`, 'bad')
    } finally {
      setBusy('')
    }
  }

  const save = async () => {
    if (!dirty || busy) return
    setBusy('saving')
    try {
      // 只改时间的段也要把 silent/text/picture/asset/status 原样带回，否则服务端会当成缺素材/未对齐。
      const payload = scenes.map((scene) => ({
        key: scene.key,
        start: round3(scene.start),
        end: round3(scene.end),
        silent: Boolean(scene.silent),
        text: String(scene.text ?? ''),
        picture: String(scene.picture ?? ''),
        asset: String(scene.asset ?? ''),
        status: String(scene.status ?? 'mapped'),
      }))
      const data = await api.saveTimeline(slug, payload)
      const timeline = data?.timeline ?? null
      setDoc(timeline)
      setScenes(cloneScenes(timeline?.scenes))
      setDirty(false)
      const total = Number(timeline?.totalSeconds) || 0
      hardMaxRef.current = Math.max(total, MIN_SEGMENT_SEC) + HARD_EXTEND_SEC
      pushToast?.(`已保存为 ${timeline?.version ?? '新版本'}：新建版本，旧版没被覆盖。`, 'ok')
    } catch (cause) {
      pushToast?.(`保存时间线失败：${messageOf(cause)}`, 'bad')
    } finally {
      setBusy('')
    }
  }

  const empty = !loading && !error && scenes.length === 0

  return (
    <div className="vwb-page vwb-tl-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">时间线</h2>
          <p className="vwb-page-sub">
            {loading
              ? `正在读取 ${slug} 的时间线…`
              : doc?.version
                ? `当前版本 ${doc.version} · 创建 ${doc.createdAtLabel || '—'} · ${fps} fps`
                : '还没有时间线版本：配音配好之后点「按配音重建」。'}
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={loading || Boolean(busy)}
            aria-label="刷新时间线"
          >
            <Icon name="refresh" size={13} className={loading ? 'vwb-spin' : ''} />
            刷新
          </button>
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={rebuild}
            disabled={loading || Boolean(busy)}
            aria-label="按配音重建时间线"
            title="按当前配音的每句时长重新排一遍（会新建版本；本页未保存的拖拽会丢弃）"
          >
            <Icon name="spark" size={13} />
            {busy === 'building' ? '重建中…' : '按配音重建'}
          </button>
          <button
            type="button"
            className="vwb-btn vwb-btn--primary vwb-btn--sm"
            onClick={save}
            disabled={!dirty || Boolean(busy)}
            aria-label="保存时间线新版本"
            title={dirty ? '保存为新版本（旧版保留）' : '没有改动，先拖一下段尾'}
          >
            {busy === 'saving' ? '保存中…' : '保存新版本'}
          </button>
        </div>
      </div>

      {error ? (
        <ErrorPanel
          title="时间线没加载出来"
          message={error}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      ) : loading ? (
        <InlineSkeleton lines={8} />
      ) : empty ? (
        <EmptyState
          icon="film"
          title="还没有时间线"
          text="时间线按配音的每句时长把画面段排成一条轨。先配好音，再点「按配音重建」，之后可以拖段尾微调节奏。"
          actions={
            <button
              type="button"
              className="vwb-btn vwb-btn--primary"
              onClick={rebuild}
              disabled={Boolean(busy)}
              aria-label="按配音重建时间线（还没有时间线版本）"
            >
              <Icon name="spark" size={14} />
              按配音重建
            </button>
          }
        />
      ) : (
        <>
          <section className="vwb-metrics" aria-label="时间线概况">
            <div className="vwb-metric">
              <span className="vwb-metric-label">总长</span>
              <span className="vwb-metric-value">
                <strong>{formatSeconds(liveTotal)}</strong>
                <span className="vwb-metric-unit">s</span>
              </span>
              <span className="vwb-metric-unit">拖动时实时变</span>
            </div>
            <div className="vwb-metric">
              <span className="vwb-metric-label">帧数</span>
              <span className="vwb-metric-value">
                <strong>{frameCount}</strong>
                <span className="vwb-metric-unit">帧 @ {fps} fps</span>
              </span>
              <span className="vwb-metric-unit">
                {formatSeconds(liveTotal)} s × {fps} fps
              </span>
            </div>
            <div className="vwb-metric">
              <span className="vwb-metric-label">段数</span>
              <span className="vwb-metric-value">
                <strong>{scenes.length}</strong>
                <span className="vwb-metric-unit">段</span>
              </span>
              <span className="vwb-metric-unit">
                {scenes.filter((scene) => scene.silent).length} 段静音
              </span>
            </div>
            <div className="vwb-metric vwb-metric--status">
              <span
                className="vwb-metric-badge"
                data-over={issues.length > 0 ? 'true' : 'false'}
              >
                {issues.length > 0 ? `⚠ ${issues.length} 个问题` : '✓ 没有发现问题'}
              </span>
              <span className="vwb-metric-analyzing">
                {dirty ? '有未保存改动（issues 还是上次保存的）' : doc?.version ? `已保存 ${doc.version}` : '未保存'}
              </span>
            </div>
          </section>

          {dirty ? (
            <div className="vwb-banner" role="status">
              <span className="vwb-banner-icon" aria-hidden="true">
                ✎
              </span>
              <span className="vwb-banner-text">
                有未保存改动：保存会新建一版，旧版保留；下面的 issues 还是上次保存时算的。
              </span>
            </div>
          ) : null}

          {issues.length > 0 ? (
            <div className="vwb-banner" role="status" aria-label="时间线问题">
              <span className="vwb-banner-icon" aria-hidden="true">
                !
              </span>
              <span className="vwb-banner-text">{issues.length} 个问题</span>
              <div className="vwb-banner-list">
                {issues.map((issue, index) => (
                  <button
                    key={`${issue.type}-${issue.at}-${index}`}
                    type="button"
                    className="vwb-banner-link"
                    onClick={() => focusIssue(issue)}
                    aria-label={`定位到 ${ISSUE_LABEL[issue.type] ?? issue.type}：${issue.message}（${formatSeconds(issue.at)} 秒）`}
                    title="点一下跳到对应段并高亮 1.5 秒"
                  >
                    {ISSUE_LABEL[issue.type] ?? issue.type} · {issue.message} ·{' '}
                    {formatSeconds(issue.at)}s
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {audioError ? (
            <div className="vwb-banner" role="alert">
              <span className="vwb-banner-icon" aria-hidden="true">
                !
              </span>
              <span className="vwb-banner-text">{audioError}</span>
            </div>
          ) : null}

          <p className="vwb-tl-hint">
            点波形条播放这一段的音频；拖每段右边的柄改段尾（下一段起点自动跟随）；拖拽柄聚焦后按 ←/→ 微调{' '}
            {KEY_STEP_SEC} s。
          </p>

          <ol className="vwb-tl-list" aria-label="时间线分段">
            {scenes.map((scene, index) => {
              const rel = relOf(scene)
              const { minEnd, maxEnd } = boundsOf(scenes, index, hardMaxRef.current)
              const active = highlight === scene.key
              return (
                <li
                  key={scene.key}
                  className="vwb-tl-row"
                  data-active={active ? 'true' : 'false'}
                  data-silent={scene.silent ? 'true' : 'false'}
                  data-issue={scene.asset === '' || scene.status === 'unmapped' ? 'true' : 'false'}
                  ref={(node) => {
                    if (node) rowNodes.current.set(scene.key, node)
                    else rowNodes.current.delete(scene.key)
                  }}
                >
                  <div className="vwb-tl-row-head">
                    <span className="vwb-tl-index" aria-hidden="true">
                      {pad2(scene.index)}
                    </span>
                    <span className="vwb-chip vwb-mono">{scene.key}</span>
                    <span className="vwb-tl-times">
                      <strong>{formatSeconds(scene.start)}</strong>
                      <span aria-hidden="true"> → </span>
                      <strong>{formatSeconds(scene.end)}</strong>
                      <span className="vwb-tl-unit"> s</span>
                    </span>
                    <span className="vwb-tl-duration">{formatSeconds(scene.duration)} s</span>
                    {scene.silent ? <span className="vwb-badge vwb-badge--dim">静音</span> : null}
                    {scene.asset === '' ? (
                      <span className="vwb-badge vwb-badge--bad">缺素材</span>
                    ) : null}
                    {scene.status === 'unmapped' ? (
                      <span className="vwb-badge vwb-badge--warn">未对齐分镜</span>
                    ) : null}
                    <span className="vwb-tl-row-actions">
                      {playingKey === scene.key ? (
                        <span className="vwb-tl-playing" role="status">
                          <span className="vwb-dot vwb-dot--pulse" aria-hidden="true" />
                          播放中
                        </span>
                      ) : null}
                      {rel ? (
                        <button
                          type="button"
                          className="vwb-btn vwb-btn--sm"
                          onClick={() =>
                            openMedia?.({
                              project: slug,
                              rel,
                              kind: 'audio',
                              title: `第 ${scene.index} 段 · ${scene.key}`,
                            })
                          }
                          disabled={typeof openMedia !== 'function'}
                          aria-label={`在右栏预览第 ${scene.index} 段音频`}
                          title="在右栏「媒体预览」里打开这段音频"
                        >
                          预览
                        </button>
                      ) : (
                        <span className="vwb-tl-noplay">先配音</span>
                      )}
                    </span>
                  </div>

                  <div className="vwb-tl-trackwrap">
                    <button
                      type="button"
                      className="vwb-tl-track"
                      data-track=""
                      onClick={() => playScene(scene)}
                      disabled={!rel}
                      aria-label={
                        rel
                          ? `播放第 ${scene.index} 段（${scene.key}）音频`
                          : `第 ${scene.index} 段（${scene.key}）还没有音频，先配音`
                      }
                      title={rel ? '点一下播放这段音频' : '还没有音频：先配音'}
                    >
                      <Waveform
                        peaks={scene.peaks}
                        silent={scene.silent}
                        title={`${scene.key} 波形`}
                      />
                    </button>
                    <span
                      role="slider"
                      tabIndex={0}
                      className="vwb-tl-handle"
                      aria-label={`第 ${index + 1} 段（${scene.key}）的段尾，单位秒`}
                      aria-valuemin={minEnd}
                      aria-valuemax={maxEnd}
                      aria-valuenow={Number(formatSeconds(scene.end))}
                      aria-valuetext={`${formatSeconds(scene.end)} 秒`}
                      title={`拖动改段尾；←/→ 微调 ${KEY_STEP_SEC} s（Shift 加大步长），下一段起点自动跟随`}
                      onPointerDown={(event) => handleDragStart(index, event)}
                      onPointerMove={handleDragMove}
                      onPointerUp={handleDragEnd}
                      onPointerCancel={handleDragEnd}
                      onLostPointerCapture={() => {
                        dragRef.current = null
                      }}
                      onKeyDown={(event) => handleKeyDown(index, event)}
                    >
                      <span className="vwb-tl-handle-grip" aria-hidden="true" />
                    </span>
                  </div>

                  {scene.picture ? <p className="vwb-tl-picture">{scene.picture}</p> : null}
                </li>
              )
            })}
          </ol>

          <div className="vwb-actionbar">
            <span className="vwb-actionbar-state" role="status" aria-live="polite">
              {dirty
                ? `总长改成了 ${formatSeconds(liveTotal)} s（${frameCount} 帧）：保存后才会落成新版本。`
                : doc?.version
                  ? `已保存 ${doc.version}：拖动段尾后记得保存新版本。`
                  : '还没保存过。'}
            </span>
            <div className="vwb-actionbar-right">
              <button
                type="button"
                className="vwb-btn vwb-btn--primary"
                onClick={save}
                disabled={!dirty || Boolean(busy)}
                aria-label="保存时间线新版本"
              >
                {busy === 'saving' ? '保存中…' : '保存新版本'}
              </button>
            </div>
          </div>
        </>
      )}

      <audio
        ref={audioRef}
        className="vwb-tl-audio"
        preload="none"
        aria-hidden="true"
        onEnded={() => setPlayingKey('')}
        onError={() => {
          setPlayingKey('')
          setAudioError('音频加载失败：可能还没配音，或演示数据没有真实 wav 文件。')
        }}
      />

      <span className="vwb-visually-hidden" aria-live="polite">
        {announce}
      </span>
    </div>
  )
}

export default function TimelinePage(props) {
  return (
    <ErrorBoundary label="时间线">
      <TimelinePageInner {...props} />
    </ErrorBoundary>
  )
}
