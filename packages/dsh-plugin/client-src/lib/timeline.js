/**
 * P4-B 时间线：轨道视图数据（口播/镜头/字幕）+ 切点。
 * 只做选中与 @ 引用，不做拖动剪辑。
 */

const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0)

/**
 * 一条轨的行 → 统一 {key, start, end, text}（Hark 2026-12-09，开哥 EP.947 轨道挤在左边、每段一个字母）。
 * 兼容三种形状：
 *  - timeline.py 卡结构：scenes = {key: [t0, t1]}（对象）、voice = [{key, start, dur, speech:[s,e]}]、subs = [[text, t0, t1, key]]；
 *  - core 同步版：[{key, start, end, duration}]；
 *  - 只给时长：[{key, duration|seconds|dur}]（按顺序首尾相接）。
 */
export function normalizeTrackRows(rows) {
  let list = []
  if (Array.isArray(rows)) list = rows
  else if (rows && typeof rows === 'object') list = Object.entries(rows).map(([key, span]) => (Array.isArray(span) ? { key, start: span[0], end: span[1] } : { key, ...(span ?? {}) }))
  let cursor = 0
  return list.map((row, index) => {
    if (Array.isArray(row)) {
      // 字幕 [text, t0, t1, key]（也容 [key, t0, t1]）
      const [first, t0, t1, key] = row
      const start = num(t0)
      const end = Math.max(start, num(t1))
      cursor = end
      return { key: key !== undefined ? String(key) : String(first ?? ''), text: key !== undefined ? String(first ?? '') : '', start, end, index }
    }
    const item = row ?? {}
    const speech = Array.isArray(item.speech) && item.speech.length >= 2 ? item.speech : null
    const hasStart = item.start !== undefined || item.from !== undefined
    const start = speech && !hasStart ? num(speech[0]) : hasStart ? num(item.start ?? item.from) : cursor
    let end
    if (item.end !== undefined || item.to !== undefined) end = num(item.end ?? item.to)
    else if (item.duration !== undefined || item.seconds !== undefined || item.dur !== undefined) end = start + num(item.duration ?? item.seconds ?? item.dur)
    else if (speech) end = num(speech[1])
    else end = start
    end = Math.max(start, end)
    cursor = end
    return { key: String(item.key ?? item.id ?? item.scene ?? ''), text: String(item.text ?? ''), start, end, silent: item.silent === true, index }
  })
}

/** 时间线接口（卡结构 / core 版）→ 轨道 + 切点。段按真实秒数定位（start/duration），总长取 duration 与最晚段尾的较大值。 */
export function buildTimelineView(timeline) {
  const voiceRows = normalizeTrackRows(timeline?.voice)
  const shotRows = normalizeTrackRows(timeline?.scenes)
  const subRows = normalizeTrackRows(timeline?.subs)
  const lastEnd = Math.max(0, ...[...voiceRows, ...shotRows, ...subRows].map((row) => row.end))
  const duration = Math.max(num(timeline?.duration ?? timeline?.durationSeconds ?? timeline?.totalSeconds), lastEnd)
  const toSegments = (rows, track) => {
    const seen = new Map()
    return rows.map((row) => {
      const base = track === 'subtitle' ? `sub-${row.key || row.index + 1}` : row.key || `${track}-${row.index + 1}`
      const count = (seen.get(base) ?? 0) + 1
      seen.set(base, count)
      return {
        id: count > 1 ? `${base}-${count}` : base,
        key: row.key,
        track,
        start: row.start,
        duration: Math.max(0, row.end - row.start),
        label: track === 'subtitle' ? row.text || row.key : row.key || row.text,
        text: row.text,
        silent: row.silent === true,
      }
    })
  }
  const voiceSegments = toSegments(voiceRows, 'voice')
  const shotSegments = toSegments(shotRows, 'shot')
  const subtitleSegments = toSegments(subRows, 'subtitle')
  const tracks = [
    { kind: 'voice', label: '口播', segments: voiceSegments },
    { kind: 'shot', label: '镜头', segments: shotSegments },
    { kind: 'subtitle', label: '字幕', segments: subtitleSegments },
  ]
  // 切点：相邻镜头的分界（id = 前镜|后镜，秒 = 后镜开始）
  const cuts = []
  const ordered = [...shotSegments].sort((left, right) => left.start - right.start)
  for (let index = 1; index < ordered.length; index += 1) {
    const prev = ordered[index - 1].id
    const next = ordered[index].id
    cuts.push({ id: `${prev}|${next}`, at: ordered[index].start, after: prev, before: next })
  }
  // 卡结构 cuts：{key: {tc, aHold, …}}（段内 A/B 切点，tc 为绝对秒）；也容 [秒] 数组
  const explicit = timeline?.cuts
  const extra = Array.isArray(explicit)
    ? explicit.map((value) => ({ at: num(typeof value === 'object' && value ? value.tc ?? value.at : value), key: null }))
    : explicit && typeof explicit === 'object'
      ? Object.entries(explicit).map(([key, value]) => ({ at: num(typeof value === 'object' && value ? value.tc ?? value.at : value), key }))
      : []
  for (const { at, key } of extra) {
    if (!(at > 0) || cuts.some((cut) => Math.abs(cut.at - at) < 0.001)) continue
    cuts.push({ id: key ? `${key}|AB` : `cut-${at.toFixed(2)}`, at, after: key, before: key, ab: Boolean(key) })
  }
  cuts.sort((left, right) => left.at - right.at)
  return { duration, timelineVersion: String(timeline?.timelineVersion ?? timeline?.version ?? ''), tracks, cuts }
}

