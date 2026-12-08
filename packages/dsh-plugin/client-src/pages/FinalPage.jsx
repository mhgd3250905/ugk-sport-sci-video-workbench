/**
 * 一期 · 成片（契约 §10.1 + §10.2，路由 `#/p/<slug>/final`）
 *
 *  - 顶部四块指标：时长 / 帧数·fps / 响度 LUFS·真峰 / QC 通过数。
 *  - 主区：`<video controls src={final.url}>`；没有成片时是空态 + 「去渲染」（滚到渲染队列）。
 *  - 横幅按 `final.mode` 区分：
 *      placeholder-subtitles → 占位画面提示（深色底 + 逐句字幕，素材到位后换真画面）；
 *      imported-run-video    → 中性信息条（画面来自渲染机 run，音轨是工作台自己的混音），不出现「占位」。
 *  - QC 面板用 QcTable；6 帧抽图用 contactSheetUrl，点开走右栏 openMedia（rel 从 url 的 query 里解）。
 *  - 底部是 RenderQueuePanel：入队渲染 / 混音、轮询队列、取消任务、跑质检。
 *
 * 关于「用导入的真画面渲染」勾选（W6）：Host 的 startRender 只接收 slug，不透传 body.picture，
 * 所以界面上不摆这个勾选（避免点了没效果的假开关）；真画面目前走 CLI `vwb render --picture run`。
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
import { InlineSkeleton } from '../components/Skeleton.jsx'

const PLACEHOLDER_MODE = 'placeholder-subtitles'
const IMPORTED_MODE = 'imported-run-video'

const MODE_LABEL = {
  'placeholder-subtitles': '占位画面（字幕）',
  'imported-run-video': '导入画面（渲染机 run）',
  'rendered-frames': '真实渲帧',
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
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

function FinalPageInner({ slug, pushToast, openMedia }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bundle, setBundle] = useState(null)
  const [videoBroken, setVideoBroken] = useState(false)
  const [sheetBroken, setSheetBroken] = useState(false)
  const queueRef = useRef(null)

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setLoading(true)
      setError('')
      try {
        const next = await api.getFinal(slug)
        setBundle({
          final: next.final && typeof next.final === 'object' ? next.final : { exists: false },
          mix: next.mix && typeof next.mix === 'object' ? next.mix : null,
          qc: next.qc && typeof next.qc === 'object' ? next.qc : { exists: false },
          placeholder: next.placeholder === true,
        })
        setVideoBroken(false)
        setSheetBroken(false)
      } catch (cause) {
        if (silent) pushToast?.(`刷新成片数据失败：${messageOf(cause)}`, 'bad')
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
              <span className="vwb-final-meta-item">
                <span className="vwb-final-meta-key">文件</span>
                <span className="vwb-mono">{final.name || final.file || '—'}</span>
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

          <div ref={queueRef}>
            <RenderQueuePanel
              slug={slug}
              pushToast={pushToast}
              onJobDone={handleJobDone}
              canQc={hasFinal}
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
