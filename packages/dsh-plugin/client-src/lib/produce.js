/**
 * P4-A ⑤出片页：门控、子页签状态、重任务串行（纯函数，可单测）。
 */

export const PRODUCE_TABS = Object.freeze([
  { key: 'voice', label: '配音', stage: 'voice' },
  { key: 'timeline', label: '时间线', stage: 'timeline' },
  { key: 'render', label: '画面', stage: 'render' },
  { key: 'mix', label: '合成', stage: 'mix' },
])

/** 进入 ⑤ 必须 ④「预览通过」已点（服务端同样强制）。 */
export function canEnterProduce(chat) {
  return chat?.gates?.preview === true
}

/** 子页签状态：待跑 / 进行中 / 已完成 / 出错 / 待确认。 */
export function tabStatus(project, stageId) {
  const stage = (project?.stages ?? []).find((item) => item.id === stageId) ?? null
  if (!stage) return { state: 'idle', label: '待跑', tone: 'idle' }
  const mapping = {
    running: { label: '进行中', tone: 'running' },
    needs_review: { label: '待确认', tone: 'review' },
    done: { label: '已完成', tone: 'done' },
    error: { label: '出错', tone: 'error' },
    idle: { label: '待跑', tone: 'idle' },
  }
  const meta = mapping[stage.state] ?? mapping.idle
  return { state: stage.state, label: stage.label ?? meta.label, tone: meta.tone }
}

/**
 * 重任务串行：同一子页同时只允许一个任务在跑/排队。
 * @param {{stage?: string, status?: string}[]} jobs
 * @param {string} stage
 */
export function hasActiveJob(jobs, stage) {
  return (Array.isArray(jobs) ? jobs : []).some(
    (job) => String(job?.stage ?? '') === stage && ['queued', 'running'].includes(String(job?.status ?? '')),
  )
}

/** 点「单句重配/单镜重渲」前判断：本子页已有任务则拒绝。 */
export function canStartTask(jobs, stage) {
  return !hasActiveJob(jobs, stage)
}

/**
 * ⑤ 页引用结构：配音行 kind=voice id=原句 key；画面行 kind=render id=镜 id。
 * @param {{voiceLines?: any[], shots?: any[]}} input
 */
export function produceRefs(input = {}) {
  const voiceLines = Array.isArray(input.voiceLines) ? input.voiceLines : []
  const shots = Array.isArray(input.shots) ? input.shots : []
  return [
    ...voiceLines.map((line) => ({ kind: 'voice', id: String(line.key ?? ''), text: String(line.text ?? ''), seconds: Number(line.durationSeconds) || 0 })),
    ...shots.map((shot) => ({ kind: 'render', id: String(shot.id ?? ''), text: String(shot.text ?? ''), frameRel: shot.frameRel ?? null })),
  ]
}

// ── ⑤ 一键出片：四步串行计划（配音 → 时间线 → 画面 → 合成+QC）────────────────

/** 一键出片的四步（key 与子页签一致）。 */
export const FLOW_STEPS = Object.freeze([
  { key: 'voice', label: '配音' },
  { key: 'timeline', label: '时间线' },
  { key: 'render', label: '画面' },
  { key: 'mix', label: '合成' },
])

/** 进行中的文案：配音中 / 生成中 / 渲染中 / 合成中。 */
export const FLOW_RUNNING_LABEL = Object.freeze({ voice: '配音中', timeline: '生成中', render: '渲染中', mix: '合成中' })

/**
 * GET /materials 的 list → 计数（missing / inbox / ready / stale）。
 * @param {{shots?: {status?: string}[]}|null} list
 */
export function materialStats(list) {
  const shots = Array.isArray(list?.shots) ? list.shots : Array.isArray(list) ? list : []
  const stats = { total: shots.length, missing: 0, inbox: 0, ready: 0, stale: 0 }
  for (const shot of shots) {
    const status = String(shot?.status ?? '')
    if (status in stats && status !== 'total') stats[status] += 1
  }
  return stats
}

/**
 * 每步的「能不能单独开始」：前置不满足时给置灰原因（一句口语）。
 * @param {any} flow GET /produce-flow
 * @param {string} key
 */
