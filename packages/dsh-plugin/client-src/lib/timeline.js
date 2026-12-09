/**
 * P4-B 时间线：轨道视图数据（口播/镜头/字幕）+ 切点。
 * 只做选中与 @ 引用，不做拖动剪辑。
 */

const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0)

/** 时间线接口（card 结构：duration/scenes/voice/subs/cuts）→ 轨道 + 切点。 */
export function buildTimelineView(timeline) {
  const rawDuration = num(timeline?.duration ?? timeline?.durationSeconds ?? timeline?.totalSeconds)
  let duration = rawDuration
  const voice = Array.isArray(timeline?.voice) ? timeline.voice : []
  const shots = Array.isArray(timeline?.scenes) ? timeline.scenes : []
  const subs = Array.isArray(timeline?.subs) ? timeline.subs : []
  let cursor = 0
  const segmentsOf = (rows, track) =>
    rows.map((row, index) => {
      const explicitStart = row.start ?? row.from
      const explicitEnd = row.end ?? row.to
      const start = explicitStart === undefined ? cursor : num(explicitStart)
      const length = explicitEnd === undefined ? num(row.duration ?? row.seconds ?? row.dur) : num(explicitEnd) - start
      cursor = start + Math.max(0, length)
      if (cursor > duration) duration = cursor
      return {
        id: String(row.key ?? row.id ?? row.scene ?? `${track}-${index + 1}`),
        track,
        start,
        duration: Math.max(0, length),
      }
    })
  const voiceSegments = segmentsOf(voice, 'voice')
  const shotSegments = segmentsOf(shots, 'shot')
  const subtitleSegments = segmentsOf(subs, 'subtitle')
  const tracks = [
    { kind: 'voice', label: '口播', segments: voiceSegments },
    { kind: 'shot', label: '镜头', segments: shotSegments },
    { kind: 'subtitle', label: '字幕', segments: subtitleSegments },
  ]
  // 切点：相邻镜头的分界（id = 前镜|后镜，秒 = 后镜开始）
  const cuts = []
  for (let index = 1; index < shotSegments.length; index += 1) {
    const prev = shotSegments[index - 1].id
    const next = shotSegments[index].id
    cuts.push({ id: `${prev}|${next}`, at: shotSegments[index].start, after: prev, before: next })
  }
  // 接口显式给了 cuts（秒）时以其为准（覆盖同位置切点）
  const explicit = Array.isArray(timeline?.cuts) ? timeline.cuts.map(num) : []
  for (const at of explicit) {
    if (!cuts.some((cut) => Math.abs(cut.at - at) < 0.001)) {
      const next = shotSegments.find((segment) => Math.abs(segment.start - at) < 0.001)
      cuts.push({ id: next ? `${next.id}|${next.id}` : `cut-${at.toFixed(2)}`, at, after: null, before: next?.id ?? null })
    }
  }
  cuts.sort((left, right) => left.at - right.at)
  return { duration, timelineVersion: timeline?.timelineVersion ?? timeline?.version ?? '', tracks, cuts }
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
