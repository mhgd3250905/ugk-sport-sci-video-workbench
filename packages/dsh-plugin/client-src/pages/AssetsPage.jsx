/**
 * 一期 · 素材（契约 §7.3，路由 `#/p/<slug>/assets`）
 *
 *  - 顶部：素材总数与分类计数、版本对账；「缺 M 个素材」红条列 `missing`（可折叠）。
 *  - 网格：每个 `AssetItem` 一张卡——video 用 `<video preload="metadata" muted>`、image 用 `<img>`、
 *    audio 用 `<audio controls>`；卡上显示 id / kind / 大小 KB / `modifiedAtLabel`。
 *  - 空态：说明「素材还没到，去素材单里派单」。
 *  - 媒体走宿主的 /video-workbench/media 字节流；演示数据没有真实文件，加载失败时退化成
 *    「预览不可用」占位（不把浏览器的坏图标留在版面上）。
 *  - W6「导入 run 素材…」：把渲染机 run 里的真画面（video-only.mp4 + 参考成片）**复制**进
 *    项目 assets/run-<lang>/，不动原 run；已导入时页头显示「已导入真画面：宽×高 · fps · 时长 · 帧数」。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import { Field } from '../components/FormField.jsx'
import Icon from '../components/Icons.jsx'
import Modal from '../components/Modal.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'

const KIND_LABEL = { video: '视频', image: '图片', audio: '音频' }

/** run 目录的示例占位值（渲染机上 EP.05 那次 run 的真实路径格式）。 */
const DEFAULT_RUN_DIR = 'F:\\PoseHub-v3\\runs\\20261206_ep05-revisions-c5e396e5'

const RUN_LANGS = [
  { id: 'zh', label: '中文版（zh）' },
  { id: 'en', label: '英文版（en）' },
]

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function formatKb(bytes) {
  const number = Number(bytes)
  if (!Number.isFinite(number) || number <= 0) return '0 KB'
  return `${Math.max(1, Math.round(number / 1024))} KB`
}

/** 单个素材卡：媒体加载失败时换成占位，不把破图标留在网格里。 */
function AssetCard({ item, slug, openMedia }) {
  const [broken, setBroken] = useState(false)
  const kind = KIND_LABEL[item.kind] ?? item.kind ?? '素材'
  const brokenHint = '文件加载失败：可能还没交付，或演示数据里没有真实媒体文件'

  return (
    <li className="vwb-asset-card" data-kind={item.kind ?? 'other'}>
      <div className="vwb-asset-media">
        {broken ? (
          <div
            className="vwb-asset-broken"
            role="img"
            aria-label={`${item.id} 预览不可用`}
            title={brokenHint}
          >
            <Icon name="film" size={20} />
            <span>预览不可用</span>
          </div>
        ) : item.kind === 'video' ? (
          <video
            className="vwb-asset-video"
            src={item.url}
            preload="metadata"
            muted
            playsInline
            aria-label={`${item.id} 视频`}
            title={brokenHint}
            onError={() => setBroken(true)}
          />
        ) : item.kind === 'image' ? (
          <img
            className="vwb-asset-image"
            src={item.url}
            alt={`${item.id} 图片素材`}
            loading="lazy"
            onError={() => setBroken(true)}
          />
        ) : item.kind === 'audio' ? (
          <div className="vwb-asset-audio">
            <Icon name="spark" size={16} />
            <audio
              className="vwb-asset-audio-el"
              src={item.url}
              controls
              preload="none"
              aria-label={`${item.id} 音频`}
              onError={() => setBroken(true)}
            />
          </div>
        ) : (
          <div className="vwb-asset-broken" role="img" aria-label={`${item.id} 类型未知`}>
            <Icon name="alert" size={18} />
            <span>未知类型</span>
          </div>
        )}
      </div>

      <div className="vwb-asset-meta">
        <div className="vwb-asset-title-row">
          <span className="vwb-asset-id vwb-mono" title={item.id}>
            {item.id}
          </span>
          <span className="vwb-badge vwb-badge--dim">{kind}</span>
        </div>
        <div className="vwb-asset-meta-row">
          <span>{formatKb(item.bytes)}</span>
          <span className="vwb-asset-sep" aria-hidden="true">
            ·
          </span>
          <span>{item.modifiedAtLabel || '时间未知'}</span>
        </div>
        <div className="vwb-asset-meta-row vwb-asset-rel" title={item.rel}>
          <span className="vwb-mono">{item.rel || '—'}</span>
        </div>
        <div className="vwb-asset-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() =>
              openMedia?.({
                project: slug,
                rel: item.rel,
                kind: item.kind,
                title: item.id,
              })
            }
            disabled={!item.rel || typeof openMedia !== 'function'}
            aria-label={`在右栏预览 ${item.id}`}
            title="在右栏「媒体预览」里打开这个素材"
          >
            预览
          </button>
        </div>
      </div>
    </li>
  )
}