export function stepGate(flow, key) {
  const voice = flow?.voice ?? {}
  const timeline = flow?.timeline ?? {}
  const picture = flow?.picture ?? {}
  if (!flow) return { ok: false, reason: '还在读出片现状…' }
  if (key === 'voice') {
    return Number(voice.total) > 0 ? { ok: true, reason: '' } : { ok: false, reason: '文案里还没有要配的句子' }
  }
  if (key === 'timeline') {
    if (!(Number(voice.total) > 0)) return { ok: false, reason: '文案里还没有要配的句子' }
    if (!voice.complete) return { ok: false, reason: `配音还没完成（还差 ${Number(voice.todo) || 0} 句），先配音` }
    return { ok: true, reason: '' }
  }
  if (key === 'render') {
    const gate = stepGate(flow, 'timeline')
    if (!gate.ok) return gate
    if (!timeline.version) return { ok: false, reason: '还没有时间线，先生成时间线' }
    if (timeline.stale) return { ok: false, reason: `时间线过期了（${timeline.staleReason || '上游改过'}），先重新生成` }
    return { ok: true, reason: '' }
  }
  if (key === 'mix') {
    const gate = stepGate(flow, 'render')
    if (!gate.ok) return gate
    if (!picture.done && !flow?.mix?.finalExists) return { ok: false, reason: '画面还没渲，先渲染画面' }
    if (!picture.done) return { ok: false, reason: `${picture.reason || '画面是按旧时间线渲的'}：先到「样片·画面」重渲` }
    return { ok: true, reason: '' }
  }
  return { ok: false, reason: `未知步骤 ${key}` }
}

/**
 * 一键出片计划：已完成且未过期的复用（skip），其余按依赖顺序跑（run）；
 * 上游一旦要跑，下游一律跟着跑；前置跑不了的标 blocked（原因写明）。
 * @param {any} flow GET /produce-flow
 * @returns {{key: string, label: string, action: 'run'|'skip'|'blocked', reason: string}[]}
 */
export function planOneClick(flow) {
  const voice = flow?.voice ?? {}
  const timeline = flow?.timeline ?? {}
  const picture = flow?.picture ?? {}
  const mix = flow?.mix ?? {}
  const steps = []
  let upstreamRuns = false
  let blocked = ''
  const push = (key, action, reason) => {
    const label = FLOW_STEPS.find((step) => step.key === key)?.label ?? key
    if (blocked) {
      steps.push({ key, label, action: 'blocked', reason: blocked })
      return
    }
    if (action === 'blocked') blocked = `${label}跑不了：${reason}`
    if (action === 'run') upstreamRuns = true
    steps.push({ key, label, action, reason })
  }

  if (!flow) {
    return FLOW_STEPS.map((step) => ({ ...step, action: 'blocked', reason: '还在读出片现状…' }))
  }
  // 配音
  if (!(Number(voice.total) > 0)) push('voice', 'blocked', '文案里还没有要配的句子')
  else if (Number(voice.todo) > 0) push('voice', 'run', `${Number(voice.todo)} 句待配`)
  else if (voice.stale) push('voice', 'run', '文案改过，配音过期')
  else push('voice', 'skip', `已配好 ${Number(voice.total)} 句，复用`)
  // 时间线
  if (upstreamRuns) push('timeline', 'run', '配音更新后重排')
  else if (!timeline.version) push('timeline', 'run', '还没有时间线')
  else if (timeline.stale) push('timeline', 'run', timeline.staleReason || '时间线过期')
  else push('timeline', 'skip', `时间线 ${timeline.version} 对应当前配音，复用`)
  // 画面
  if (upstreamRuns) push('render', 'run', '时间线更新后重渲')
  else if (picture.done) push('render', 'skip', picture.reason || '画面未变，复用')
  else push('render', 'run', picture.reason || '还没有画面')
  // 合成 + QC
  const reusableMix = Array.isArray(mix.plan) && mix.plan.filter((step) => step.key !== 'qc').every((step) => step.action === 'skip')
  if (upstreamRuns) push('mix', 'run', '画面更新后合成 + QC')
  else if (mix.finalExists && mix.qcOk === true && reusableMix) push('mix', 'skip', '成片已出且 QC 通过，复用')
  else push('mix', 'run', mix.qcOk === false ? '上次 QC 没过，重跑' : '合成 + QC')
  return steps
}

