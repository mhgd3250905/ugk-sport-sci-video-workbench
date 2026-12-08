/**
 * 右栏「媒体预览」页签的 body。
 *
 * 数据来自 mediaStore（见同目录 mediaStore.js 里的说明），不依赖 sidebar-right 包
 * 的任何内部 API。支持 video / audio / image；地址统一走宿主的
 * `/video-workbench/media?project=<slug>&rel=<rel>`（带认证的字节流路由）。
 */
import React from 'react'
import { getMedia, subscribeMedia } from './mediaStore.js'
import SlotBoundary from './SlotBoundary.jsx'

function mediaUrl(payload) {
  if (!payload?.project || !payload?.rel) return null
  return `/video-workbench/media?project=${encodeURIComponent(payload.project)}&rel=${encodeURIComponent(payload.rel)}`
}

function kindOf(payload) {
  if (payload?.kind) return payload.kind
  const rel = String(payload?.rel ?? '').toLowerCase()
  if (/\.(mp4|mov|webm|mkv)$/.test(rel)) return 'video'
  if (/\.(wav|mp3|m4a|aac)$/.test(rel)) return 'audio'
  if (/\.(png|jpe?g|webp|gif|svg)$/.test(rel)) return 'image'
  return 'video'
}

export function MediaPreviewBody() {
  const [payload, setPayload] = React.useState(getMedia())
  React.useEffect(() => subscribeMedia(setPayload), [])

  if (!payload) {
    return (
      <div className="vwb-media-empty">
        <div className="vwb-media-empty-title">还没有要预览的媒体</div>
        <div className="vwb-media-empty-body">
          在配音、时间线或素材页点「预览」，这个页签会显示对应的音频 / 视频 / 图片。
        </div>
      </div>
    )
  }

  const url = mediaUrl(payload)
  const kind = kindOf(payload)
  const title = payload.title ?? payload.rel ?? '媒体预览'

  return (
    <div className="vwb-media-preview">
      <div className="vwb-media-preview-head">
        <span className="vwb-media-preview-title" title={title}>
          {title}
        </span>
        <span className="vwb-chip">{kind}</span>
      </div>
      <div className="vwb-media-preview-body">
        {kind === 'video' ? (
          <video className="vwb-media-video" src={url} controls preload="metadata" />
        ) : kind === 'audio' ? (
          <div className="vwb-media-audio">
            <div className="vwb-media-audio-name">{title}</div>
            <audio src={url} controls preload="metadata" />
          </div>
        ) : (
          <img className="vwb-media-image" src={url} alt={title} />
        )}
      </div>
      <div className="vwb-media-preview-foot">
        <code className="vwb-mono">{payload.rel}</code>
      </div>
    </div>
  )
}

export default function MediaPreviewTab() {
  return (
    <SlotBoundary name="媒体预览">
      <MediaPreviewBody />
    </SlotBoundary>
  )
}