function AssetsPageInner({ slug, pushToast, openMedia }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [assets, setAssets] = useState(null)
  const [missingOpen, setMissingOpen] = useState(true)
  const [checksOpen, setChecksOpen] = useState(false)
  const loadedRef = useRef(false)

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setLoading(true)
      setError('')
      try {
        const data = await api.getAssets(slug)
        setAssets(data.assets ?? null)
        loadedRef.current = true
      } catch (cause) {
        if (silent) pushToast?.(`刷新素材失败：${messageOf(cause)}`, 'bad')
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

  // ── W6 run 素材导入 ─────────────────────────────────────────────────────
  const [run, setRun] = useState(null)
  const [importOpen, setImportOpen] = useState(false)
  const [runFrom, setRunFrom] = useState('')
  const [runLang, setRunLang] = useState('zh')
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState('')

  const loadRun = useCallback(async () => {
    if (!slug) return null
    try {
      const data = await api.getImportedRun(slug)
      const next = data?.run && typeof data.run === 'object' ? data.run : { exists: false }
      setRun(next)
      return next
    } catch {
      // 读不到 manifest 不该挡素材页主流程：不显示 chip 就够了。
      setRun(null)
      return null
    }
  }, [slug])

  useEffect(() => {
    loadRun()
  }, [loadRun])

  const openImport = useCallback(() => {
    setImportOpen(true)
    setRunFrom('')
    setRunLang('zh')
    setImportError('')
  }, [])

  const closeImport = useCallback(() => {
    if (importing) return
    setImportOpen(false)
    setImportError('')
  }, [importing])

  const submitImport = useCallback(async () => {
    if (!slug || importing) return
    const from = runFrom.trim()
    if (from === '') {
      setImportError('先填 run 目录（渲染机上那一份 run 的绝对路径）。')
      return
    }
    setImporting(true)
    setImportError('')
    try {
      const data = await api.importRunFrom(slug, { from, lang: runLang })
      const next = data?.run && typeof data.run === 'object' ? data.run : null
      if (next) setRun(next)
      setImportOpen(false)
      const copied = Array.isArray(data?.imported?.copied) ? data.imported.copied.length : 0
      pushToast?.(
        `已导入${runLang === 'en' ? '英文' : '中文'}真画面：复制 ${copied} 个文件到 assets/run-${runLang}/。`,
        'ok',
      )
      // 真机是文件写入项目后再扫描；这里重新拉一次素材列表 + manifest。
      await load({ silent: true })
      await loadRun()
    } catch (cause) {
      setImportError(messageOf(cause))
    } finally {
      setImporting(false)
    }
  }, [importing, load, loadRun, pushToast, runFrom, runLang, slug])

  const runMeta = run?.exists === true ? run.sourceMeta ?? null : null
  const runChip = runMeta
    ? `已导入真画面：${[
        runMeta.width && runMeta.height ? `${runMeta.width}×${runMeta.height}` : '',
        runMeta.fps ? `${runMeta.fps}fps` : '',
        Number.isFinite(Number(runMeta.durationSeconds)) && Number(runMeta.durationSeconds) > 0
          ? `${Number(runMeta.durationSeconds).toFixed(1)}s`
          : '',
        Number(runMeta.frames) > 0 ? `${Number(runMeta.frames)} 帧` : '',
      ]
        .filter(Boolean)
        .join(' · ')}`
    : ''

  const items = Array.isArray(assets?.items) ? assets.items : []
  const counts = assets?.counts ?? { video: 0, image: 0, audio: 0 }
  const missing = Array.isArray(assets?.missing) ? assets.missing : []
  const checks = Array.isArray(assets?.checks) ? assets.checks : []
  const found = useMemo(() => checks.filter((check) => check.found).length, [checks])
  const empty = !loading && !error && items.length === 0

  return (
    <div className="vwb-page vwb-assets-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">素材</h2>
          <p className="vwb-page-sub">
            {loading
              ? `正在扫描 ${slug} 的素材目录…`
              : items.length > 0
                ? `素材目录里的媒体文件（stages/asset-spec/<版本>/media、media/、assets/），按分镜对账`
                : '素材还没到：素材单派出去之后，交付的 mp4 / png / wav 会出现在这里。'}
          </p>
          {run?.exists === true ? (
            <p className="vwb-page-sub vwb-run-line">
              <span
                className="vwb-chip vwb-chip--brand"
                title={`源 run：${run.source || '—'}（${run.lang || 'zh'}，导入于 ${run.importedAt || '—'}）`}
              >
                {runChip}
              </span>
              <span className="vwb-run-hint">
                渲染时可换用这份画面：<span className="vwb-mono">vwb render {slug} --picture run</span>
                （工作台界面暂未提供切换开关）。
              </span>
            </p>
          ) : null}
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={openImport}
            disabled={loading}
            aria-label="从渲染机 run 导入真画面素材"
            title="把渲染机 run 里的 video-only.mp4 与参考成片复制进项目 assets/run-<lang>/，不动原 run"
          >
            <Icon name="folder" size={13} />
            导入 run 素材…
          </button>
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={loading}
            aria-label="重新扫描素材"
          >
            <Icon name="refresh" size={13} className={loading ? 'vwb-spin' : ''} />
            重新扫描
          </button>
        </div>
      </div>

      {error ? (
        <ErrorPanel
          title="素材没加载出来"
          message={error}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      ) : loading ? (
        <InlineSkeleton lines={6} />
      ) : empty ? (
        <EmptyState
          icon="inbox"
          title="素材还没到，去素材单里派单"
          text="分镜表里写好的素材 id 就是派单口径：把素材单发给做素材的人（或 3D 机器人），交付的文件放进项目的 media/ 或 assets/ 之后点「重新扫描」。"
          actions={
            <button
              type="button"
              className="vwb-btn vwb-btn--primary"
              onClick={() => load({ silent: true })}
              aria-label="重新扫描素材（素材还没到，扫描一次看有没有新文件）"
            >
              <Icon name="refresh" size={14} />
              重新扫描
            </button>
          }
        />
      ) : (
        <>
          <section className="vwb-metrics" aria-label="素材概况">
            <div className="vwb-metric">
              <span className="vwb-metric-label">素材总数</span>
              <span className="vwb-metric-value">
                <strong>{assets?.total ?? items.length}</strong>
                <span className="vwb-metric-unit">个文件</span>
              </span>
              <span className="vwb-metric-unit">
                视频 {counts.video ?? 0} · 图片 {counts.image ?? 0} · 音频 {counts.audio ?? 0}
              </span>
            </div>
            <div className="vwb-metric">
              <span className="vwb-metric-label">分镜对账</span>
              <span className="vwb-metric-value">
                <strong>
                  {found}/{checks.length}
                </strong>
                <span className="vwb-metric-unit">个素材 id 已到位</span>
              </span>
              <span className="vwb-metric-unit">分镜表 {assets?.storyboardRows ?? 0} 行</span>
            </div>
            <div className="vwb-metric vwb-metric--status">
              <span
                className="vwb-metric-badge"
                data-over={missing.length > 0 ? 'true' : 'false'}
              >
                {missing.length > 0 ? `缺 ${missing.length} 个素材` : '✓ 素材齐了'}
              </span>
              <span className="vwb-metric-analyzing">
                {assets?.ok ? '对账通过' : '有素材没到位'}
              </span>
            </div>
          </section>

          {api.isMockMode() ? (
            <p className="vwb-note-box">
              演示数据里没有真实媒体文件：卡片会显示「预览不可用」占位。正式环境里这些卡片从
              /video-workbench/media 读字节流，视频出首帧、图片直接显示、音频可播。
            </p>
          ) : null}

          {missing.length > 0 ? (
            <div className="vwb-banner vwb-banner--bad" role="status" aria-label="缺失素材">
              <span className="vwb-banner-icon" aria-hidden="true">
                !
              </span>
              <span className="vwb-banner-text">缺 {missing.length} 个素材</span>
              <div className="vwb-banner-list">
                {missingOpen
                  ? missing.map((wanted) => (
                      <span className="vwb-missing-chip" key={wanted}>
                        <span className="vwb-mono">{wanted}</span>
                      </span>
                    ))
                  : null}
              </div>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={() => setMissingOpen((value) => !value)}
                aria-expanded={missingOpen}
                aria-label={missingOpen ? '收起缺失素材列表' : '展开缺失素材列表'}
              >
                {missingOpen ? '收起' : '展开'}
              </button>
            </div>
          ) : null}

          <ul className="vwb-asset-grid" aria-label="素材文件">
            {items.map((item, index) => (
              <AssetCard
                key={`${item.rel || item.id}-${index}`}
                item={item}
                slug={slug}
                openMedia={openMedia}
              />
            ))}
          </ul>

          {checks.length > 0 ? (
            <section className="vwb-panel" aria-label="素材对账明细">
              <header className="vwb-panel-head">
                <h3 className="vwb-panel-title">
                  <Icon name="check" size={13} />
                  素材对账明细
                </h3>
                <button
                  type="button"
                  className="vwb-btn vwb-btn--sm"
                  onClick={() => setChecksOpen((value) => !value)}
                  aria-expanded={checksOpen}
                  aria-label={
                    checksOpen ? '收起素材对账明细' : `展开 ${checks.length} 条素材对账明细`
                  }
                >
                  {checksOpen ? '收起' : `展开 ${checks.length} 条`}
                </button>
              </header>
              <p className="vwb-muted" style={{ fontSize: 12 }}>
                分镜表里写的素材 id → 盘上有没有对应文件。找不到的会出现在上面的红条里。
              </p>
              {checksOpen ? (
                <ul className="vwb-check-list">
                  {checks.map((check) => (
                    <li key={`${check.key}-${check.wanted}`} data-found={check.found ? 'true' : 'false'}>
                      <span className="vwb-mono">{check.key}</span>
                      <span aria-hidden="true">→</span>
                      <span className="vwb-mono">{check.wanted}</span>
                      <span className="vwb-badge vwb-badge--ok" hidden={!check.found}>
                        已找到
                      </span>
                      <span className="vwb-badge vwb-badge--bad" hidden={check.found}>
                        缺
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}
        </>
      )}

      {importOpen ? (
        <Modal
          title="从渲染机 run 导入"
          description="把渲染机已经跑完的那次 run 里的真画面与参考成片复制进这一期；源目录只读，不会被动。"
          onClose={closeImport}
          busy={importing}
          footer={
            <>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={closeImport}
                disabled={importing}
              >
                关闭
              </button>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm vwb-btn--primary"
                onClick={submitImport}
                disabled={importing || runFrom.trim() === ''}
                aria-label={`开始从 run 导入${runLang === 'en' ? '英文' : '中文'}画面素材`}
              >
                {importing ? <Icon name="refresh" size={13} className="vwb-spin" /> : null}
                {importing ? '正在复制…' : '开始导入'}
              </button>
            </>
          }
        >
          <Field
            id="vwb-run-from"
            label="run 目录"
            required
            hint="填渲染机上的绝对路径；占位值是 EP.05 那次 run 的示例，按实际目录改。"
          >
            <input
              id="vwb-run-from"
              className="vwb-input vwb-input--mono"
              type="text"
              value={runFrom}
              onChange={(event) => setRunFrom(event.target.value)}
              placeholder={DEFAULT_RUN_DIR}
              autoComplete="off"
              spellCheck={false}
              disabled={importing}
              data-autofocus
            />
          </Field>

          <Field
            id="vwb-run-lang"
            label="语言"
            hint="复制 run/<lang>/ 那一套：zh = 中文版，en = 英文版。"
          >
            <select
              id="vwb-run-lang"
              className="vwb-select"
              value={runLang}
              onChange={(event) => setRunLang(event.target.value)}
              disabled={importing}
            >
              {RUN_LANGS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          <p className="vwb-note-box">
            只读源目录；会把 video-only.mp4 与参考成片<strong>复制</strong>进项目{' '}
            <span className="vwb-mono">{`assets/run-${runLang}/`}</span>，不动原 run。
            视频文件较大（约 60 MB/个），确认 E 盘有余量。
          </p>

          {run?.exists === true ? (
            <p className="vwb-field-hint">
              这个项目已经导入过（{run.importedAt || '时间未知'}，来源 {run.source || '—'}）。
              再次导入会覆盖 <span className="vwb-mono">{`assets/run-${runLang}.json`}</span>
              ；大小相同的文件会跳过复制。
            </p>
          ) : null}

          {importing ? (
            <p className="vwb-import-progress" role="status">
              <Icon name="refresh" size={13} className="vwb-spin" />
              正在复制…两个视频文件约 120 MB，请稍等
            </p>
          ) : null}

          {importError ? (
            <p className="vwb-dialog-error" role="alert">
              {importError}
            </p>
          ) : null}
        </Modal>
      ) : null}
    </div>
  )
}

export default function AssetsPage(props) {
  return (
    <ErrorBoundary label="素材">
      <AssetsPageInner {...props} />
    </ErrorBoundary>
  )
}