/** 一键出片按钮的整体状态：有 blocked → 不能点；全 skip → 已出片。 */
export function oneClickSummary(plan) {
  const list = Array.isArray(plan) ? plan : []
  const blocked = list.find((step) => step.action === 'blocked') ?? null
  const runs = list.filter((step) => step.action === 'run')
  if (blocked) return { ok: false, runs: runs.length, reason: blocked.reason }
  if (runs.length === 0) return { ok: true, runs: 0, reason: '四步都已完成，没有要重跑的' }
  return { ok: true, runs: runs.length, reason: `要跑：${runs.map((step) => step.label).join(' → ')}` }
}

/** 队列任务是否已结束。 */
export function jobFinished(job) {
  return ['completed', 'failed', 'cancelled', 'interrupted'].includes(String(job?.status ?? ''))
}

/**
 * 失败任务 → 原因（队列 error / CLI 最后一条 JSON 的 error / stderr 尾巴）+ QC 报告（若有）。
 * @param {any} job
 */
export function jobFailure(job) {
  const tail = String(job?.exitSummary?.stdoutTail ?? '')
  const parsed = tail
    .split(/\r?\n/)
    .filter((line) => line.trim().startsWith('{'))
    .map((line) => {
      try {
        return JSON.parse(line)
      } catch {
        return null
      }
    })
    .filter(Boolean)
    .reverse()
  const failure = parsed.find((item) => item.report || item.error) ?? null
  const stderr = String(job?.exitSummary?.stderrTail ?? '').trim().split(/\r?\n/).slice(-3).join(' ')
  // 「退出码 1」本身不是原因：优先 CLI 最后一条 JSON 的 error / QC 报告，再 stderr，最后才是退出码（开哥 22:07）
  const queueError = String(job?.error ?? '').trim()
  const bareExit = /^退出码\s*-?\d+$/.test(queueError)
  const reportFails = Array.isArray(failure?.report?.checks)
    ? failure.report.checks.filter((check) => check && (check.ok === false || check.pass === false || check.status === 'fail')).map((check) => check.message ?? check.detail ?? check.name ?? check.id).filter(Boolean).slice(0, 3).join('；')
    : ''
  const stdoutLast = tail
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('{'))
    .slice(-3)
    .join(' ')
  const message =
    String(failure?.error ?? '').trim() ||
    reportFails ||
    (bareExit ? '' : queueError) ||
    stderr ||
    (bareExit ? `${queueError}：${stdoutLast || '没有输出'}` : '') ||
    (job?.status === 'cancelled' ? '任务被取消了' : job?.status === 'interrupted' ? '任务被中断了' : '任务失败（没给原因）')
  return { message, report: failure?.report ?? null }
}

// ── 样片 / 终稿（Hark 2026-12-09 开哥）─────────────────────────────────────
// ⑤ 定位：配音 → 时间线 → 样片（内部仍是 画面 + 合成 两步）→ 终稿。
// 样片 = 画面草稿配上配音动起来，看节奏/时长/字幕；终稿 = AI 按成片制作包重新制作（或内置导演快速出）。

/** 子页签的界面名（PRODUCE_TABS 的 key 不变，旧测试与一键流程照旧）。 */
export const PRODUCE_DISPLAY_LABEL = Object.freeze({ voice: '配音', timeline: '时间线', render: '样片·画面', mix: '样片·合成', final: '终稿' })
export const FINAL_TAB = Object.freeze({ key: 'final', label: '终稿', stage: 'final' })
export const PRODUCE_HEAD_NOTE = '样片=草稿动起来看节奏；终稿=AI 按制作包重新制作'

/** 缺素材不阻塞：不再弹确认（一直返回 false），只给页内黄字。 */
export function shouldConfirmMissing() {
  return false
}
/** 页内黄字：「N 镜缺素材，用占位框」；不缺返回空串。 */
export function missingMaterialNotice(stats) {
  const n = Number(stats?.missing) || 0
  return n > 0 ? `${n} 镜缺素材，用占位框` : ''
}
/** 一键跑样片前要先补样帧的镜（没有 frameRel 的）。 */
export function framesToFill(rows) {
  return (Array.isArray(rows) ? rows : []).filter((row) => row && row.id && !row.frameRel).map((row) => String(row.id))
}
/** 单镜重渲：缺样帧也能点（先自动补样帧再渲）；只有这一镜正在忙时不能点。 */
export function shotRerenderGate(shot, busy = '') {
  if (busy === `render:${shot?.id}`) return { ok: false, hint: '这一镜正在处理' }
  return { ok: true, hint: shot?.frameRel ? '按导演稿重渲样片画面' : '样帧缺失：先自动补样帧，再重渲样片画面' }
}
