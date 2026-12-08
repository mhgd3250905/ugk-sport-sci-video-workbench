/**
 * 一期 · 素材（契约 §7.3 + §13，路由 `#/p/<slug>/assets`）
 *
 *  - 顶部：素材总数与分类计数、版本对账；「缺 M 个素材」红条列 `missing`（可折叠）。
 *  - 网格：每个 `AssetItem` 一张卡——video 用 `<video preload="metadata" muted>`、image 用 `<img>`、
 *    audio 用 `<audio controls>`；卡上显示 id / kind / 大小 KB / `modifiedAtLabel`。
 *  - 空态：说明「素材还没到，去素材单里派单」。
 *  - 媒体走宿主的 /video-workbench/media 字节流；演示数据没有真实文件，加载失败时退化成
 *    「预览不可用」占位（不把浏览器的坏图标留在版面上）。
 *  - W6「导入 run 素材…」：把渲染机 run 里的真画面（video-only.mp4 + 参考成片）**复制**进
 *    项目 assets/run-<lang>/，不动原 run；已导入时页头显示「已导入真画面：宽×高 · fps · 时长 · 帧数」。
 *  - **W8 素材单（P0-2）**：页头三个入口「生成素材单 / 记录样帧已看 / 通过素材单」。
 *    素材单状态条显示版本 + 样帧谁在什么时候看过（没看过就写明 approve 会被 core 拦住）；
 *    生成后展示 `spec.counts`（要 N 条 / 缺 M 条）与缺失清单（可折叠）。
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

/** 样帧查看记录：必须写真实操作者，不预设具体人（Hark 2026-12-08 更正）。 */
const DEFAULT_REVIEWER = ''

/** 从渲染机导入 RGB-alpha 素材的默认值（Hark 给的 EP.05 交付口径）。 */
const DEFAULT_ASSETS_REPO = 'E:\\AII-3D\\3D-Pose-Hub'
const DEFAULT_ASSETS_REF = 'fd841453'
const DEFAULT_ASSETS_DIR = 'deliver/ep05-wrist'
const SLOT_ALIAS_PLACEHOLDER =
  'hook-handstand=intro-handstand-A,hook-freeze=intro-sanjiaocheng-A,hook-flare=intro-thomas-A'

const RUN_LANGS = [
  { id: 'zh', label: '中文版（zh）' },
  { id: 'en', label: '英文版（en）' },
]

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

/** 样帧查看时间：接口给 `2026-12-08 14:20:05 +08:00`，状态条只显示到分钟。 */
function shortStamp(value) {
  const text = String(value ?? '')
  const match = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2})/.exec(text)
  return match ? match[1] : text || '—'
}

