/**
 * 页内媒体预览浮层：右栏不可用（工作台整页时没有会话表面）时的兜底。
 * 与右栏页签共用 mediaStore 的数据。
 */
import React from 'react'
import { closeMedia, getMedia, subscribeMedia } from './mediaStore.js'

export function mediaUrlOf(payload) {
  if (!payload?.project || !payload?.rel) return null
  return `/video-workbench/media?project=${encodeURIComponent(payload.project)}&rel=${encodeURIComponent(payload.rel)}`
}

export function kindOfMedia(payload) {
  if (payload?.kind) return payload.kind
  const rel = String(payload?.rel ?? '').toLowerCase()
  if (/\.(mp4|mov|webm|mkv)$/.test(rel)) return 'video'
  if (/\.(wav|mp3|m4a|aac)$/.test(rel)) return 'audio'
  if (/\.(png|jpe?g|webp|gif|svg)$/.test(rel)) return 'image'
  return 'video'
}

export default function MediaOverlay() {
  const [payload, setPayload] = React.useState(getMedia())
  React.useEffect(() => subscribeMedia(setPayload), [])

  React.useEffect(() => {
    if (!payload?.inline) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') closeMedia()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [payload])

  if (!payload?.inline) return null

  const url = mediaUrlOf(payload)
  const kind = kindOfMedia(payload)
  const title = payload.title ?? payload.rel ?? '媒体预览'

  return (
    <div
      className="vwb-media-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="媒体预览"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeMedia()
      }}
    >
      <div className="vwb-media-overlay-card">
        <header className="vwb-media-overlay-head">
          <span className="vwb-media-overlay-title" title={title}>
            {title}
          </span>
          <span className="vwb-chip">{kind}</span>
          <button type="button" className="vwb-btn vwb-btn--sm" onClick={closeMedia} aria-label="关闭预览">
            关闭
          </button>
        </header>
        <div className="vwb-media-overlay-body">
          {kind === 'video' ? (
            <video className="vwb-media-video" src={url} controls autoPlay preload="metadata" />
          ) : kind === 'audio' ? (
            <audio className="vwb-media-audio-player" src={url} controls autoPlay preload="metadata" />
          ) : (
            <img className="vwb-media-image" src={url} alt={title} />
          )}
        </div>
        <footer className="vwb-media-overlay-foot">
          <code className="vwb-mono">{payload.rel}</code>
        </footer>
      </div>
    </div>
  )
}
