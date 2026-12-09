/**
 * 配音条目的音轨背景（开哥 2026-12-09 22:30）：配好的句子整条背景画波形，
 * 播放时已播部分着色、竖线走进度，点/拖背景任意位置跳到那里。
 *
 * 音频整段 fetch 成 Blob 再播：媒体接口不保证支持 Range，直接给 <audio src> 时拖动会跳回 0。
 * 同一段解码出波形峰值（120 桶），按 url 缓存；全页同一时间只放一句。
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'

const BUCKETS = 120
const cache = new Map() // url -> Promise<{ blobUrl, peaks, duration }>
let current = null // 正在放的 { audio, stop }

function loadLine(url) {
  if (!cache.has(url)) {
    const job = (async () => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`音频取不到（${response.status}）`)
      const buffer = await response.arrayBuffer()
      const blobUrl = URL.createObjectURL(new Blob([buffer], { type: response.headers.get('content-type') || 'audio/wav' }))
      let peaks = []
      let duration = 0
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext
        const ctx = new Ctx()
        const decoded = await ctx.decodeAudioData(buffer.slice(0))
        duration = decoded.duration
        const data = decoded.getChannelData(0)
        const step = Math.max(1, Math.floor(data.length / BUCKETS))
        let max = 0
        for (let b = 0; b < BUCKETS; b += 1) {
          let peak = 0
          for (let i = b * step; i < Math.min(data.length, (b + 1) * step); i += 1) {
            const v = Math.abs(data[i])
            if (v > peak) peak = v
          }
          peaks.push(peak)
          if (peak > max) max = peak
        }
        if (max > 0) peaks = peaks.map((v) => v / max)
        ctx.close?.()
      } catch {
        peaks = []
      }
      return { blobUrl, peaks, duration }
    })()
    job.catch(() => cache.delete(url))
    cache.set(url, job)
  }
  return cache.get(url)
}

export function useLineAudio(url) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const audioRef = useRef(null)
  const rafRef = useRef(0)

  useEffect(() => {
    let alive = true
    setData(null)
    setError('')
    setProgress(0)
    if (!url) return undefined
    loadLine(url).then(
      (value) => { if (alive) setData(value) },
      (err) => { if (alive) setError(err instanceof Error ? err.message : String(err)) },
    )
    return () => {
      alive = false
      if (current?.audio === audioRef.current) current?.stop()
    }
  }, [url])

  const tick = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.duration > 0) setProgress(audio.currentTime / audio.duration)
    if (!audio.paused) rafRef.current = requestAnimationFrame(tick)
  }, [])

  const ensureAudio = useCallback(() => {
    if (!data) return null
    if (!audioRef.current || audioRef.current.dataset.src !== data.blobUrl) {
      const audio = new Audio(data.blobUrl)
      audio.dataset.src = data.blobUrl
      audio.addEventListener('ended', () => { setPlaying(false); setProgress(0); cancelAnimationFrame(rafRef.current) })
      audio.addEventListener('pause', () => { setPlaying(false); cancelAnimationFrame(rafRef.current) })
      audio.addEventListener('play', () => { setPlaying(true); rafRef.current = requestAnimationFrame(tick) })
      audioRef.current = audio
    }
    return audioRef.current
  }, [data, tick])

  const play = useCallback(() => {
    const audio = ensureAudio()
    if (!audio) return
    if (current && current.audio !== audio) current.stop()
    current = { audio, stop: () => audio.pause() }
    audio.play().catch((err) => setError(err instanceof Error ? err.message : String(err)))
  }, [ensureAudio])

  const toggle = useCallback(() => {
    const audio = ensureAudio()
    if (!audio) return
    if (audio.paused) play()
    else audio.pause()
  }, [ensureAudio, play])

  const seek = useCallback((ratio) => {
    const audio = ensureAudio()
    if (!audio) return
    const r = Math.max(0, Math.min(1, ratio))
    const duration = audio.duration > 0 ? audio.duration : data?.duration ?? 0
    if (duration > 0) audio.currentTime = r * duration
    setProgress(r)
  }, [ensureAudio, data])

  return { ready: Boolean(data), peaks: data?.peaks ?? [], duration: data?.duration ?? 0, error, playing, progress, toggle, play, seek }
}

/** 整条背景：波形 + 已播着色 + 播放头；点/拖跳转（拖完若原本在播就接着播）。 */
export function LineWave({ line }) {
  const { peaks, progress, seek, playing, play } = line
  const boxRef = useRef(null)
  const dragRef = useRef(false)

  const ratioAt = (event) => {
    const rect = boxRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return 0
    return (event.clientX - rect.left) / rect.width
  }
  const onDown = (event) => {
    if (!line.ready) return
    dragRef.current = true
    event.currentTarget.setPointerCapture?.(event.pointerId)
    seek(ratioAt(event))
  }
  const onMove = (event) => { if (dragRef.current) seek(ratioAt(event)) }
  const onUp = (event) => {
    if (!dragRef.current) return
    dragRef.current = false
    seek(ratioAt(event))
    if (!playing) play()
  }

  const bars = peaks.map((value, index) => {
    const h = Math.max(4, value * 88)
    return <rect key={index} x={index + 0.15} y={(100 - h) / 2} width="0.7" height={h} rx="0.3" />
  })
  const pct = `${(progress * 100).toFixed(2)}%`
  return (
    <div
      ref={boxRef}
      className="vwb-linewave"
      data-ready={line.ready ? 'true' : 'false'}
      data-playing={playing ? 'true' : 'false'}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={() => { dragRef.current = false }}
      title={line.ready ? '点或拖动跳到这里' : ''}
    >
      {peaks.length > 0 ? (
        <>
          <svg className="vwb-linewave-base" viewBox={`0 0 ${peaks.length} 100`} preserveAspectRatio="none" aria-hidden="true">{bars}</svg>
          <div className="vwb-linewave-played" style={{ width: pct }}>
            <svg className="vwb-linewave-fill" viewBox={`0 0 ${peaks.length} 100`} preserveAspectRatio="none" aria-hidden="true" style={{ width: progress > 0 ? `${100 / progress}%` : '100%' }}>{bars}</svg>
          </div>
          {progress > 0 || playing ? <span className="vwb-linewave-head" style={{ left: pct }} /> : null}
        </>
      ) : null}
    </div>
  )
}