/** `a, b`（也认中文逗号 / 空格 / 换行）→ ['a','b']。 */
function parseIdList(text) {
  return String(text ?? '')
    .split(/[\s,，、]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

/** `slot=id, slot2=id2` → { slot: 'id' }；格式不对直接抛中文错误（不静默丢掉）。 */
function parseSlotAliases(text) {
  const raw = String(text ?? '').trim()
  if (raw === '') return {}
  const aliases = {}
  const parts = raw.split(/[\s,，;；\n]+/).map((item) => item.trim()).filter(Boolean)
  for (const part of parts) {
    const match = /^([^=＝\s]+)\s*[=＝]\s*([^=＝\s]+)$/.exec(part)
    if (!match) {
      throw new Error(`slot 别名格式不对：「${part}」，要写成 slot=id（例如 ${SLOT_ALIAS_PLACEHOLDER.split(',')[0]}）。`)
    }
    aliases[match[1]] = match[2]
  }
  return aliases
}

/** box 是 0..1 的 [x0,y0,x1,y1]；显示成 `0.128, 0.052, 0.861, 0.938`。 */
function formatBox(box) {
  if (!Array.isArray(box) || box.length < 4) return '—'
  return box
    .slice(0, 4)
    .map((value) => {
      const number = Number(value)
      return Number.isFinite(number) ? number.toFixed(3) : '—'
    })
    .join(', ')
}

/** 字节 → MB（1 位小数）：素材目录体积用。 */
function formatMb(bytes) {
  const number = Number(bytes)
  if (!Number.isFinite(number) || number <= 0) return '0 MB'
  return `${(number / 1024 / 1024).toFixed(1)} MB`
}

/** RGB-alpha 导入结果的表格（report 与 GET 的 actions 共用同一套列）。 */
function PoseClipTable({ rows, showKp = false }) {
  if (!Array.isArray(rows) || rows.length === 0) return null
  return (
    <div className="vwb-pose-table-wrap">
      <table className="vwb-pose-table">
        <thead>
          <tr>
            <th scope="col">id</th>
            <th scope="col">frames</th>
            <th scope="col">fps</th>
            <th scope="col">step</th>
            <th scope="col">box (x0,y0,x1,y1)</th>
            {showKp ? <th scope="col">kp</th> : null}
            {showKp ? <th scope="col">revision</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="vwb-mono">
                {row.id}
                {row.slotOf ? <span className="vwb-pose-slot">← {row.slotOf}</span> : null}
              </th>
              <td>{row.frames ?? '—'}</td>
              <td>{row.fps ?? '—'}</td>
              <td>{row.step ?? '—'}</td>
              <td className="vwb-mono">{formatBox(row.box)}</td>
              {showKp ? (
                <td>{row.kp ? `${row.kp.joints} 关节 / ${row.kp.frames} 帧` : '—'}</td>
              ) : null}
              {showKp ? <td className="vwb-mono">{row.revision || '—'}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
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

  // ── W8 素材单（04）：版本 / 样帧查看记录 / spec 计数 ─────────────────────
  const [specDoc, setSpecDoc] = useState(null)
  const [specLoading, setSpecLoading] = useState(true)
  const [specError, setSpecError] = useState('')
  const [specBusy, setSpecBusy] = useState('')
  const [specMissingOpen, setSpecMissingOpen] = useState(false)
  const [assetStage, setAssetStage] = useState(null)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewBy, setReviewBy] = useState(DEFAULT_REVIEWER)
  const [reviewNote, setReviewNote] = useState('')
  const [reviewBusy, setReviewBusy] = useState(false)
  const [reviewError, setReviewError] = useState('')

  const loadSpec = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return
      if (!silent) setSpecLoading(true)
      try {
        const data = await api.getAssetSpec(slug)
        setSpecDoc({
          version: data?.version ?? null,
          review: data?.review && typeof data.review === 'object' ? data.review : null,
          spec: data?.spec && typeof data.spec === 'object' ? data.spec : null,
        })
        setSpecError('')
      } catch (cause) {
        if (silent) pushToast?.(`刷新素材单失败：${messageOf(cause)}`, 'bad')
        else setSpecError(messageOf(cause))
      } finally {
        if (!silent) setSpecLoading(false)
      }
    },
    [pushToast, slug],
  )

  /** 素材单阶段状态（approve 要 state !== todo；已 done 就不再给「通过」）。 */
  const loadAssetStage = useCallback(async () => {
    if (!slug) return
    try {
      const data = await api.getProject(slug)
      const stages = Array.isArray(data?.project?.stages) ? data.project.stages : []
      setAssetStage(stages.find((stage) => stage.id === 'asset-spec') ?? null)
    } catch {
      setAssetStage(null)
    }
  }, [slug])

  useEffect(() => {
    loadSpec()
    loadAssetStage()
  }, [loadAssetStage, loadSpec])

  const specVersion = specDoc?.version ?? null
  const specReview = specDoc?.review ?? null
  const specCounts = specDoc?.spec?.counts ?? null
  const specMissing = Array.isArray(specDoc?.spec?.missing) ? specDoc.spec.missing : []
  const specApproved = assetStage?.state === 'done'

  const generateSpec = useCallback(async () => {
    if (!slug || specBusy) return
    setSpecBusy('generate')
    setSpecError('')
    try {
      const data = await api.generateAssetSpec(slug)
      setSpecDoc({
        version: data?.version ?? null,
        review: data?.review && typeof data.review === 'object' ? data.review : null,
        spec: data?.spec && typeof data.spec === 'object' ? data.spec : null,
      })
      setSpecMissingOpen(false)
      pushToast?.(
        `素材单已生成：${data?.version ?? '新版本'}（要 ${
          data?.spec?.counts?.total ?? 0
        } 条 / 缺 ${data?.spec?.counts?.missing ?? 0} 条），已进「待开哥确认」。`,
        'ok',
      )
      await Promise.all([loadAssetStage(), load({ silent: true })])
    } catch (cause) {
      const message = messageOf(cause)
      setSpecError(`生成素材单失败：${message}`)
      pushToast?.(`生成素材单失败：${message}`, 'bad')
    } finally {
      setSpecBusy('')
    }
  }, [load, loadAssetStage, pushToast, slug, specBusy])

  const openReview = useCallback(() => {
    setReviewOpen(true)
    setReviewBy(DEFAULT_REVIEWER)
    setReviewNote('')
    setReviewError('')
  }, [])

  const closeReview = useCallback(() => {
    if (reviewBusy) return
    setReviewOpen(false)
    setReviewError('')
  }, [reviewBusy])

  const submitReview = useCallback(async () => {
    if (!slug || reviewBusy) return
    const by = reviewBy.trim()
    if (by === '') {
      setReviewError('写清是谁看的样帧（默认「开哥」）。')
      return
    }
    setReviewBusy(true)
    setReviewError('')
    try {
      const data = await api.recordSampleReview(slug, { by, note: reviewNote })
      const review = data?.review && typeof data.review === 'object' ? data.review : null
      setSpecDoc((current) => (current ? { ...current, review } : current))
      setReviewOpen(false)
      pushToast?.(`已记录：样帧看过（${review?.by ?? by}）。现在可以「通过素材单」了。`, 'ok')
      await loadAssetStage()
    } catch (cause) {
      setReviewError(messageOf(cause))
    } finally {
      setReviewBusy(false)
    }
  }, [loadAssetStage, pushToast, reviewBusy, reviewBy, reviewNote, slug])

  const approveSpec = useCallback(async () => {
    if (!slug || specBusy) return
    if (!specReview) {
      pushToast?.('样帧还没人看过：先点「记录样帧已看」，approve 会被 core 拦住。', 'warn')
      return
    }
    setSpecBusy('approve')
    setSpecError('')
    try {
      await api.approveStage(slug, 'asset-spec')
      pushToast?.(`通过素材单 ${specVersion ?? ''}：阶段进入「已定」。`, 'ok')
      await Promise.all([loadAssetStage(), loadSpec({ silent: true }), load({ silent: true })])
    } catch (cause) {
      const message = messageOf(cause)
      setSpecError(`通过素材单失败：${message}`)
      pushToast?.(`通过素材单失败：${message}`, 'bad')
    } finally {
      setSpecBusy('')
    }
  }, [load, loadAssetStage, loadSpec, pushToast, slug, specBusy, specReview, specVersion])

  // ── W8：从渲染机导入 RGB-alpha 素材（04/05 正式入口）────────────────────
  const [poseInfo, setPoseInfo] = useState(null)
  const [poseTableOpen, setPoseTableOpen] = useState(false)
  const [poseFormOpen, setPoseFormOpen] = useState(false)
  const [poseBusy, setPoseBusy] = useState(false)
  const [poseError, setPoseError] = useState('')
  const [poseReport, setPoseReport] = useState(null)
  const [poseRepo, setPoseRepo] = useState(DEFAULT_ASSETS_REPO)
  const [poseRef, setPoseRef] = useState(DEFAULT_ASSETS_REF)
  const [poseDir, setPoseDir] = useState(DEFAULT_ASSETS_DIR)
  const [poseIds, setPoseIds] = useState('')
  const [poseSlotAliases, setPoseSlotAliases] = useState('')
  const poseLockRef = useRef(false)

  const loadPoseInfo = useCallback(async () => {
    if (!slug) return
    try {
      const data = await api.getImportedAssets(slug)
      setPoseInfo({
        assetsDir: data?.assetsDir ?? '',
        exists: data?.exists === true,
        ids: Array.isArray(data?.ids) ? data.ids : [],
        actions: data?.actions && typeof data.actions === 'object' ? data.actions : {},
      })
    } catch {
      setPoseInfo(null)
    }
  }, [slug])

  useEffect(() => {
    loadPoseInfo()
  }, [loadPoseInfo])

  // pose.json 里 slot 条目也占一条 action（带 slotOf）；「N 个 clip」只数真交付，slot 单独提。
  const poseClipIds = useMemo(
    () =>
      (poseInfo?.ids ?? []).filter(
        (id) => !(poseInfo?.actions?.[id] && poseInfo.actions[id].slotOf),
      ),
    [poseInfo],
  )
  const poseSlotCount = (poseInfo?.ids?.length ?? 0) - poseClipIds.length
  const poseStateLabel = !poseInfo
    ? '读取中…'
    : poseInfo.exists
      ? `已导入 ${poseClipIds.length} 个 clip${poseSlotCount > 0 ? ` · ${poseSlotCount} 个 slot` : ''}`
      : '还没导入过'

  const submitPoseImport = useCallback(async () => {
    if (!slug || poseLockRef.current) return
    let ids = []
    let slotAliases = {}
    try {
      ids = parseIdList(poseIds)
      slotAliases = parseSlotAliases(poseSlotAliases)
    } catch (cause) {
      setPoseError(messageOf(cause))
      return
    }
    poseLockRef.current = true
    setPoseBusy(true)
    setPoseError('')
    try {
      const data = await api.importAssetsFrom(slug, {
        repo: poseRepo,
        ref: poseRef,
        dir: poseDir,
        ids,
        slotAliases,
      })
      const report = data?.report && typeof data.report === 'object' ? data.report : null
      setPoseReport(report)
      setPoseTableOpen(true)
      const clips = Array.isArray(report?.clips) ? report.clips.length : 0
      pushToast?.(
        `素材导入完成：${clips} 个 clip${report?.bytes ? `（${formatMb(report.bytes)}）` : ''}，已写 assets/pose/。`,
        'ok',
      )
      await Promise.all([loadPoseInfo(), load({ silent: true })])
    } catch (cause) {
      const message = messageOf(cause)
      setPoseError(`素材导入失败：${message}`)
      pushToast?.(`素材导入失败：${message}`, 'bad')
    } finally {
      poseLockRef.current = false
      setPoseBusy(false)
    }
  }, [load, loadPoseInfo, poseDir, poseIds, poseRef, poseRepo, poseSlotAliases, pushToast, slug])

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
            className="vwb-btn vwb-btn--sm vwb-btn--primary"
            onClick={generateSpec}
            disabled={specLoading || Boolean(specBusy)}
            aria-label="生成素材单（POST asset-spec，进「待开哥确认」）"
            title="按分镜 + 素材对账生成素材单，写进 stages/asset-spec/<版本>/，状态变「待开哥确认」"
          >
            {specBusy === 'generate' ? (
              <Icon name="refresh" size={13} className="vwb-spin" />
            ) : (
              <Icon name="spark" size={13} />
            )}
            {specBusy === 'generate' ? '生成中…' : '生成素材单'}
          </button>
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={openReview}
            disabled={!specVersion || Boolean(specBusy) || specReview !== null}
            aria-label="记录样帧已看（POST review-samples）"
            title={
              !specVersion
                ? '还没有素材单版本：先生成素材单，样帧才有东西可看'
                : specReview
                  ? `已经记录过：${specReview.by} / ${shortStamp(specReview.at)}`
                  : '记录「谁看过样帧」——approve 之前必须有这条记录'
            }
          >
            <Icon name="check" size={13} />
            {specReview ? '样帧已记录' : '记录样帧已看'}
          </button>
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={approveSpec}
            disabled={specLoading || Boolean(specBusy) || !specReview || !specVersion || specApproved}
            aria-label="通过素材单（approve asset-spec）"
            title={
              specApproved
                ? '素材单已经通过了（阶段已定）'
                : !specVersion
                  ? '还没有素材单：先点「生成素材单」'
                  : !specReview
                    ? '样帧还没人看过：先点「记录样帧已看」，否则 approve 会被 core 拦住'
                    : 'approve 素材单：阶段进「已定」，后面的 05 / 08 / 09 才能继续'
            }
          >
            {specBusy === 'approve' ? (
              <Icon name="refresh" size={13} className="vwb-spin" />
            ) : (
              <Icon name="shield" size={13} />
            )}
            {specApproved ? '素材单已通过' : '通过素材单'}
          </button>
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

      <section className="vwb-spec-bar" aria-label="素材单状态">
        <div className="vwb-spec-bar-main">
          {specLoading ? (
            <span className="vwb-spec-loading">
              <Icon name="refresh" size={12} className="vwb-spin" />
              正在读素材单…
            </span>
          ) : (
            <>
              <span className="vwb-spec-version">
                {specVersion ? `素材单 ${specVersion}` : '还没有素材单'}
              </span>
              {specReview ? (
                <span className="vwb-spec-review" data-state="seen">
                  <Icon name="check" size={12} />
                  样帧看过：{specReview.by || '—'} / {shortStamp(specReview.at)}
                  {String(specReview.note ?? '').trim() !== ''
                    ? ` / ${specReview.note}`
                    : ''}
                </span>
              ) : specVersion ? (
                <span className="vwb-spec-review" data-state="missing">
                  <Icon name="alert" size={12} />
                  样帧还没人看过，approve 会被拦（先点「记录样帧已看」）
                </span>
              ) : (
                <span className="vwb-spec-review" data-state="empty">
                  点「生成素材单」把分镜里的素材需求派出去，再记录样帧、通过。
                </span>
              )}
              {assetStage ? (
                <span
                  className={`vwb-badge ${
                    assetStage.state === 'done' ? 'vwb-badge--ok' : 'vwb-badge--warn'
                  }`}
                  title={assetStage.note || ''}
                >
                  {assetStage.stateLabel ?? assetStage.state}
                </span>
              ) : null}
            </>
          )}
        </div>

        {specCounts ? (
          <div className="vwb-spec-counts" aria-label="素材单计数">
            <span>要 {specCounts.total ?? 0} 条</span>
            <span>已就绪 {specCounts.ready ?? 0} 条</span>
            <span data-over={(specCounts.missing ?? 0) > 0 ? 'true' : 'false'}>
              {(specCounts.missing ?? 0) > 0 ? `缺 ${specCounts.missing} 条` : '✓ 齐了'}
            </span>
            {specMissing.length > 0 ? (
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={() => setSpecMissingOpen((value) => !value)}
                aria-expanded={specMissingOpen}
                aria-label={specMissingOpen ? '收起素材单缺失清单' : '展开素材单缺失清单'}
              >
                {specMissingOpen ? '收起清单' : `缺的 ${specMissing.length} 条`}
              </button>
            ) : null}
          </div>
        ) : null}

        {specMissingOpen && specMissing.length > 0 ? (
          <ul className="vwb-spec-missing" aria-label="素材单缺失清单">
            {specMissing.map((wanted) => (
              <li key={wanted}>
                <span className="vwb-mono">{wanted}</span>
                <span className="vwb-spec-missing-tag">待 Pose-Hub 出片</span>
              </li>
            ))}
          </ul>
        ) : null}

        {specError ? (
          <p className="vwb-queue-error" role="alert">
            {specError}
          </p>
        ) : null}
      </section>

      <section className="vwb-pose" aria-label="从渲染机导入素材">
        <div className="vwb-pose-head">
          <h3 className="vwb-pose-title">
            <Icon name="folder" size={13} />
            从渲染机导入素材（RGB-alpha 交付）
          </h3>
          <span className="vwb-pose-state" data-exists={poseInfo?.exists ? 'true' : 'false'}>
            {poseStateLabel}
          </span>
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => setPoseFormOpen((value) => !value)}
            aria-expanded={poseFormOpen}
            aria-label={poseFormOpen ? '收起素材导入表单' : '展开素材导入表单'}
          >
            {poseFormOpen ? '收起表单' : '从渲染机导入…'}
          </button>
        </div>

        <p className="vwb-pose-hint">
          这是看板 <strong>04 / 05</strong> 的正式入口：从渲染机的 git 交付里取出 RGB-alpha
          mp4，转成 <span className="vwb-mono">assets/pose/&lt;id&gt;/NNN.webp</span> +{' '}
          <span className="vwb-mono">pose.json</span>（fps 15、step 2、640px WebP q88）；
          清单里的 sha256 校验不过会直接报错停下，不会写出半套素材。
        </p>

        {poseInfo?.exists ? (
          <div className="vwb-pose-target">
            <span>
              目标目录 <span className="vwb-mono">{poseInfo.assetsDir || '—'}</span>
            </span>
            {poseReport ? null : (
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={() => setPoseTableOpen((value) => !value)}
                aria-expanded={poseTableOpen}
                aria-label={poseTableOpen ? '收起已导入素材表格' : '展开已导入素材表格'}
              >
                {poseTableOpen ? '收起表格' : `展开 ${poseInfo.ids.length} 个 clip`}
              </button>
            )}
          </div>
        ) : null}

        {poseFormOpen || !poseInfo?.exists ? (
          <>
            <div className="vwb-pose-form">
              <Field id="vwb-pose-repo" label="仓库路径" required hint="渲染机上的 3D-Pose-Hub 仓库；只读 git show。">
                <input
                  id="vwb-pose-repo"
                  className="vwb-input vwb-input--mono"
                  type="text"
                  value={poseRepo}
                  onChange={(event) => setPoseRepo(event.target.value)}
                  placeholder={DEFAULT_ASSETS_REPO}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={poseBusy}
                />
              </Field>
              <Field id="vwb-pose-ref" label="ref" required hint="分支 / tag / commit。">
                <input
                  id="vwb-pose-ref"
                  className="vwb-input vwb-input--mono"
                  type="text"
                  value={poseRef}
                  onChange={(event) => setPoseRef(event.target.value)}
                  placeholder={DEFAULT_ASSETS_REF}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={poseBusy}
                />
              </Field>
              <Field id="vwb-pose-dir" label="交付目录" required hint="仓库里的交付目录（含 index.json）。">
                <input
                  id="vwb-pose-dir"
                  className="vwb-input vwb-input--mono"
                  type="text"
                  value={poseDir}
                  onChange={(event) => setPoseDir(event.target.value)}
                  placeholder={DEFAULT_ASSETS_DIR}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={poseBusy}
                />
              </Field>
              <Field id="vwb-pose-ids" label="只导入这些 id（可选）" hint="逗号分隔；留空=清单里全部。">
                <input
                  id="vwb-pose-ids"
                  className="vwb-input vwb-input--mono"
                  type="text"
                  value={poseIds}
                  onChange={(event) => setPoseIds(event.target.value)}
                  placeholder="intro-handstand-A,intro-thomas-A"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={poseBusy}
                />
              </Field>
              <Field
                id="vwb-pose-slots"
                label="slot 别名（可选）"
                hint="格式 slot=id：把一个交付 clip 挂到分镜里的 slot 名上。"
              >
                <input
                  id="vwb-pose-slots"
                  className="vwb-input vwb-input--mono"
                  type="text"
                  value={poseSlotAliases}
                  onChange={(event) => setPoseSlotAliases(event.target.value)}
                  placeholder={SLOT_ALIAS_PLACEHOLDER}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={poseBusy}
                />
              </Field>
            </div>

            <div className="vwb-pose-actions">
              <button
                type="button"
                className="vwb-btn vwb-btn--primary"
                onClick={submitPoseImport}
                disabled={poseBusy}
                aria-label="开始从渲染机导入素材（POST import-assets）"
                title="一次导入 30–60 秒：转 WebP 序列、算 alpha 外框、校验 sha256"
              >
                {poseBusy ? <Icon name="refresh" size={13} className="vwb-spin" /> : <Icon name="folder" size={13} />}
                {poseBusy ? '导入中…' : '开始导入'}
              </button>
              {poseBusy ? (
                <span className="vwb-pose-progress" role="status">
                  正在导入：真机 30–60 s（转 WebP + 算 box + 校验 sha256），别刷新页面
                </span>
              ) : null}
            </div>
          </>
        ) : null}

        {poseError ? (
          <p className="vwb-queue-error" role="alert">
            {poseError}
          </p>
        ) : null}

        {poseReport ? (
          <div className="vwb-pose-report">
            <div className="vwb-pose-report-head">
              <span>
                导入报告 · {Array.isArray(poseReport.clips) ? poseReport.clips.length : 0} 个 clip ·{' '}
                {formatMb(poseReport.bytes)}
              </span>
              <span className="vwb-mono">{poseReport.createdAt || '—'}</span>
            </div>
            <p className="vwb-pose-source">
              来源 <span className="vwb-mono">{poseReport.source || '—'}</span>
            </p>
            <PoseClipTable rows={poseReport.clips} showKp />
          </div>
        ) : null}

        {poseInfo?.exists && poseTableOpen && !poseReport ? (
          <PoseClipTable
            rows={poseInfo.ids.map((id) => ({
              id,
              ...(poseInfo.actions?.[id] && typeof poseInfo.actions[id] === 'object'
                ? poseInfo.actions[id]
                : {}),
            }))}
          />
        ) : null}
      </section>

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

      {reviewOpen ? (
        <Modal
          title="记录「样帧已看」"
          description="素材单 approve 之前，core 要求有一条「谁在什么时候看过样帧」的记录；写进当前素材单版本的 sample-review.json。"
          onClose={closeReview}
          busy={reviewBusy}
          footer={
            <>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={closeReview}
                disabled={reviewBusy}
              >
                取消
              </button>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm vwb-btn--primary"
                onClick={submitReview}
                disabled={reviewBusy || reviewBy.trim() === ''}
                aria-label="保存样帧查看记录"
              >
                {reviewBusy ? <Icon name="refresh" size={13} className="vwb-spin" /> : null}
                {reviewBusy ? '记录中…' : '记录'}
              </button>
            </>
          }
        >
          <Field
            id="vwb-review-by"
            label="谁看的"
            required
            hint="写谁真正看了样帧（默认空、必填）。审核记录不能替别人签；approve 时 core 会认这条记录。"
          >
            <input
              id="vwb-review-by"
              className="vwb-input"
              type="text"
              value={reviewBy}
              onChange={(event) => setReviewBy(event.target.value)}
              placeholder="写你的名字（真实看样帧的人）"
              autoComplete="off"
              disabled={reviewBusy}
              data-autofocus
            />
          </Field>

          <Field
            id="vwb-review-note"
            label="备注（可选）"
            hint="例如「内旋那帧手腕角度清楚，外旋补一个顶视角」。"
          >
            <input
              id="vwb-review-note"
              className="vwb-input"
              type="text"
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="样帧看下来的结论/要改的点"
              autoComplete="off"
              disabled={reviewBusy}
            />
          </Field>

          <p className="vwb-note-box">
            记录写进 <span className="vwb-mono">{`stages/asset-spec/${specVersion ?? '…'}/sample-review.json`}</span>
            ；之后「通过素材单」才会被 core 放行。
          </p>

          {reviewError ? (
            <p className="vwb-dialog-error" role="alert">
              {reviewError}
            </p>
          ) : null}
        </Modal>
      ) : null}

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
