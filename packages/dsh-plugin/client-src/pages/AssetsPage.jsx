/**
 * 一期 · 素材（契约 §7.3，路由 `#/p/<slug>/assets`）
 *
 *  - 顶部：素材总数与分类计数、版本对账；「缺 M 个素材」红条列 `missing`（可折叠）。
 *  - 网格：每个 `AssetItem` 一张卡——video 用 `<video preload="metadata" muted>`、image 用 `<img>`、
 *    audio 用 `<audio controls>`；卡上显示 id / kind / 大小 KB / `modifiedAtLabel`。
 *  - 空态：说明「素材还没到，去素材单里派单」。
 *  - 媒体走宿主的 /video-workbench/media 字节流；演示数据没有真实文件，加载失败时退化成
 *    「预览不可用」占位（不把浏览器的坏图标留在版面上）。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import Icon from '../components/Icons.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'

const KIND_LABEL = { video: '视频', image: '图片', audio: '音频' }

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
        </div>
        <div className="vwb-page-actions">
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