/** 段左偏移百分比（按真实开始秒数）。 */
export function segmentLeftPercent(segment, duration) {
  const total = num(duration)
  if (total <= 0) return 0
  return Math.max(0, Math.min(100, (num(segment?.start) / total) * 100))
}

/** 引用结构：clip（id=句 key 或镜 id，带 track）/ cut（id=前镜|后镜，带秒数）。 */
export function timelineRefs(view) {
  const clips = (view?.tracks ?? []).flatMap((track) =>
    track.segments.map((segment) => ({
      kind: 'clip',
      id: segment.id,
      track: track.kind,
      start: segment.start,
      duration: segment.duration,
    })),
  )
  const cuts = (view?.cuts ?? []).map((cut) => ({ kind: 'cut', id: cut.id, at: cut.at, after: cut.after, before: cut.before }))
  return [...clips, ...cuts]
}

/** 段宽百分比（宽 = 时长 / 总时长 × 100）。 */
export function segmentWidthPercent(segment, duration) {
  const total = num(duration)
  if (total <= 0) return 0
  return Math.max(0, Math.min(100, (num(segment?.duration) / total) * 100))
}

/** 切点左偏移百分比。 */
export function cutLeftPercent(at, duration) {
  const total = num(duration)
  if (total <= 0) return 0
  return Math.max(0, Math.min(100, (num(at) / total) * 100))
}


/** 接口没给口播/字幕轨时，用配音行 + 镜头时长补三轨（总长对齐；静音句保留 silent）。 */
export function buildFallbackTimeline(voiceLines, shots) {
  const scenes = (shots ?? []).map((shot, index) => ({
    id: String(shot.id ?? 'shot-' + (index + 1)),
    duration: Number(shot.seconds) || 0,
  }))
  const totalShots = scenes.reduce((sum, scene) => sum + scene.duration, 0)
  const lines = (voiceLines ?? []).map((line) => ({
    id: String(line.key ?? ''),
    duration: Number(line.silent) > 0 ? Number(line.silent) : Number(line.durationSeconds) || 0,
    silent: Number(line.silent) > 0,
  }))
  const totalLines = lines.reduce((sum, line) => sum + line.duration, 0)
  const scale = totalLines > 0 ? totalShots / totalLines : 1
  let cursor = 0
  const voice = lines.map((line) => {
    const length = line.duration * scale
    const segment = { id: line.id, track: 'voice', start: cursor, duration: length, silent: line.silent }
    cursor += length
    return segment
  })
  if (voice.length > 0) voice[voice.length - 1].duration = Math.max(0, totalShots - voice[voice.length - 1].start)
  let shotCursor = 0
  const shotSegments = scenes.map((scene) => {
    const segment = { id: scene.id, track: 'shot', start: shotCursor, duration: scene.duration }
    shotCursor += scene.duration
    return segment
  })
  const subs = voice.map((segment, index) => ({ id: 'sub-' + (segment.id || index + 1), track: 'subtitle', start: segment.start, duration: segment.duration }))
  const cuts = shotSegments.slice(1).map((segment, index) => {
    const before = shotSegments[index]
    return { id: before.id + '|' + segment.id, at: segment.start, after: before.id, before: segment.id }
  })
  return {
    duration: totalShots,
    timelineVersion: '',
    tracks: [
      { kind: 'voice', label: '口播', segments: voice },
      { kind: 'shot', label: '镜头', segments: shotSegments },
      { kind: 'subtitle', label: '字幕', segments: subs },
    ],
    cuts,
  }
}
