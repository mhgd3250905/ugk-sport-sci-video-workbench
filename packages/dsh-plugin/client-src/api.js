/**
 * 出片工作台 · Client API
 *
 * 所有请求都走 `fetch('/video-workbench/...')`，与 docs/UI-CONTRACT.md §2 的 11 条路由
 * 一一对应。约定：
 *  - 成功返回响应 JSON（`{ ok: true, ... }`），失败统一抛 `Error(中文消息)`，界面直接展示。
 *  - `window.__VWB_MOCK__` 存在时**完全走 mock**（dev/preview 用），一个请求都不发。
 *  - 浏览器不做时区换算：时间只用接口给的 `*Label` 字段。
 */

const PREFIX = '/video-workbench'
const MOCK_KEY = '__VWB_MOCK__'

/** 是否处于独立预览的 mock 模式。 */
export function isMockMode() {
  return typeof window !== 'undefined' && Boolean(window[MOCK_KEY])
}

// ── 真实请求 ────────────────────────────────────────────────────────────────

async function request(path, { method = 'GET', body, timeoutMs, signal } = {}) {
  const init = { method, headers: { accept: 'application/json' } }
  // Hark 2026-12-09：对话坞 AI 请求给前端兜底超时——服务端 150 秒超时没回显时，浏览器自己到点报错。
  let timer
  let timedOut = false
  if (timeoutMs || signal) {
    const controller = new AbortController()
    init.signal = controller.signal
    if (timeoutMs) {
      timer = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, timeoutMs)
    }
    // 外部停止（开哥 12-10：发错了要能中断）
    if (signal) {
      if (signal.aborted) controller.abort()
      else signal.addEventListener('abort', () => controller.abort(), { once: true })
    }
  }
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  let response
  try {
    response = await fetch(PREFIX + path, init)
  } catch {
    clearTimeout(timer)
    if (signal?.aborted) {
      const error = new Error('已停止')
      error.code = 'stopped'
      error.status = 0
      throw error
    }
    if (timedOut) {
      const error = new Error(`AI ${Math.round(timeoutMs / 1000)} 秒没有回复（模型可能卡住了），请再发一次`)
      error.code = 'model-timeout'
      error.status = 0
      throw error
    }
    throw new Error(
      '连不上工作台服务（网络请求失败）。请确认「出片工作台」插件已启用，然后刷新页面再试。',
    )
  }
  let payload
  try {
    payload = await response.json()
  } catch {
    clearTimeout(timer)
    if (signal?.aborted) {
      const error = new Error('已停止')
      error.code = 'stopped'
      error.status = 0
      throw error
    }
    if (timedOut) {
      const error = new Error(`AI ${Math.round(timeoutMs / 1000)} 秒没有回复（模型可能卡住了），请再发一次`)
      error.code = 'model-timeout'
      error.status = 0
      throw error
    }
    throw new Error(`工作台服务返回了无法解析的内容（HTTP ${response.status}）。请刷新页面后重试。`)
  }
  clearTimeout(timer)
  if (!payload || payload.ok !== true) {
    const message =
      payload && typeof payload.message === 'string' && payload.message.trim() !== ''
        ? payload.message
        : `工作台服务返回错误（HTTP ${response.status}）。`
    const error = new Error(message)
    // 业务码（例如 model-unavailable）留给界面判断要不要重新读模型状态。
    if (payload && typeof payload.code === 'string') error.code = payload.code
    error.status = response.status
    throw error
  }
  return payload
}

// ── mock 实现（dev/preview.html 用；形状与 Host 返回值一致） ────────────────

const STATE_LABEL = {
  todo: '待定',
  running: '进行中',
  needs_review: '待开哥确认',
  done: '已定',
  failed: '失败',
}

function clone(value) {
  if (value === undefined) return undefined
  if (typeof structuredClone === 'function') return structuredClone(value)
  return JSON.parse(JSON.stringify(value))
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function offline(work) {
  // 留一点延迟，让骨架屏/禁用态在预览里也能被看到、被截图。
  await delay(120 + Math.floor(Math.random() * 160))
  return work()
}

function mockState() {
  const state = typeof window !== 'undefined' ? window[MOCK_KEY] : null
  if (!state) throw new Error('演示数据不可用（window.__VWB_MOCK__ 不存在）。')
  if (!state.details) state.details = {}
  return state
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

/** 上海时间短格式，和 core 的 formatShanghaiShort 一致：2026-12-08 00:10。 */
function shanghaiLabel(date = new Date()) {
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1000)
  return (
    `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())} ` +
    `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`
  )
}

function nowStamp() {
  const date = new Date()
  return { at: date.toISOString(), atLabel: shanghaiLabel(date) }
}

/** 重算 ready / blockedReason / progress / nextStage / 时间标签（对齐 Host service）。 */
function refreshProject(project, stamp) {
  const byId = new Map(project.stages.map((stage) => [stage.id, stage]))
  for (const stage of project.stages) {
    const missing = (stage.dependsOn ?? []).filter((id) => byId.get(id)?.state !== 'done')
    stage.ready = missing.length === 0
    stage.blockedReason = stage.ready
      ? ''
      : `前置阶段未定：${missing
          .map((id) => `${id}(${STATE_LABEL[byId.get(id)?.state] ?? '待定'})`)
          .join('、')}`
  }

  const counts = { todo: 0, running: 0, needs_review: 0, done: 0, failed: 0 }
  for (const stage of project.stages) {
    counts[stage.state] = (counts[stage.state] ?? 0) + 1
  }
  const next = project.stages.find((stage) => stage.state !== 'done') ?? null
  project.progress = {
    done: counts.done,
    total: project.stages.length,
    counts,
  }
  project.nextStage = next ? { id: next.id, title: next.title } : null

  const at = stamp ?? nowStamp()
  project.updatedAt = at.at
  project.updatedAtLabel = at.atLabel
  return project
}

function pickBrief(project) {
  return {
    slug: project.slug,
    title: project.title,
    episode: project.episode,
    createdAt: project.createdAt,
    createdAtLabel: project.createdAtLabel,
    updatedAt: project.updatedAt,
    updatedAtLabel: project.updatedAtLabel,
    progress: clone(project.progress),
    nextStage: clone(project.nextStage),
  }
}

function syncBriefList(state, project) {
  const index = state.projects.findIndex((item) => item.slug === project.slug)
  const brief = pickBrief(project)
  if (index >= 0) state.projects[index] = brief
  else state.projects.unshift(brief)
}

function findInternalDetail(slug) {
  const state = mockState()
  const existing = state.details[slug]
  if (existing?.project) return existing
  const brief = state.projects.find((item) => item.slug === slug)
  if (!brief) throw new Error(`找不到项目「${slug}」。`)
  const project = emptyProject(state, brief.slug, brief.title, brief.episode)
  refreshProject(project)
  const entry = { project, history: [] }
  state.details[slug] = entry
  syncBriefList(state, project)
  return entry
}

function emptyProject(state, slug, title, episode) {
  const root = String(state.defaults?.projectsRoot ?? '').replace(/[\\/]+$/, '')
  const stamp = nowStamp()
  const stages = (state.stageDefs ?? []).map((def) => ({
    id: def.id,
    order: def.order,
    title: def.title,
    group: def.group,
    gate: Boolean(def.gate),
    description: def.description ?? '',
    state: 'todo',
    stateLabel: STATE_LABEL.todo,
    version: null,
    note: '',
    ready: (def.dependsOn ?? []).length === 0,
    blockedReason: '',
    dependsOn: clone(def.dependsOn ?? []),
    updatedAtLabel: '',
    // 同 Host detail：每个阶段都带 stale（默认没过期），界面统一读 stage.stale?.stale。
    stale: { stale: false },
  }))
  return {
    slug,
    title,
    episode,
    createdAt: stamp.at,
    createdAtLabel: stamp.atLabel,
    updatedAt: stamp.at,
    updatedAtLabel: stamp.atLabel,
    progress: { done: 0, total: stages.length, counts: { todo: stages.length, running: 0, needs_review: 0, done: 0, failed: 0 } },
    nextStage: stages.length ? { id: stages[0].id, title: stages[0].title } : null,
    dir: root ? `${root}\\${slug}` : slug,
    spec: { width: 1080, height: 1920, fps: 30, maxSec: 90 },
    stages,
  }
}

/** mock 里模仿 Host 的 makeSlug：中文标题退化成 ep-NN。 */
function mockSlug(title, episode) {
  const ascii = String(title ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  if (ascii) return ascii
  const match = /^EP\.(\d{1,3})$/i.exec(String(episode ?? ''))
  return match ? `ep-${String(Number(match[1])).padStart(2, '0')}` : 'ep'
}

function mockBootstrap() {
  const state = mockState()
  return {
    settings: clone(state.settings),
    projects: clone(state.projects).map((project) => ({ ...project, v2: mockProjectV2(project) })),
    defaults: clone(state.defaults),
  }
}

function mockCreateProject(input = {}) {
  const state = mockState()
  const title = String(input.title ?? '').trim() || (input.draft === true ? '待定题' : '')
  if (title === '') throw new Error('标题不能为空。')
  const episode = String(input.episode ?? '').trim()
  if (episode !== '' && !/^EP\.\d{1,3}$/.test(episode)) {
    throw new Error('期号格式应为 EP.05 这种（EP. + 数字）。')
  }
  if (
    state.projects.some((item) => item.episode === episode && episode !== '') &&
    episode !== ''
  ) {
    throw new Error(`期号 ${episode} 已存在，换一个期号再试。`)
  }
  let slug = mockSlug(title, episode)
  if (state.projects.some((item) => item.slug === slug)) slug = `${slug}-2`

  const project = emptyProject(state, slug, title, episode)
  const stamp = nowStamp()
  project.createdAt = stamp.at
  project.createdAtLabel = stamp.atLabel

  // ── 按模板新建（Hark 2026-12-08）：文案生成「段落键 + 中文段名、正文为空」的骨架 ──
  // 同 core.seedFromTemplate({skeleton:true})：版本 v001 落盘，但 copy 阶段 version 仍是 null
  // （骨架不算定稿，读接口按当前稿返回空 lines；界面靠 listCopyVersions 的 lines>0/chars=0 识别骨架）。
  const templateSrc = String(input.templateSrc ?? '').trim()
  let skeleton = null
  if (input.fromTemplate !== false && templateSrc !== '') {
    const tpl = mockTemplateInfo(templateSrc)
    const lines = tpl.scenes.map((scene) => ({
      key: scene.key,
      text: '',
      silent: scene.key === 'tag' ? 2.6 : null,
    }))
    const empty = mockAnalyze([])
    if (!state.copy || typeof state.copy !== 'object') state.copy = {}
    state.copy[slug] = {
      doc: {
        version: null,
        lines: [],
        metrics: empty.metrics,
        problems: empty.problems,
        updatedAtLabel: '',
      },
      versions: [],
      history: { v001: lines },
      labels: { v001: stamp.atLabel },
      notes: { v001: '按模板新建：段落骨架（正文待填）' },
    }
    mockRebuildCopyVersions(state.copy[slug])
    const copyStage = project.stages.find((stage) => stage.id === 'copy')
    if (copyStage) {
      copyStage.state = 'todo'
      copyStage.stateLabel = STATE_LABEL.todo
      copyStage.version = null
      copyStage.note = `按模板新建：${tpl.scenes.length} 段骨架（正文待填）`
      copyStage.updatedAtLabel = stamp.atLabel
    }
    skeleton = { version: 'v001', scenes: clone(tpl.scenes) }
  }

  const briefFields = input.brief && typeof input.brief === 'object' ? input.brief : {}
  const filled = Object.values(briefFields).some(
    (value) => typeof value === 'string' && value.trim() !== '',
  )
  if (filled) {
    const briefStage = project.stages.find((stage) => stage.id === 'brief')
    if (briefStage) {
      briefStage.state = 'needs_review'
      briefStage.stateLabel = STATE_LABEL.needs_review
      briefStage.version = 'v001'
      briefStage.note = [
        briefFields.audience ? `受众：${briefFields.audience}` : '',
        briefFields.thesis ? `论点：${briefFields.thesis}` : '',
      ]
        .filter(Boolean)
        .join('；')
      briefStage.updatedAtLabel = stamp.atLabel
    }
  }
  refreshProject(project, stamp)
  state.projects.unshift(pickBrief(project))
  state.details[slug] = {
    project,
    history: [
      {
        at: stamp.at,
        atLabel: stamp.atLabel,
        action: 'create',
        stage: 'brief',
        version: null,
        note: `从 TEMPLATE 创建 ${slug}`,
        by: '工作台',
      },
      ...(skeleton
        ? [
            {
              at: stamp.at,
              atLabel: stamp.atLabel,
              action: 'seed',
              stage: 'copy',
              version: skeleton.version,
              note: `按模板新建骨架 ${skeleton.scenes.length} 段`,
              by: '工作台',
            },
          ]
        : []),
      ...(filled
        ? [
            {
              at: stamp.at,
              atLabel: stamp.atLabel,
              action: 'run',
              stage: 'brief',
              version: 'v001',
              note: '新建向导写入选题三件套，等开哥确认',
              by: '工作台',
            },
          ]
        : []),
    ],
  }
  // 一键新建：直接停在 ① 选题（同 host：写 chat-state stage=topic）
  if (input.draft === true) mockSaveChatState(slug, { stage: 'topic' })
  return { project: clone(project), seeded: Boolean(skeleton) }
}

function mockApprove(slug, stageId, note) {
  const state = mockState()
  const entry = findInternalDetail(slug)
  const stage = entry.project.stages.find((item) => item.id === stageId)
  if (!stage) throw new Error(`项目里没有阶段「${stageId}」。`)
  if (stage.state === 'todo') {
    throw new Error(`阶段「${stage.title}」还没开始，不能通过（先产出内容再确认）。`)
  }
  const stamp = nowStamp()
  const cleanNote = typeof note === 'string' ? note.trim() : ''
  const fresh = stage.state !== 'done'
  if (fresh) {
    stage.state = 'done'
    stage.stateLabel = STATE_LABEL.done
    stage.note = cleanNote || '开哥已确认通过'
    stage.updatedAtLabel = stamp.atLabel
  }
  refreshProject(entry.project, stamp)
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: 'approve',
    stage: stageId,
    version: stage.version,
    note: cleanNote || (fresh ? '通过' : '重复通过（幂等）'),
    by: '开哥',
  })
  syncBriefList(state, entry.project)
  return { project: clone(entry.project), history: clone(entry.history.slice(0, 20)) }
}

function mockReject(slug, stageId, note) {
  const state = mockState()
  const entry = findInternalDetail(slug)
  const stage = entry.project.stages.find((item) => item.id === stageId)
  if (!stage) throw new Error(`项目里没有阶段「${stageId}」。`)
  if (stage.state === 'todo') {
    throw new Error(`阶段「${stage.title}」还没开始，没有可退回的内容。`)
  }
  const cleanNote = typeof note === 'string' ? note.trim() : ''
  if (cleanNote === '') throw new Error('退回必须写原因，否则下一轮不知道要改什么。')
  const stamp = nowStamp()
  stage.state = 'running'
  stage.stateLabel = STATE_LABEL.running
  stage.note = cleanNote
  stage.updatedAtLabel = stamp.atLabel
  refreshProject(entry.project, stamp)
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: 'reject',
    stage: stageId,
    version: stage.version,
    note: cleanNote,
    by: '开哥',
  })
  syncBriefList(state, entry.project)
  return { project: clone(entry.project), history: clone(entry.history.slice(0, 20)) }
}

function mockWriteBrief(slug, fields = {}) {
  const state = mockState()
  const entry = findInternalDetail(slug)
  const stage = entry.project.stages.find((item) => item.id === 'brief')
  if (!stage) throw new Error('项目里没有选题阶段。')
  const current = Number.parseInt(String(stage.version ?? 'v000').replace(/^v/, ''), 10)
  const version = `v${String(Number.isFinite(current) ? current + 1 : 1).padStart(3, '0')}`
  const stamp = nowStamp()
  stage.state = 'needs_review'
  stage.stateLabel = STATE_LABEL.needs_review
  stage.version = version
  stage.note = [fields.audience ? `受众：${fields.audience}` : '', fields.thesis ? `论点：${fields.thesis}` : '']
    .filter(Boolean)
    .join('；')
  stage.updatedAtLabel = stamp.atLabel
  refreshProject(entry.project, stamp)
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: 'run',
    stage: 'brief',
    version,
    note: '补登选题三件套',
    by: '工作台',
  })
  syncBriefList(state, entry.project)
  return {
    project: clone(entry.project),
    brief: { version, markdown: '', checks: [] },
  }
}

/** P4-E mock：按 6 阶段口径算卡片数据（与 core.projectV2View 同口径）。 */
function mockProjectV2(project) {
  const stageOf = (id) => mockProjectStageOf(project.slug, id)?.state ?? 'todo'
  const preview = mockPreviewProgress(project.slug)
  const stages = [
    { key: 'topic', name: '选题', gate: '定题', state: stageOf('brief') },
    { key: 'script', name: '口播稿', gate: '口播定稿', state: stageOf('copy') },
    { key: 'storyboard', name: '分镜', gate: '分镜定稿', state: stageOf('storyboard') },
    { key: 'preview', name: '分镜预览', gate: '预览通过', state: preview.allPassed ? 'needs_review' : stageOf('preview') },
    { key: 'produce', name: '出片', gate: '', state: stageOf('mux') === 'done' ? 'done' : stageOf('render') },
    { key: 'final', name: '成片确认', gate: '成片通过', state: stageOf('qc') },
  ].map((stage) => ({ ...stage, stateText: stage.state === 'done' ? '已定' : stage.state === 'needs_review' ? '待开哥确认' : stage.state === 'failed' ? '出错' : stage.state === 'running' ? '进行中' : '待定' }))
  const done = stages.filter((stage) => stage.state === 'done').length
  const nextStage = stages.find((stage) => stage.state !== 'done') ?? null
  const gateWaiting = nextStage && nextStage.gate && (nextStage.state === 'needs_review' || nextStage.key === 'final' || nextStage.key === 'preview')
  const nextText = !nextStage ? '6 个阶段已定 · 可以归档' : gateWaiting ? `等你点：${nextStage.gate}` : `下一步：${nextStage.name}`
  const waitingGate = stages.find((stage) => stage.state === 'needs_review' && stage.gate)?.gate ?? ''
  return { total: 6, done, stages, counts: { done, needs_review: stages.filter((s) => s.state === 'needs_review').length, running: stages.filter((s) => s.state === 'running').length, failed: stages.filter((s) => s.state === 'failed').length, todo: stages.filter((s) => s.state === 'todo').length }, nextText, waitingGate, delivered: done === 6 }
}

function mockGetProject(slug) {
  const entry = findInternalDetail(slug)
  return { project: clone(entry.project), history: clone(entry.history.slice(0, 20)) }
}

function mockSettingsUpdate(patch = {}) {
  const state = mockState()
  const next = { ...state.settings }
  for (const [key, value] of Object.entries(patch)) {
    if (key in next && value !== undefined && value !== null && value !== '') next[key] = value
  }
  next.width = Math.min(4096, Math.max(320, Math.round(Number(next.width) || 1080)))
  next.height = Math.min(4096, Math.max(320, Math.round(Number(next.height) || 1920)))
  next.fps = Math.min(120, Math.max(1, Math.round(Number(next.fps) || 30)))
  next.encoder = next.encoder === 'nvenc' ? 'nvenc' : 'x264'
  state.settings = next
  return { settings: clone(next) }
}

// ── W3 mock 实现（文案 / 分镜 / 模型；仍然一个网络请求都不发）──────────────

function mockAnalyze(lines) {
  const state = mockState()
  if (typeof state.analyzeCopy !== 'function') {
    throw new Error('演示数据缺少 analyzeCopy（dev/mock.js 版本不一致，重新构建预览页再试）。')
  }
  return clone(state.analyzeCopy(lines))
}

/** 同 core.normalizeLines：补 key、silent 只留正数。 */
function mockNormalizeLines(raw) {
  if (!Array.isArray(raw)) return []
  return raw.map((item, index) => {
    const source = item && typeof item === 'object' ? item : { text: item }
    const key =
      typeof source.key === 'string' && source.key.trim() !== '' ? source.key.trim() : `L${index + 1}`
    return {
      key,
      text: typeof source.text === 'string' ? source.text : '',
      silent: typeof source.silent === 'number' && source.silent > 0 ? source.silent : null,
    }
  })
}

function mockNextVersionId(history) {
  const max = Object.keys(history).reduce((acc, id) => {
    const number = Number.parseInt(String(id).replace(/^v/i, ''), 10)
    return Number.isFinite(number) ? Math.max(acc, number) : acc
  }, 0)
  return `v${String(max + 1).padStart(3, '0')}`
}

function mockCopyEntry(slug) {
  const state = mockState()
  if (!state.copy || typeof state.copy !== 'object') state.copy = {}
  let entry = state.copy[slug]
  if (!entry) {
    const analysis = mockAnalyze([])
    entry = {
      doc: {
        version: null,
        lines: [],
        metrics: analysis.metrics,
        problems: analysis.problems,
        updatedAtLabel: '',
      },
      versions: [],
      history: {},
      labels: {},
      notes: {},
    }
    state.copy[slug] = entry
  }
  if (!entry.history) entry.history = {}
  if (!entry.labels) entry.labels = {}
  if (!entry.notes) entry.notes = {}
  return entry
}

function mockRebuildCopyVersions(entry) {
  const ids = Object.keys(entry.history).sort()
  entry.versions = ids
    .slice()
    .reverse()
    .map((id) => {
      const analysis = mockAnalyze(entry.history[id])
      return {
        id,
        current: entry.doc?.version === id,
        createdAtLabel: entry.labels[id] ?? '',
        chars: analysis.metrics.chars,
        lines: analysis.metrics.lines,
        ok: analysis.metrics.ok,
        note: entry.notes[id] ?? '',
      }
    })
}

function mockGetCopy(slug) {
  const entry = mockCopyEntry(slug)
  return { copy: clone(entry.doc), versions: clone(entry.versions) }
}

function mockSaveCopy(slug, lines, note) {
  const entry = mockCopyEntry(slug)
  const normalized = mockNormalizeLines(lines)
  const analysis = mockAnalyze(normalized)
  const version = mockNextVersionId(entry.history)
  const label = shanghaiLabel()
  entry.history[version] = normalized
  entry.labels[version] = label
  entry.notes[version] =
    typeof note === 'string' && note.trim() !== '' ? note.trim() : '工作台保存文案'
  entry.doc = {
    version,
    lines: clone(normalized),
    metrics: analysis.metrics,
    problems: analysis.problems,
    updatedAtLabel: label,
  }
  mockRebuildCopyVersions(entry)
  // 同 core.saveCopyVersion：已定稿后改稿 → 回到「待开哥确认」，下游阶段标过期。
  mockAfterCopySaved(slug, version, normalized, label)
  return { copy: clone(entry.doc), versions: clone(entry.versions) }
}

/** 保存文案后推进 copy 阶段 + 「过期」标记 + 把改过的句子在配音计划里标成需重配。 */
function mockAfterCopySaved(slug, version, lines, label) {
  const state = mockState()
  const detail = findInternalDetail(slug)
  const project = detail.project
  const copyStage = project.stages.find((stage) => stage.id === 'copy')
  const stamp = { at: new Date().toISOString(), atLabel: label }
  if (copyStage) {
    const wasDone = copyStage.state === 'done'
    copyStage.state = 'needs_review'
    copyStage.stateLabel = STATE_LABEL.needs_review
    copyStage.version = version
    copyStage.note = `保存文案 ${version}，等开哥重新通过`
    copyStage.updatedAtLabel = label
    if (wasDone) {
      const reason = `文案已改（${version}），需要重新通过并重配`
      if (!project.stale || typeof project.stale !== 'object') project.stale = {}
      for (const id of ['voice', 'timeline', 'compose', 'contact-sheet', 'render', 'qc']) {
        const stage = project.stages.find((item) => item.id === id)
        if (!stage) continue
        project.stale[id] = { reason, since: version, at: stamp.at }
        stage.stale = { stale: true, reason, since: version, at: stamp.at }
      }
      detail.history.unshift({
        at: stamp.at,
        atLabel: stamp.atLabel,
        action: 'run',
        stage: 'copy',
        version,
        note: '改稿：copy 退回「待开哥确认」，voice/timeline/compose/contact-sheet/render/qc 标过期',
        by: '工作台',
      })
    }
  }
  refreshProject(project, stamp)
  syncBriefList(state, project)

  // 配音计划：文案变过的句子 needRender=true（文件还在，所以 status 仍是 ready）——
  // 界面必须只显示一个「需重配」，不能同时显示「已配」（#9）。
  const voiceEntry = state.voice?.[slug]
  const doc = voiceEntry?.doc
  if (!doc || !Array.isArray(doc.lines) || doc.lines.length === 0) return
  const byKey = new Map((lines ?? []).map((line) => [line.key, String(line.text ?? '').trim()]))
  const nextLines = doc.lines.map((line) => {
    if (line.silent) return { ...line, needRender: false }
    const text = byKey.get(line.key)
    const changed = text === undefined || text !== String(line.text ?? '').trim()
    return { ...line, needRender: changed }
  })
  const pending = nextLines.filter((line) => !line.silent && line.needRender).length
  voiceEntry.doc = {
    ...doc,
    lines: nextLines,
    pending,
    complete: pending === 0,
    updatedAtLabel: label,
  }
  voiceEntry.plan =
    typeof state.makeVoicePlan === 'function' ? state.makeVoicePlan(voiceEntry.doc) : voiceEntry.plan
}

function mockRunCopyCheck(slug) {
  const entry = mockCopyEntry(slug)
  const lines = entry.history[entry.doc.version] ?? entry.doc.lines ?? []
  const analysis = mockAnalyze(lines)
  const report = buildMockCopyReport(entry.doc, analysis)
  return {
    ok: analysis.metrics.ok,
    report,
    files: entry.doc.version ? [`stages/copy/${entry.doc.version}/copy-check.md`] : [],
    copy: clone(entry.doc),
    versions: clone(entry.versions),
  }
}

/** 和 core.renderCopyReport 同口径的纯文本报告（给「跑文案自检」折叠显示）。 */
function buildMockCopyReport(doc, analysis) {
  const out = []
  out.push(`文案自检报告（${doc.version ?? '无版本'} · 演示数据）`)
  out.push('key      字数      秒  问题')
  for (const row of analysis.rows) {
    if (row.silent) {
      out.push(`${String(row.key).padEnd(8)}   -  ${row.seconds.toFixed(1).padStart(6)}  （静音场景）`)
      continue
    }
    out.push(
      `${String(row.key).padEnd(8)}${String(row.chars).padStart(5)}${row.seconds
        .toFixed(1)
        .padStart(7)}  ${row.problems.length ? row.problems.join('；') : 'ok'}`,
    )
  }
  const metrics = analysis.metrics
  out.push('')
  out.push(
    `合计 ${metrics.chars} 字，口播 ≈ ${metrics.spokenSeconds.toFixed(1)} s，` +
      `示范动作 ${metrics.demoActions} 个 × ${metrics.demoSec} s，Tag 3 s，` +
      `估算总长 ≈ ${metrics.estimatedSeconds.toFixed(1)} s（上限 ${metrics.maxSec} s，字数上限 ${metrics.maxChars}）`,
  )
  if (metrics.overChars > 0) out.push(`超字数 ${metrics.overChars} 字：先删研究/引用段`)
  if (metrics.overSeconds > 0) out.push(`估算超时 ${metrics.overSeconds.toFixed(1)} s`)
  out.push(metrics.ok ? 'PASS' : 'FAIL')
  return out.join('\n')
}

function mockGetCopyDiff(slug, fromArg, toArg) {
  const entry = mockCopyEntry(slug)
  const state = mockState()
  const ids = Object.keys(entry.history).sort()
  if (ids.length < 2) throw new Error('只有一版文案，没有可对比的上一版。')
  const sorted = ids.slice().reverse()
  const to = toArg || entry.doc.version || sorted[0]
  const from =
    fromArg ||
    sorted.find((id) => id !== to) ||
    ids[Math.max(0, ids.length - 2)]
  if (!(from in entry.history)) throw new Error(`读不到版本 ${from} 的文案`)
  if (!(to in entry.history)) throw new Error(`读不到版本 ${to} 的文案`)
  const result = state.diffCopy(entry.history[from], entry.history[to])
  return { from, to, rows: clone(result.rows), summary: clone(result.summary) }
}

function mockStoryboardEntry(slug) {
  const state = mockState()
  if (!state.storyboard || typeof state.storyboard !== 'object') state.storyboard = {}
  let entry = state.storyboard[slug]
  if (!entry) {
    entry = {
      doc: { version: null, rows: [], missingAssets: [], totalSeconds: 0, updatedAtLabel: '' },
      versions: [],
      history: {},
      labels: {},
      notes: {},
    }
    state.storyboard[slug] = entry
  }
  if (!entry.history) entry.history = {}
  if (!entry.labels) entry.labels = {}
  if (!entry.notes) entry.notes = {}
  return entry
}

function mockNormalizeStoryboardRows(raw) {
  if (!Array.isArray(raw)) return []
  return raw.map((row, index) => {
    const seconds = Number(row?.seconds)
    return {
      index: index + 1,
      scene: String(row?.scene ?? '').trim(),
      copy: String(row?.copy ?? '').trim(),
      picture: String(row?.picture ?? '').trim(),
      asset: String(row?.asset ?? '').trim(),
      seconds: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 100) / 100 : 0,
      ...(String(row?.notes ?? '').trim() ? { notes: String(row.notes).trim() } : {}),
      ...(String(row?.intent ?? '').trim() ? { intent: String(row.intent).trim() } : {}),
    }
  })
}

function mockRebuildStoryboardVersions(entry) {
  const state = mockState()
  const ids = Object.keys(entry.history).sort()
  entry.versions = ids
    .slice()
    .reverse()
    .map((id) => {
      const analysis = state.analyzeStoryboard(entry.history[id])
      return {
        id,
        current: entry.doc?.version === id,
        createdAtLabel: entry.labels[id] ?? '',
        rows: analysis.rows.length,
        seconds: analysis.totalSeconds,
        missing: analysis.missingAssets.length,
        note: entry.notes[id] ?? '',
      }
    })
}

function mockGetStoryboard(slug) {
  const entry = mockStoryboardEntry(slug)
  return { storyboard: clone(entry.doc), versions: clone(entry.versions) }
}

function mockSaveStoryboard(slug, rows, note) {
  const entry = mockStoryboardEntry(slug)
  const state = mockState()
  const normalized = state.analyzeStoryboard(mockNormalizeStoryboardRows(rows))
  const version = mockNextVersionId(entry.history)
  const label = shanghaiLabel()
  entry.history[version] = normalized.rows
  entry.labels[version] = label
  entry.notes[version] =
    typeof note === 'string' && note.trim() !== '' ? note.trim() : '工作台保存分镜'
  entry.doc = {
    version,
    rows: clone(normalized.rows),
    missingAssets: [...normalized.missingAssets],
    totalSeconds: normalized.totalSeconds,
    updatedAtLabel: label,
  }
  mockRebuildStoryboardVersions(entry)
  return { storyboard: clone(entry.doc), versions: clone(entry.versions) }
}

// ── 模型动作的 mock 输出（真实接口一次性返回；mock 里模拟流式，方便验证「最后 400 字」）──

const MOCK_MODEL_TEXT = {
  'write-copy': [
    '1. 手腕一撑地就响，你是不是也以为自己废了？先别急。',
    '2. 多数时候不是关节有问题，是支撑姿势不对，压力全压在手腕上。',
    '3. 我是开哥，跳了十年 breaking，手腕的坑我踩过太多次。',
    '4. 今天三个动作，把支撑练稳：内旋、外旋、前压抬起。',
    '5. 第一个，内旋压腕。手掌撑地，前臂固定，慢慢把重心压到拇指根部。',
    '6. 十次一组，每次停两秒，内侧有拉伸感就对了，别压到疼。',
    '7. 第二个，外旋。手背贴地，肘伸直，肩慢慢往前送。',
    '8. 这个动作练的是小臂外侧，撑地不稳的人这里通常没力。',
    '9. 第三个，前压抬起。跪坐，手背贴地，指尖朝前，用体重慢慢压。',
    '10. 记住：疼就停，麻就退，别硬扛。',
    '11. 练两周，你会感觉撑地那一下稳很多。片尾「手腕训练助手」有跟练版。',
  ].join('\n'),
  'review-copy': [
    '逐句看下来，三个问题必须先处理：',
    '',
    '1. 第 10 句「预防受伤」是硬禁词，平台审核会卡，改成「让撑地更稳」。',
    '2. 第 11 句同时有研究结论和两个数字，但没有出处：补出处，或者整句删掉。',
    '3. 第 12 句 46 字偏长，建议拆成两句，中间留一个 0.3 秒停顿。',
    '',
    '另外「——」读出来不自然，换成逗号；第 4 句的示范动作 key 顺序没问题。',
    '',
    '结论：改完上面三处再跑一次自检，预计 68 s 左右，预算内。',
  ].join('\n'),
  storyboard: [
    '| # | 场景 | 口播 | 画面 | 素材 | 时长（秒） |',
    '|---|---|---|---|---|---|',
    '| 1 | 开场钩子 | 手腕一撑地就响 | 手腕撑地特写 + 声音波纹 | scene-hook | 4.2 |',
    '| 2 | 常见误区 | 多数时候不是关节坏了 | 骨骼图标注「不是关节问题」 | scene-myth | 6.5 |',
    '| 3 | 自我介绍 | 我是开哥 | 开哥出镜 |  | 3.5 |',
    '| 4 | 三动作预告 | 今天三个动作 | 三个动作九宫格点亮 | scene-intro | 5 |',
    '| 5 | 动作一 内旋 | 第一个，内旋压腕 | 侧面机位 + 手腕角度高亮 | clip-pronation | 8 |',
    '| 6 | 次数提示 | 做十次，每次停两秒 | 数字字卡 10 × 2 s | card-reps-1 | 4 |',
    '| 7 | 动作二 外旋 | 第二个，外旋 | 顶视角手背贴地 | clip-supination | 8 |',
    '| 8 | 静音示范 |  | 小臂外侧慢镜头 | clip-forearm-close | 4 |',
    '| 9 | 动作三 前压 | 第三个，前压抬起 | 正面机位 | clip-extensor | 8.5 |',
    '| 10 | 错误示范 | 塌腕、耸肩 | 错误姿势红叉对比 |  | 5 |',
    '| 11 | 进度对比 | 练两周就稳很多 | 前后对比各 3 秒 | clip-progress | 6 |',
    '| 12 | 收尾 | 片尾有跟练版 | 片尾卡片 + 二维码 | card-cta | 5 |',
  ].join('\n'),
  'asset-spec': [
    '需新做的素材（2 条）：',
    '',
    '1. 素材 id：scene-myth',
    '   用途：解释「不是关节坏了」的误区，对应第 2 句口播。',
    '   画面：骨骼示意图 + 文字标注，几何正面，无人物动作。',
    '   时长建议：6.5 s，循环 1 次。',
    '',
    '2. 素材 id：clip-progress',
    '   用途：两周前后对比，对应第 11 句口播。',
    '   画面：左右分屏，各 3 s 支撑画面，keypoints 标注手腕角度。',
    '   机位：side 与 q34 各一版，帧率 30。',
    '',
    '其余行素材现成可复用：scene-hook、scene-intro、clip-pronation、clip-supination、clip-extensor、card-reps-1、card-cta。',
  ].join('\n'),
}

const MOCK_MODEL_USAGE = {
  'write-copy': { promptTokens: 812, completionTokens: 396, totalTokens: 1208 },
  'review-copy': { promptTokens: 934, completionTokens: 268, totalTokens: 1202 },
  storyboard: { promptTokens: 1046, completionTokens: 512, totalTokens: 1558 },
  'asset-spec': { promptTokens: 1180, completionTokens: 454, totalTokens: 1634 },
}

/** 同 core.modelTextToLines：只认「1. 口播句」这种行。 */
function mockModelTextToLines(text, existing = []) {
  const parsed = []
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const match = /^\s*(\d{1,3})\s*[.、)]\s*(.+)$/.exec(raw)
    if (match) parsed.push(match[2].trim())
  }
  return parsed.map((value, index) => ({
    key: existing[index]?.key ?? `L${index + 1}`,
    text: value,
    silent: null,
  }))
}

/** 同 core.modelTableToRows 的最小实现：解析 Markdown 分镜表。 */
function mockModelTableToRows(text) {
  const rows = []
  let header = null
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line.startsWith('|')) continue
    const cells = line
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim())
    if (cells.every((cell) => /^:?-{2,}:?$/.test(cell) || cell === '')) continue
    if (!header) {
      header = cells
      continue
    }
    const numbers = /-?\d+(?:\.\d+)?/.exec(cells[5] ?? '')
    rows.push({
      index: rows.length + 1,
      scene: cells[1] ?? '',
      copy: cells[2] ?? '',
      picture: cells[3] ?? '',
      asset: cells[4] ?? '',
      seconds: numbers ? Number(numbers[0]) : 0,
    })
  }
  return rows
}

function mockGetModel() {
  const state = mockState()
  if (!state.model) throw new Error('演示数据缺少 model（dev/mock.js 版本不一致）。')
  return { model: clone(state.model) }
}

async function mockRunModel(slug, action, input = {}, options = {}) {
  const state = mockState()
  const status = state.model
  if (!status || !status.available) {
    const error = new Error(status?.reason || '模型暂不可用：宿主没有配置可用的模型。')
    error.code = 'model-unavailable'
    throw error
  }
  const def = (status.actions ?? []).find((item) => item.id === action)
  if (!def) throw new Error(`未知的模型动作：${action}`)
  const full = MOCK_MODEL_TEXT[action]
  if (!full) throw new Error(`这个动作（${action}）在演示数据里没有输出。`)

  const onStream = typeof options.onStream === 'function' ? options.onStream : null
  if (onStream) {
    // mock 里切成 40 字一段往前推（约 1.3 s），用来验证「只显示最后 400 字」的流式区。
    for (let end = 40; end < full.length; end += 40) {
      await delay(160)
      onStream(full.slice(0, Math.min(end, full.length)))
    }
    await delay(120)
    onStream(full)
  } else {
    await delay(900)
  }

  const result = {
    ok: true,
    action,
    text: full,
    usage: clone(MOCK_MODEL_USAGE[action] ?? {}),
    model: status.model,
    saved: false,
  }
  if (action === 'write-copy') {
    const lines = mockModelTextToLines(full, mockCopyEntry(slug).doc.lines)
    result.proposal = { lines, metrics: mockAnalyze(lines).metrics }
  } else if (action === 'storyboard') {
    result.proposal = { rows: mockModelTableToRows(full) }
  }
  return result
}

// ── W4 mock 实现（配音 / 队列 / 时间线 / 素材；仍然一个网络请求都不发）──────

function round3(value) {
  return Math.round(value * 1000) / 1000
}

/** v003 → v004（时间线保存/重建都新建版本，永不覆盖）。 */
function bumpVersion(version) {
  const number = Number.parseInt(String(version ?? 'v000').replace(/^v/i, ''), 10)
  return `v${String(Number.isFinite(number) ? number + 1 : 1).padStart(3, '0')}`
}

/** mock 里"没配过音的句子"按 5 字/秒估一个时长（真机用 ffprobe 量，这里只要自洽）。 */
function estimateSeconds(text) {
  return round3(Math.max(1, String(text ?? '').length / 5))
}

function mockVoiceEntry(slug) {
  const state = mockState()
  if (!state.voice || typeof state.voice !== 'object') state.voice = {}
  let entry = state.voice[slug]
  if (!entry) {
    const voice = state.settings?.voiceZh ?? 'zh-CN-YunjianNeural'
    entry = {
      doc: {
        version: null,
        voice,
        rate: '+6%',
        pitch: '-2Hz',
        complete: false,
        totalSeconds: 0,
        updatedAtLabel: '',
        lines: [],
        pending: 0,
      },
      plan: {
        lang: 'zh',
        voice,
        rate: '+6%',
        pitch: '-2Hz',
        lines: [],
        todo: [],
        totalSeconds: 0,
      },
    }
    state.voice[slug] = entry
  }
  return entry
}

function mockGetVoice(slug) {
  mockFlowFlags(slug)
  const entry = mockVoiceEntry(slug)
  return { voice: clone(entry.doc), plan: clone(entry.plan) }
}

function mockQueueState() {
  const state = mockState()
  if (!state.queue || typeof state.queue !== 'object') {
    state.queue = { summary: { counts: {}, total: 0 }, jobs: [] }
  }
  if (!Array.isArray(state.queue.jobs)) state.queue.jobs = []
  return state.queue
}

/** 只暴露契约里的 JobView 字段（内部 _voiceSlug / _durationMs 之类不给界面）。 */
function mockJobView(job) {
  return {
    id: job.id,
    seq: job.seq ?? null,
    label: job.label,
    stage: job.stage ?? null,
    kind: job.kind ?? 'stage',
    status: job.status,
    attempts: job.attempts ?? 0,
    progress: job.progress ?? null,
    startedAt: job.startedAt ?? null,
    finishedAt: job.finishedAt ?? null,
    startedAtLabel: job.startedAtLabel ?? '',
    finishedAtLabel: job.finishedAtLabel ?? '',
    exitSummary: job.exitSummary ?? null,
    // W8：队列自己写的原因（失败/被中断/取消）+ 能不能重试，界面要能直接看到。
    error: job.error ?? null,
    canResume: ['failed', 'interrupted', 'cancelled'].includes(job.status),
  }
}

function mockQueueSummary(queue) {
  const counts = {}
  for (const job of queue.jobs) {
    if (job && typeof job.status === 'string') counts[job.status] = (counts[job.status] ?? 0) + 1
  }
  return { counts, total: queue.jobs.length }
}

/** 配音完成后把 voice 就地改成"全部已配"（模拟 CLI 跑完新版本落盘）。 */
function mockFinishVoice(slug) {
  const entry = mockVoiceEntry(slug)
  const doc = entry.doc
  const version = bumpVersion(doc.version)
  const lines = (Array.isArray(doc.lines) ? doc.lines : []).map((line) => {
    if (line.silent) return { ...line, status: 'silent', needRender: false }
    const durationSeconds = line.durationSeconds ?? estimateSeconds(line.text)
    const fileName = `${String(line.index).padStart(2, '0')}-${line.key}.wav`
    return {
      ...line,
      status: 'ready',
      needRender: false,
      fileExists: true,
      durationSeconds,
      url: mediaUrl(slug, `stages/voice/${version}/voice/zh/${fileName}`),
    }
  })
  entry.doc = {
    ...doc,
    version,
    lines,
    pending: 0,
    complete: true,
    totalSeconds: round3(lines.reduce((sum, line) => sum + (line.durationSeconds ?? 0), 0)),
    updatedAtLabel: shanghaiLabel(),
  }
  const state = mockState()
  entry.plan =
    typeof state.makeVoicePlan === 'function' ? state.makeVoicePlan(entry.doc) : entry.plan
  // 同 Host：配音跑完 = voice 阶段完成，顺手清掉「文案改过」的过期标记。
  try {
    const detail = findInternalDetail(slug)
    const stage = detail.project.stages.find((item) => item.id === 'voice')
    if (stage) {
      stage.state = 'done'
      stage.stateLabel = STATE_LABEL.done
      stage.version = version
      stage.note = '配音完成'
      stage.updatedAtLabel = shanghaiLabel()
      stage.stale = { stale: false }
      if (detail.project.stale && Object.prototype.hasOwnProperty.call(detail.project.stale, 'voice')) {
        delete detail.project.stale.voice
      }
      refreshProject(detail.project)
      syncBriefList(state, detail.project)
    }
  } catch {
    // 项目详情读不到不影响配音结果落盘
  }
}

/** 推进 mock 队列：queued → running → completed；返回时顺手刷新 summary。 */
function mockTickQueue(queue) {
  const now = Date.now()
  for (const job of queue.jobs) {
    if (!job || typeof job !== 'object') continue
    // W6 取消：运行中的任务写「取消信号」，下一次轮询按「ffmpeg 已收尾」落成 cancelled。
    if (job._cancelPending && job.status === 'running') {
      delete job._cancelPending
      job.status = 'cancelled'
      job.finishedAt = new Date(now).toISOString()
      job.finishedAtLabel = shanghaiLabel(new Date(now))
      job.error = 'cancelled'
      job.progress = {
        percent: Number(job.progress?.percent) || 0,
        line: '当前 ffmpeg 已收尾，已产出的文件保留',
      }
      job.exitSummary = {
        code: null,
        durationMs: job.startedAtMs ? now - job.startedAtMs : 0,
        stdoutTail: '任务被取消：当前 ffmpeg 已收尾，已产出的文件保留',
      }
      continue
    }
    if (job.status === 'queued') {
      job.status = 'running'
      job.startedAtMs = now
      job.error = null
      job.startedAt = new Date(now).toISOString()
      job.startedAtLabel = shanghaiLabel(new Date(now))
      job.attempts = 1
      job.progress = { percent: 0, line: '开始执行…' }
    }
    if (job.status !== 'running' || !job.startedAtMs) continue
    const durationMs = Number(job._durationMs) || 8000
    const ratio = Math.min(1, (now - job.startedAtMs) / durationMs)
    const steps = Array.isArray(job._steps) ? job._steps.filter(Boolean) : null
    if (ratio >= 1) {
      job.status = 'completed'
      job.finishedAt = new Date(now).toISOString()
      job.finishedAtLabel = shanghaiLabel(new Date(now))
      if (job._flowSlug) {
        job.progress = { percent: 100, line: job._flowKind === 'render' ? '完成：画面已渲好' : '完成：QC 通过' }
        job.exitSummary = { code: 0, durationMs: now - job.startedAtMs, stdoutTail: '', stderrTail: '' }
        mockFinishFlowJob(job)
        continue
      }
      if (steps) {
        const kind = job._w5Kind === 'mix' ? '混音' : '成片'
        job.progress = { percent: 100, line: `完成：${kind}已产出` }
        job.exitSummary = {
          code: 0,
          durationMs: now - job.startedAtMs,
          stdoutTail: `${kind}完成，已写入 out/ 并刷新版本指针`,
        }
        if (job._w5Slug) mockFinishW5(job._w5Slug, job._w5Kind)
        continue
      }
      const totalLines = Math.max(1, Number(job._total) || 1)
      job.progress = { percent: 100, line: `完成：${totalLines} 句已配好` }
      job.exitSummary = {
        code: 0,
        durationMs: now - job.startedAtMs,
        stdoutTail: '配音完成，已写入新版本',
      }
      if (job._voiceSlug) mockFinishVoice(job._voiceSlug)
      continue
    }
    if (steps) {
      const index = Math.min(steps.length - 1, Math.floor(ratio * steps.length))
      job.progress = {
        percent: Math.max(0, Math.min(99, Math.round(ratio * 100))),
        line: steps[index],
      }
      continue
    }
    const totalLines = Math.max(1, Number(job._total) || 1)
    const done = Math.min(totalLines, Math.floor(ratio * totalLines))
    const key = Array.isArray(job._keys) ? job._keys[Math.min(done, totalLines - 1)] : ''
    job.progress = {
      percent: Math.max(0, Math.min(99, Math.round(ratio * 100))),
      line: `第 ${Math.min(done + 1, totalLines)}/${totalLines} 句${key ? `：${key}.wav` : ''} 合成中…`,
    }
  }
  queue.summary = mockQueueSummary(queue)
}

function mockGetQueue() {
  const state = mockState()
  const produce = state.produceJob
  if (produce) {
    produce.polls = (produce.polls ?? 0) + 1
    if (produce.polls === 1) produce.progress = { percent: 40, line: '第 2/3 步：渲染' }
    else if (produce.polls === 2) produce.progress = { percent: 75, line: '第 3/3 步：QC' }
    else {
      produce.status = 'completed'
      produce.progress = { percent: 100, line: 'QC 已完成' }
      produce.finishedAt = new Date().toISOString()
    }
    return { jobs: [clone(produce)] }
  }

  const queue = mockQueueState()
  mockTickQueue(queue)
  return { summary: clone(queue.summary), jobs: queue.jobs.map((job) => clone(mockJobView(job))) }
}

function mockStartVoice(slug, options = {}) {
  const entry = mockVoiceEntry(slug)
  const plan = entry.plan ?? { lines: [], todo: [] }
  const lines = Array.isArray(plan.lines) ? plan.lines : []
  if (lines.length === 0) {
    return {
      queued: false,
      reason: '还没有可配音的文案：先去「文案」页保存一版，再来配音。',
      plan: clone(plan),
    }
  }
  const keys = Array.isArray(options.keys) ? options.keys.map(String).filter(Boolean) : []
  const todo = lines.filter((line) => line.needRender && !line.silent)
  if (todo.length === 0 && keys.length === 0 && !options.force) {
    return { queued: false, reason: '所有句子都已配好，无需重配。', plan: clone(plan) }
  }
  // keys 语义同 Host（第二轮）：传了 keys 就只重配这些句子，不传就是整批。
  const targets =
    keys.length > 0
      ? lines.filter((line) => keys.includes(line.key) && !line.silent)
      : todo.length > 0
        ? todo
        : lines.filter((line) => !line.silent)
  if (targets.length === 0) {
    return {
      queued: false,
      reason: `没有要重配的句子：文案里找不到这些 key（${keys.join('、') || '空'}）。`,
      plan: clone(plan),
    }
  }
  // 队列 label 口径同 Host：keys 覆盖整批 → 「重配整批」；只覆盖部分 → 「重配 N 句」。
  const label =
    keys.length > 0
      ? keys.length >= todo.length
        ? `重配整批 ${slug}（${keys.length} 句）`
        : `重配 ${keys.length} 句 ${slug}`
      : `配音 ${slug}（${plan.todo?.length ?? targets.length} 句）`
  const queue = mockQueueState()
  const seq = queue.jobs.reduce((max, job) => Math.max(max, Number(job.seq) || 0), 0) + 1
  const job = {
    id: `j-mock-${seq}`,
    seq,
    label,
    stage: 'voice',
    kind: 'stage',
    status: 'queued',
    attempts: 0,
    progress: { percent: 0, line: '已入队，等待执行…' },
    startedAt: null,
    startedAtLabel: '',
    finishedAt: null,
    finishedAtLabel: '',
    exitSummary: null,
    _voiceSlug: slug,
    _total: targets.length,
    _keys: targets.map((line) => line.key),
    _durationMs: 8000,
  }
  queue.jobs.unshift(job)
  queue.summary = mockQueueSummary(queue)
  return { queued: true, job: clone(mockJobView(job)), plan: clone(plan) }
}

function mockTimelineEntry(slug) {
  const state = mockState()
  if (!state.timeline || typeof state.timeline !== 'object') state.timeline = {}
  let entry = state.timeline[slug]
  if (!entry || !entry.doc) {
    entry = {
      doc: {
        version: null,
        fps: Number(state.settings?.fps) || 30,
        createdAtLabel: '',
        scenes: [],
        issues: [],
        totalSeconds: 0,
        ok: false,
      },
    }
    state.timeline[slug] = entry
  }
  return entry
}

function mockAnalyzeTimeline(scenes) {
  const state = mockState()
  if (typeof state.analyzeTimeline !== 'function') {
    throw new Error('演示数据缺少 analyzeTimeline（dev/mock.js 版本不一致，重新构建预览页再试）。')
  }
  return clone(state.analyzeTimeline(scenes))
}

function mockGetTimeline(slug) {
  const entry = mockTimelineEntry(slug)
  return { timeline: clone(entry.doc), card: mockTimelineCard(entry.doc) }
}

/** mock：timeline.py 卡结构（scenes 对象 / voice 带 speech / subs 数组 / cuts 对象），与真机 EP.947 同形。 */
function mockTimelineCard(doc) {
  const scenes = Array.isArray(doc?.scenes) ? doc.scenes : []
  if (scenes.length === 0) return null
  const card = { duration: 0, scenes: {}, voice: [], subs: [], cuts: {}, timelineVersion: doc?.version ?? 'mock' }
  scenes.forEach((scene, index) => {
    const start = Number(scene.start) || 0
    const end = Number(scene.end) || start
    card.scenes[scene.key] = [start, end]
    card.duration = Math.max(card.duration, end)
    if (scene.silent) return
    const s0 = Math.round((start + 0.3) * 100) / 100
    const s1 = Math.round(Math.max(s0, end - 0.25) * 100) / 100
    card.voice.push({ key: scene.key, file: `${String(index).padStart(2, '0')}-${scene.key}.wav`, start: s0, dur: Math.round((s1 - s0) * 100) / 100, speech: [s0, s1] })
    const text = String(scene.text || scene.key).replace(/[|^]/g, '')
    const mid = Math.round(((s0 + s1) / 2) * 100) / 100
    const parts = text.length > 12 ? [text.slice(0, Math.ceil(text.length / 2)), text.slice(Math.ceil(text.length / 2))] : [text]
    if (parts.length === 2) card.subs.push([parts[0], s0, mid, scene.key], [parts[1], mid, s1, scene.key])
    else card.subs.push([parts[0], s0, s1, scene.key])
    if (/^ex\d/.test(scene.key) && end - start > 3) card.cuts[scene.key] = { tc: Math.round((start + (end - start) * 0.55) * 1000) / 1000, aHold: Math.round((end - start) * 0.55 * 1000) / 1000 }
  })
  return card
}

/** 同 core.normalizeScenes：按 start 排序、补 duration、收敛小数。 */
function mockNormalizeTimelineScenes(raw) {
  if (!Array.isArray(raw)) throw new Error('时间线必须是数组')
  return raw
    .map((scene) => {
      const source = scene && typeof scene === 'object' ? scene : {}
      const start = round3(Math.max(0, Number(source.start) || 0))
      const end = round3(Math.max(start, Number(source.end) || 0))
      return {
        rawKey: typeof source.key === 'string' ? source.key.trim() : '',
        start,
        end,
        silent: Boolean(source.silent),
        text: String(source.text ?? ''),
        picture: String(source.picture ?? ''),
        asset: String(source.asset ?? ''),
        status: String(source.status ?? 'mapped'),
      }
    })
    .sort((a, b) => a.start - b.start)
    .map((scene, index) => ({
      index: index + 1,
      key: scene.rawKey || `scene-${index + 1}`,
      start: scene.start,
      end: scene.end,
      duration: round3(scene.end - scene.start),
      silent: scene.silent,
      text: scene.text,
      picture: scene.picture,
      asset: scene.asset,
      status: scene.status,
      peaks: [],
      audioPath: null,
    }))
}

/**
 * 波形是服务端按音频文件现算的（请求里不带 peaks），这里按 key 从上个版本复用；
 * 找不到就现造一份，避免保存后波形全空。
 */
function mockAttachPeaks(entry, scenes) {
  const state = mockState()
  const previous = new Map((entry.doc?.scenes ?? []).map((scene) => [scene.key, scene.peaks ?? []]))
  const makePeaks = typeof state.makePeaks === 'function' ? state.makePeaks : null
  return scenes.map((scene) => {
    if (scene.silent) return { ...scene, peaks: [] }
    const old = previous.get(scene.key)
    if (Array.isArray(old) && old.length > 0) return { ...scene, peaks: old.slice(0, 240) }
    return { ...scene, peaks: makePeaks ? makePeaks(scene.key, 160) : [] }
  })
}

/** 落成新版本并返回「读回来」的形状（保存和重建共用）。 */
function mockPersistTimeline(entry, scenes) {
  const analysis = mockAnalyzeTimeline(scenes)
  const version = bumpVersion(entry.doc?.version)
  entry.doc = {
    version,
    fps: Number(entry.doc?.fps) || 30,
    createdAtLabel: shanghaiLabel(),
    scenes: clone(scenes),
    issues: clone(analysis.issues),
    totalSeconds: analysis.totalSeconds,
    ok: analysis.ok,
  }
  return { built: version, timeline: clone(entry.doc) }
}

function mockBuildTimeline(slug) {
  const entry = mockTimelineEntry(slug)
  const voice = mockVoiceEntry(slug).doc
  const lines = Array.isArray(voice.lines) ? voice.lines : []
  if (lines.length === 0) throw new Error('还没有配音，先跑「配音」再生成时间线。')
  const previousByKey = new Map((entry.doc?.scenes ?? []).map((scene) => [scene.key, scene]))
  let cursor = 0
  const scenes = lines.map((line, index) => {
    const silent = Boolean(line.silent)
    const duration = silent ? line.silent : line.durationSeconds ?? estimateSeconds(line.text)
    const start = round3(cursor)
    const end = round3(start + duration)
    cursor = end + (silent ? 0 : 0.35)
    const previous = previousByKey.get(line.key) ?? null
    return {
      index: index + 1,
      key: line.key,
      start,
      end,
      duration: round3(duration),
      silent,
      text: line.text,
      picture: previous?.picture ?? '',
      asset: previous?.asset ?? '',
      status: previous?.status ?? 'mapped',
      peaks: [],
      audioPath: null,
    }
  })
  return mockPersistTimeline(entry, mockAttachPeaks(entry, scenes))
}

function mockSaveTimeline(slug, rawScenes) {
  const entry = mockTimelineEntry(slug)
  const normalized = mockNormalizeTimelineScenes(rawScenes)
  if (normalized.length === 0) throw new Error('时间线是空的，没什么可保存。')
  return mockPersistTimeline(entry, mockAttachPeaks(entry, normalized))
}

function mockGetAssets(slug) {
  const state = mockState()
  const doc = state.assets?.[slug]
  if (doc) {
    // 演示数据里没有真实媒体文件，而 dev 预览是 file:// 打开的：/video-workbench/media 必然 404，
    // 浏览器会给每个 <video>/<img> 往控制台打一条 ERR_FILE_NOT_FOUND。这里换成「加载得动（失败也静默）」
    // 的 data URI 替身，页面代码仍然统一用 `item.url`；真实 Host 返回的才是 /media?... 字节流地址。
    return {
      assets: clone({
        ...doc,
        items: (doc.items ?? []).map((item) => ({ ...item, url: mockAssetUrl(item) })),
      }),
    }
  }
  return {
    assets: {
      items: [],
      counts: { video: 0, image: 0, audio: 0 },
      total: 0,
      checks: [],
      missing: [],
      storyboardRows: 0,
      ok: true,
    },
  }
}

/** mock 素材替身：audio 给一段能播的静音 wav；video/image 给会静默失败的 data URI（页面显示占位）。 */
function mockAssetUrl(item) {
  if (item?.kind === 'audio') {
    const wav = mockSilenceWav()
    if (wav) return wav
  }
  if (item?.kind === 'image') return 'data:image/png;base64,'
  return 'data:video/mp4;base64,'
}

/** 现造一段 0.15 s 静音 wav 的 data URI（演示预览里 <audio controls> 能真的播）。 */
function mockSilenceWav() {
  if (typeof btoa !== 'function') return ''
  const sampleRate = 4000
  const samples = Math.round(sampleRate * 0.15)
  const dataSize = samples * 2
  const bytes = new Uint8Array(44 + dataSize)
  const view = new DataView(bytes.buffer)
  const ascii = (offset, text) => {
    for (let index = 0; index < text.length; index += 1) {
      bytes[offset + index] = text.charCodeAt(index)
    }
  }
  ascii(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  ascii(36, 'data')
  view.setUint32(40, dataSize, true)
  let binary = ''
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index])
  }
  try {
    return `data:audio/wav;base64,${btoa(binary)}`
  } catch {
    return ''
  }
}


// ── W5 mock 实现（成片 / 混音 / 渲染 / 质检 / 版本历史；仍然一个网络请求都不发）──

const EMPTY_FINAL_BUNDLE = {
  final: { exists: false },
  mix: { exists: false, timelineVersion: null, timelineSeconds: 0 },
  qc: { exists: false },
}

/** GET /final 的 mock：没有成片的项目（ep06/ep07）给一套空态。 */
const P4C_DEMO_FINAL = {
  final: {
    exists: true,
    file: 'out/breaking-sci-demo-zh-1080x1920.mp4',
    name: 'breaking-sci-demo-zh-1080x1920.mp4',
    url: '/video-workbench/media?project=ep05-wrist&rel=out%2Fdemo.mp4',
    mode: 'imported-run-video',
    durationSeconds: 68.08,
    picture: { source: 'imported-run', version: 'run:1796572931630' },
    mix: { version: 'v020@2026-12-09 10:15', timelineVersion: 'v020' },
  },
  mix: { version: 'v020@2026-12-09 10:15', timelineVersion: 'v020', lufs: -14.2, truePeak: -1.5 },
  qc: {
    exists: true,
    ok: true,
    passed: 22,
    total: 22,
    errors: [],
    warnings: [],
    checks: [
      { id: 'duration-timeline', label: '时长与时间线一致', ok: true, level: 'error', expected: '68.08s', actual: '68.08s' },
      { id: 'loudness', label: '整体响度', ok: true, level: 'error', expected: '−14 ±0.5 LUFS', actual: '-14.2 LUFS' },
      { id: 'true-peak', label: '真峰', ok: true, level: 'error', expected: '≤ −1.0 dBTP', actual: '-4.2 dBTP' },
      { id: 'audio-bitrate', label: '音频码率', ok: true, level: 'warn', expected: '≥ 160 kbps', actual: '172 kbps' },
    ],
  },
  placeholder: false,
}

function mockGetFinal(slug) {
  const demoFlag = typeof window !== 'undefined' && window.__VWB_MOCK_FINAL_DEMO__
  if (slug === 'ep05-wrist' && (demoFlag || !mockState().final?.[slug])) {
    const demo = clone(P4C_DEMO_FINAL)
    if (typeof window !== 'undefined' && window.__VWB_MOCK_FINAL_QC_FAIL__) {
      demo.qc.ok = false
      demo.qc.errors = ['loudness']
      demo.qc.checks = demo.qc.checks.map((item) => (item.id === 'loudness' ? { ...item, ok: false, actual: '-9.2 LUFS' } : item))
    }
    return demo
  }
  const state = mockState()
  const bundle = state.final?.[slug] ?? null
  if (!bundle) return { ...clone(EMPTY_FINAL_BUNDLE), placeholder: true }
  const final = bundle.final ?? { exists: false }
  return {
    final: clone(final),
    mix: clone(bundle.mix ?? EMPTY_FINAL_BUNDLE.mix),
    qc: clone(bundle.qc ?? { exists: false }),
    placeholder: final.exists ? final.mode === 'placeholder-subtitles' : true,
  }
}

/** 渲染 / 混音任务的假进度文案（真机是 CLI 的阶段日志，这里按阶段播）。 */
const MOCK_W5_STEPS = {
  render: ['准备：读时间线与混音…', '生成中文字幕块（ASS）…', 'ffmpeg 逐段渲帧 + 编码…', '抽 6 张关键帧拼图…'],
  mix: ['tighten 压停顿…', '按时间线拼音频…', '响度归一（-14 LUFS）…'],
  template: [
    '读模板段落（index.html）与文案键…',
    'Chromium 逐帧渲 3D 画面（1080×1920@30）…',
    'ffmpeg 编码 + 烧中文字幕…',
    '抽 6 张关键帧拼图…',
  ],
}

/** 入队一个渲染 / 混音任务（和 host 的 startRender / startMix 同形）。 */
function mockStartW5Job(slug, kind) {
  const queue = mockQueueState()
  const seq = queue.jobs.reduce((max, job) => Math.max(max, Number(job.seq) || 0), 0) + 1
  const job = {
    id: `j-w5-${kind}-${seq}`,
    seq,
    label: kind === 'mix' ? `混音 ${slug}` : `渲染成片 ${slug}`,
    stage: kind === 'mix' ? 'mux' : 'render',
    kind: 'stage',
    status: 'queued',
    attempts: 0,
    progress: { percent: 0, line: '已入队，等待执行…' },
    startedAt: null,
    startedAtLabel: '',
    finishedAt: null,
    finishedAtLabel: '',
    exitSummary: null,
    _w5Slug: slug,
    _w5Kind: kind,
    _steps: MOCK_W5_STEPS[kind],
    _durationMs: kind === 'mix' ? 7000 : 11000,
  }
  queue.jobs.unshift(job)
  queue.summary = mockQueueSummary(queue)
  return { queued: true, job: clone(mockJobView(job)) }
}

/** 渲染 / 混音跑完后就地刷新 mock 成片数据（模拟 CLI 落盘后的新读数）。 */
function mockFinishW5(slug, kind) {
  const state = mockState()
  const bundle = state.final?.[slug]
  if (!bundle) return
  const label = shanghaiLabel()
  if (kind === 'mix') {
    bundle.mix = {
      ...bundle.mix,
      exists: true,
      createdAt: label,
      file: bundle.mix?.file ?? 'out/mix-zh.wav',
      lufs: -14.3,
      truePeak: -1.5,
      stale: false,
    }
    bundle.final = {
      ...bundle.final,
      mix: {
        version: bumpVersion(bundle.final?.mix?.version ?? 'v010'),
        timelineVersion: bundle.final?.mix?.timelineVersion ?? bundle.mix.timelineVersion ?? null,
        lufs: -14.3,
        truePeak: -1.5,
        tightened: true,
      },
    }
    return
  }
  // 重新渲一版：文件名 / 抽帧图 / 时间都换新；旧的 QC 报告对应旧文件，
  // 所以回到「还没有质检报告」，逼着再点一次「跑质检」（真机也是这个行为）。
  const stamp = label.replace(/[: ]/g, '-')
  const base = `breaking-sci-ep05-zh-1080x1920-${stamp}`
  const templateMode = kind === 'template'
  bundle.final = {
    ...bundle.final,
    exists: true,
    createdAt: label,
    // 导入过 run 真画面的项目，重渲后模式保持不变（真机由 --picture run 决定）。
    // 模板渲染固定写 template-frames：画面由 TEMPLATE 逐帧渲出。
    mode: templateMode
      ? 'template-frames'
      : bundle.final?.mode === 'imported-run-video'
        ? 'imported-run-video'
        : 'placeholder-subtitles',
    file: `out/${base}.mp4`,
    name: `${base}.mp4`,
    contactSheet: `out/check/${base}-frames.jpg`,
    ...(templateMode
      ? {
          mix: {
            ...(bundle.final?.mix ?? {}),
            timelineVersion: bundle.mix?.timelineVersion ?? bundle.final?.mix?.timelineVersion ?? null,
          },
          recomposed: false,
        }
      : {}),
  }
  bundle.qc = { exists: false }
}

function mockRunQc(slug) {
  const state = mockState()
  const bundle = state.final?.[slug]
  if (!bundle || bundle.final?.exists !== true) {
    throw new Error('还没有成片：先渲染一版，再跑质检。')
  }
  const source = bundle.qcAfterRun ?? bundle.qc
  if (!source || source.exists !== true) {
    throw new Error('演示数据缺少质检报告（dev/mock.js 版本不一致，重新构建预览页再试）。')
  }
  const report = clone(source)
  report.createdAt = shanghaiLabel()
  bundle.qc = clone(report)
  return { report }
}

/** GET /versions 的 mock：没有版本的项目给空列表。 */
function mockGetVersions(slug) {
  const state = mockState()
  const bundle = state.versions?.[slug] ?? null
  if (!bundle) return { stages: [], history: [] }
  return { stages: clone(bundle.stages ?? []), history: clone(bundle.history ?? []) }
}

/** POST /versions 的 mock：只挪 current 指针，不删不覆盖（同 core.setCurrent）。 */
function mockSetCurrentVersion(slug, stageId, versionId) {
  const state = mockState()
  const bundle = state.versions?.[slug] ?? null
  const stage = (bundle?.stages ?? []).find((item) => item.id === stageId)
  const version = String(versionId ?? '')
  if (stageId === 'copy') {
    // 口播下拉与画布都读同一份文案；切指针不产出新稿、不改关卡。
    const entry = mockCopyEntry(slug)
    if (!Object.hasOwn(entry.history, version)) throw new Error(`版本不存在：copy/${version}`)
    const lines = entry.history[version]
    const { metrics, problems } = mockAnalyze(lines)
    entry.doc = { version, lines: clone(lines), metrics, problems, updatedAtLabel: entry.labels[version] ?? '' }
    mockRebuildCopyVersions(entry)
    const copyStage = mockProjectStageOf(slug, 'copy')
    if (copyStage) copyStage.version = version
    if (stage) {
      stage.current = version
      stage.versions = stage.versions.map((item) => ({ ...item, current: item.id === version }))
    }
    return { stage: stageId, current: version }
  }
  if (!bundle) throw new Error('这个项目还没有任何版本，不能切当前版本。')
  if (!stage) throw new Error(`项目里没有阶段「${stageId}」的版本记录。`)
  if (!(stage.versions ?? []).some((item) => item.id === version)) {
    throw new Error(`版本不存在：${stageId}/${version}（现有：${(stage.versions ?? []).map((item) => item.id).join('、') || '无'}）`)
  }
  stage.current = version
  stage.versions = stage.versions.map((item) => ({ ...item, current: item.id === version }))
  return { stage: stageId, current: version }
}

// ── W6 mock 实现（版本清理 / run 素材导入 / 队列取消；仍然一个网络请求都不发）──

/**
 * GET /import-run 的 mock：manifest 里补上 `video` / `url`（与 core.readImportedRun 同形）。
 * 默认数据里一个都没导入；其它项目没有 manifest → `{ exists: false }`。
 */
function mockGetImportedRun(slug) {
  const state = mockState()
  const manifest = state.importedRuns?.[slug] ?? null
  if (!manifest) return { run: { exists: false } }
  const video =
    (manifest.copied ?? []).find((item) => /video-only/.test(String(item.rel ?? ''))) ?? null
  return {
    run: {
      exists: Boolean(video),
      ...clone(manifest),
      video: video ? clone(video) : null,
      url: video ? 'data:video/mp4;base64,' : null,
    },
  }
}

/**
 * POST /import-run 的 mock：把 video-only.mp4 与参考成片「复制」进 assets/run-<lang>/，
 * 素材列表就地多出两条（真机是写文件后重新扫描 assets，这里直接改 mock 数据）。
 */
function mockImportRun(slug, options = {}) {
  const state = mockState()
  const from = String(options.from ?? '').trim()
  const lang = String(options.lang ?? '').toLowerCase() === 'en' ? 'en' : 'zh'
  if (from === '') throw new Error('缺少 run 目录路径（from）。')

  const runName = from.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || 'run'
  const copied = [
    { file: `assets/run-${lang}/video-only.mp4`, rel: `assets/run-${lang}/video-only.mp4`, bytes: 62_914_560 },
    {
      file: `assets/run-${lang}/${runName}-final.mp4`,
      rel: `assets/run-${lang}/${runName}-final.mp4`,
      bytes: 63_176_704,
    },
  ]
  const manifest = {
    importedAt: shanghaiLabel(),
    source: from,
    lang,
    copied,
    sourceMeta: {
      durationSeconds: 78.6,
      width: 1080,
      height: 1920,
      fps: 30,
      frames: 2358,
      hasAudio: false,
      framesInRun: 2358,
    },
    note: '只读源 run；这里复制的是 video-only.mp4（真画面、无音轨）与参考成片，帧序列没复制',
    dir: `${from.replace(/[\\/]+$/, '')}\\${lang}`,
  }
  if (!state.importedRuns || typeof state.importedRuns !== 'object') state.importedRuns = {}
  state.importedRuns[slug] = clone(manifest)

  const doc = state.assets?.[slug]
  if (doc) {
    const known = new Set((doc.items ?? []).map((item) => item.rel))
    const added = copied
      .filter((item) => !known.has(item.rel))
      .map((item) => ({
        id: `run-${lang}-${String(item.rel).split('/').pop().replace(/\.[^.]+$/, '')}`,
        file: String(item.rel).split('/').pop(),
        rel: item.rel,
        kind: 'video',
        bytes: item.bytes,
        modifiedAtLabel: shanghaiLabel(),
      }))
    if (added.length > 0) {
      doc.items = [...added, ...(doc.items ?? [])]
      doc.counts = { ...(doc.counts ?? {}), video: Number(doc.counts?.video ?? 0) + added.length }
      doc.total = doc.items.length
    }
  }

  return {
    imported: clone(manifest),
    run: { exists: true, ...clone(manifest), video: clone(copied[0]), url: 'data:video/mp4;base64,' },
  }
}

/**
 * POST /versions/prune 的 mock：`confirm !== true` 只出计划（dryRun），确认后才真的从列表删掉。
 * 规则和 core.pruneVersions 一致：每阶段永远保留 current + 最近 keep 个。
 */
function mockPruneVersions(slug, options = {}) {
  const state = mockState()
  const bundle = state.versions?.[slug] ?? null
  if (!bundle) throw new Error('这个项目还没有任何版本，不用清理。')

  const rawKeep = Number(options.keep)
  const keep = Math.min(20, Math.max(1, Number.isFinite(rawKeep) ? Math.trunc(rawKeep) : 3))
  const dryRun = options.confirm !== true

  const results = (bundle.stages ?? []).map((stage) => {
    const ids = (stage.versions ?? [])
      .map((item) => item.id)
      .sort((a, b) => String(a).localeCompare(String(b)))
    const keepSet = new Set(ids.slice(-keep))
    if (stage.current) keepSet.add(stage.current)
    const removed = ids.filter((id) => !keepSet.has(id))
    const kept = ids.filter((id) => keepSet.has(id))
    if (!dryRun && removed.length > 0) {
      stage.versions = (stage.versions ?? []).filter((item) => !removed.includes(item.id))
    }
    return { stage: stage.id, keep, current: stage.current, dryRun, kept, removed }
  })
  const removedTotal = results.reduce((sum, item) => sum + item.removed.length, 0)

  if (!dryRun && removedTotal > 0) {
    if (!Array.isArray(bundle.history)) bundle.history = []
    // 真机 core.pruneProject 是逐阶段删、逐阶段记一条 history；这里保持一致。
    for (const item of results) {
      if (item.removed.length === 0) continue
      bundle.history.unshift({
        at: new Date().toISOString(),
        atLabel: shanghaiLabel(),
        action: 'prune',
        stage: item.stage,
        version: null,
        note: `清理 ${item.removed.length} 个旧版本（保留 current + 最近 ${keep} 个）`,
        by: '开哥',
      })
    }
  }

  return { plan: { dryRun, stages: results, removedTotal }, versions: mockGetVersions(slug) }
}

/**
 * POST /queue { action: 'cancel' } 的 mock：排队中直接取消；运行中写「取消信号」，
 * 下一次轮询（mockTickQueue）按「ffmpeg 收尾」标记为 cancelled。
 */
function mockCancelJob(id) {
  const queue = mockQueueState()
  const job = queue.jobs.find((item) => item.id === id) ?? null
  if (!job) throw new Error(`任务不存在：${id}`)
  if (['completed', 'failed', 'cancelled', 'interrupted'].includes(job.status)) {
    return { changed: false, status: job.status, summary: clone(mockQueueSummary(queue)) }
  }
  if (job.status === 'queued') {
    job.status = 'cancelled'
    job.finishedAt = new Date().toISOString()
    job.finishedAtLabel = shanghaiLabel()
    job.error = 'cancelled before start'
    job.progress = { percent: 0, line: '排队中，没有开始跑' }
    queue.summary = mockQueueSummary(queue)
    return { changed: true, status: 'cancelled', summary: clone(queue.summary) }
  }
  job._cancelPending = true
  job.progress = {
    percent: Number(job.progress?.percent) || 0,
    line: '取消信号已发出，等当前 ffmpeg 收尾…',
  }
  queue.summary = mockQueueSummary(queue)
  return {
    changed: true,
    status: 'running',
    note: '取消信号已写入，等待 runner 收尾',
    summary: clone(queue.summary),
  }
}

// ── W8 mock 实现（素材单 / 样帧记录 / 工程搭建 / 画面合成 / 关键帧自查 / 重试）──

/** mock 里的阶段对象（mock 的 stages 是数组，不是 host 的 map）。 */
function mockStageOf(slug, stageId) {
  const entry = findInternalDetail(slug)
  return entry.project.stages.find((item) => item.id === stageId) ?? null
}

/** mock 里把某个阶段标成「跑过一版」：版本号 +1、state 按 host 的 completionState 走。 */
function mockMarkStageRan(slug, stageId, { note = '', state = 'done' } = {}) {
  const entry = findInternalDetail(slug)
  const stage = entry.project.stages.find((item) => item.id === stageId)
  if (!stage) throw new Error(`项目里没有阶段「${stageId}」。`)
  const version = bumpVersion(stage.version)
  const stamp = nowStamp()
  stage.version = version
  stage.state = state
  stage.stateLabel = STATE_LABEL[state] ?? STATE_LABEL.done
  stage.note = note
  stage.updatedAtLabel = stamp.atLabel
  // 同 core.completeStage：重跑一个阶段就清掉它的「过期」标记。
  if (entry.project.stale && Object.prototype.hasOwnProperty.call(entry.project.stale, stageId)) {
    delete entry.project.stale[stageId]
  }
  stage.stale = { stale: false }
  refreshProject(entry.project, stamp)
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: 'run',
    stage: stageId,
    version,
    note: note || `跑了一版 ${stageId}`,
    by: '工作台',
  })
  syncBriefList(mockState(), entry.project)
  return { version, stamp }
}

/**
 * 按 mock 的分镜 + 素材对账现造一份素材单（口径同 core.buildAssetSpec：
 * 有素材对账就用对账，没有就按分镜 wanted 全当缺）。
 */
function mockBuildAssetSpec(slug) {
  const state = mockState()
  const project = findInternalDetail(slug).project
  const storyboardDoc = state.storyboard?.[slug]?.doc ?? null
  const rows = Array.isArray(storyboardDoc?.rows) ? storyboardDoc.rows : []
  const checks = Array.isArray(state.assets?.[slug]?.checks) ? state.assets[slug].checks : []
  const entries =
    checks.length > 0
      ? checks.map((check, index) => ({
          index: index + 1,
          scene: rows[index]?.scene ?? check.key ?? '',
          copy: rows[index]?.copy ?? '',
          picture: rows[index]?.picture ?? '',
          wanted: check.wanted,
          seconds: rows[index]?.seconds ?? null,
          status: check.found ? 'ready' : 'missing',
          foundFile: check.found ? `assets/${check.wanted}` : null,
          note: check.found ? '' : '待 Pose-Hub 出片',
        }))
      : rows
          .map((row, index) => ({ row, index: index + 1 }))
          .filter((item) => String(item.row.asset ?? '').trim() !== '')
          .map(({ row, index }) => ({
            index,
            scene: String(row.scene ?? ''),
            copy: String(row.copy ?? ''),
            picture: String(row.picture ?? ''),
            wanted: String(row.asset).trim(),
            seconds: Number(row.seconds) || null,
            status: 'missing',
            foundFile: null,
            note: '待 Pose-Hub 出片',
          }))
  const missing = entries.filter((entry) => entry.status === 'missing')
  const ready = entries.filter((entry) => entry.status === 'ready')
  return {
    createdAt: shanghaiLabel() + ':00',
    title: project.title,
    episode: project.episode,
    spec: clone(project.spec),
    counts: { total: entries.length, ready: ready.length, missing: missing.length },
    entries,
    missing: missing.map((entry) => entry.wanted),
    assetsOnDisk: Array.isArray(state.assets?.[slug]?.items) ? state.assets[slug].items.length : 0,
    storyboardVersion: storyboardDoc?.version ?? null,
    markdown: '',
  }
}

function mockGetAssetSpec(slug) {
  const state = mockState()
  if (!state.assetSpec || typeof state.assetSpec !== 'object') state.assetSpec = {}
  const doc = state.assetSpec[slug] ?? null
  const stage = mockStageOf(slug, 'asset-spec')
  return {
    version: doc?.version ?? stage?.version ?? null,
    review: doc?.review ? clone(doc.review) : null,
    spec: mockBuildAssetSpec(slug),
  }
}

function mockGenerateAssetSpec(slug) {
  const state = mockState()
  if (!state.assetSpec || typeof state.assetSpec !== 'object') state.assetSpec = {}
  const spec = mockBuildAssetSpec(slug)
  const { version } = mockMarkStageRan(slug, 'asset-spec', {
    note: `素材单：要 ${spec.counts.total} 条 / 缺 ${spec.counts.missing}`,
    state: 'needs_review',
  })
  // 新版本目录里还没有 sample-review.json：review 必须重新记录（true 机也是如此）。
  state.assetSpec[slug] = { version, review: null }
  return { version, spec, review: null }
}

function mockRecordSampleReview(slug, options = {}) {
  const state = mockState()
  const by = String(options.by ?? '').trim()
  if (by === '') throw new Error('必须写清是谁看的样帧（默认「开哥」）。')
  if (!state.assetSpec || typeof state.assetSpec !== 'object') state.assetSpec = {}
  const doc = state.assetSpec[slug] ?? null
  const version = doc?.version ?? mockStageOf(slug, 'asset-spec')?.version ?? null
  if (!version) throw new Error('还没有素材单版本：先点「生成素材单」。')
  const stamp = nowStamp()
  const review = {
    by,
    at: stamp.atLabel + ':05 +08:00',
    version,
    note: String(options.note ?? '').trim(),
    samples: ['media/f000.png', 'media/f001.png', 'media/f002.png', 'media/f003.png'],
  }
  state.assetSpec[slug] = { ...(doc ?? {}), version, review }
  const entry = findInternalDetail(slug)
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: 'review-samples',
    stage: 'asset-spec',
    version,
    note: `样帧已看（${by}）${review.note ? `：${review.note}` : ''}`,
    by,
  })
  return { review: clone(review) }
}

function mockRunScaffold(slug, options = {}) {
  const src = String(options.src ?? '').trim()
  if (src === '') throw new Error('缺少 TEMPLATE src 路径（src）。')
  const { version } = mockMarkStageRan(slug, 'scaffold', { note: `从 ${src} 复制工程骨架` })
  return {
    version,
    manifest: {
      src,
      target: `stages/scaffold/${version}/src`,
      files: 42,
      copiedAt: shanghaiLabel(),
      note: '复制 TEMPLATE 的 src 与品牌资源，episode.json 按本期填',
    },
  }
}

function mockRunCompose(slug, options = {}) {
  const src = String(options.src ?? '').trim()
  if (src === '') throw new Error('缺少 TEMPLATE src 路径（src）。')
  const state = mockState()
  const lang = String(options.lang ?? '').toLowerCase() === 'en' ? 'en' : 'zh'
  const scenes = Array.isArray(state.timeline?.[slug]?.doc?.scenes)
    ? state.timeline[slug].doc.scenes.length
    : 0
  const { version } = mockMarkStageRan(slug, 'compose', {
    note: `写 assets/tl-${lang}.json（${scenes} 段）`,
  })
  return {
    version,
    manifest: {
      src,
      lang,
      timeline: state.timeline?.[slug]?.doc?.version ?? null,
      scenes,
      assets: Array.isArray(state.assets?.[slug]?.items) ? state.assets[slug].items.length : 0,
      wrote: [`assets/tl-${lang}.json`, `stages/compose/${version}/manifest.json`],
    },
  }
}

/** mock 拼图替身：用 SVG 画几格「关键帧」（真实环境是 out/check 下的 jpg 拼图）。 */
function mockContactSheetSvg(times) {
  const list = Array.isArray(times) && times.length > 0 ? times : [0.5, 12.4, 26.8, 41.2, 55.6, 70.1]
  const cols = Math.min(3, list.length)
  const rows = Math.ceil(list.length / cols)
  const cell = 160
  const boxes = list
    .map((time, index) => {
      const x = (index % cols) * cell
      const y = Math.floor(index / cols) * cell
      return (
        `<rect x="${x + 5}" y="${y + 5}" width="${cell - 10}" height="${cell - 10}" rx="8" fill="#2b3040"/>` +
        `<circle cx="${x + cell / 2}" cy="${y + cell / 2 - 14}" r="18" fill="#3b4254"/>` +
        `<text x="${x + cell / 2}" y="${y + cell / 2 + 34}" fill="#9aa1aa" font-size="15"` +
        ` font-family="monospace" text-anchor="middle">${time}s</text>`
      )
    })
    .join('')
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}"` +
    ` viewBox="0 0 ${cols * cell} ${rows * cell}">` +
    `<rect width="100%" height="100%" fill="#12151b"/>${boxes}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/**
 * mock 样帧替身：mediaUrl 在演示环境没有 Host 媒体路由，给一张 SVG 当缩略图
 * （真实环境返回 /video-workbench/media?...，<img> 拿到的是项目里的真 png/jpg）。
 */
function mockFrameMediaUri(rel) {
  const name = String(rel ?? '').split('/').pop() ?? ''
  const label = name.replace(/[<>&"]/g, '') || 'frame'
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">' +
    '<rect width="100%" height="100%" fill="#12151b"/>' +
    '<rect x="6" y="6" width="308" height="168" rx="10" fill="#2b3040"/>' +
    '<circle cx="160" cy="74" r="30" fill="#3b4254"/>' +
    '<text x="160" y="80" fill="#9aa1aa" font-size="13" font-family="monospace" text-anchor="middle">样帧替身</text>' +
    `<text x="160" y="128" fill="#7c8492" font-size="10" font-family="monospace" text-anchor="middle">${label}</text>` +
    '</svg>'
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** mock 关键帧自查：模板抽帧 / 从已导入视频抽帧都支持；图用 SVG 替身（真实环境是 jpg）。 */
function mockRunContactSheet(slug, options = {}) {
  const video = String(options.video ?? '').trim()
  const src = String(options.src ?? '').trim()
  if (video === '' && src === '') {
    throw new Error('关键帧自查需要 TEMPLATE src（src）或已渲好的视频（video）。')
  }
  const times =
    Array.isArray(options.times) && options.times.length > 0
      ? options.times
      : [0.5, 12.4, 26.8, 41.2, 55.6, 70.1]
  const mode = video === '' ? 'template' : 'from-video'
  const label = mode === 'from-video' ? '从已导入视频抽帧' : '模板抽帧'
  const { version } = mockMarkStageRan(slug, 'contact-sheet', {
    note: `关键帧 ${times.length} 张（${label}）：${times.join('/')}s`,
  })
  return {
    version,
    mode,
    times,
    frames: times.length,
    sheet: `out/check/contact-sheet-${String(version)}.jpg`,
    // 演示环境没有真实 jpg：给一张 SVG 拼图替身，页面照常用 sheetUrl 渲染缩略图。
    sheetUrl: mockContactSheetSvg(times),
  }
}

/** mock 重试：失败 / 被中断 / 已取消的任务重新入队（同 host 的 queue.resume）。 */
function mockResumeJob(id) {
  const queue = mockQueueState()
  const job = queue.jobs.find((item) => item.id === id) ?? null
  if (!job) throw new Error(`任务不存在：${id}`)
  if (!['failed', 'interrupted', 'cancelled'].includes(job.status)) {
    throw new Error(`只有失败/被中断/已取消的任务能重试（当前：${job.status}）。`)
  }
  const kind = job._w5Kind ?? (job.stage === 'mux' ? 'mix' : 'render')
  if (!job._voiceSlug && !job._w5Kind) {
    job._w5Kind = kind
    job._w5Slug = String(job.label ?? '').split(/\s+/).pop() || 'ep05-wrist'
    job._steps = MOCK_W5_STEPS[kind]
    job._durationMs = kind === 'mix' ? 7000 : 11000
  }
  job.status = 'queued'
  job.attempts = (Number(job.attempts) || 0) + 1
  job.finishedAt = null
  job.finishedAtLabel = ''
  job.startedAtMs = 0
  job.error = null
  job.exitSummary = null
  job.progress = { percent: 0, line: '已重新入队，等待执行…' }
  queue.summary = mockQueueSummary(queue)
  return { job: clone(mockJobView(job)), summary: clone(queue.summary) }
}

// ── W8 mock：从渲染机导入 RGB-alpha 素材（assets/pose/<id>/ + pose.json）──

/** 项目 src/template/assets 的 mock 路径（真机由 host service 拼）。 */
function mockAssetsDirOf(slug) {
  const state = mockState()
  const root = String(state.defaults?.projectsRoot ?? '').replace(/[\\/]+$/, '')
  return root ? `${root}\\${slug}\\src\\template\\assets` : `src/template/assets`
}

function mockGetImportedAssets(slug) {
  const state = mockState()
  const doc = state.importedAssets?.[slug] ?? null
  if (!doc || !Array.isArray(doc.ids) || doc.ids.length === 0) {
    return { assetsDir: mockAssetsDirOf(slug), exists: false, ids: [], actions: {} }
  }
  return {
    assetsDir: doc.assetsDir ?? mockAssetsDirOf(slug),
    exists: true,
    ids: clone(doc.ids),
    actions: clone(doc.actions ?? {}),
  }
}

/** 真机一次导入 30–60 s：mock 里留 1.4 s，让「导入中…」的禁用态在截图里看得到。 */
function mockImportAssets(slug, options = {}) {
  return delay(1400).then(() => {
    const state = mockState()
    const repo = String(options.repo ?? '').trim()
    const ref = String(options.ref ?? '').trim()
    const dir = String(options.dir ?? '').trim()
    if (repo === '' || ref === '' || dir === '') {
      throw new Error('素材导入需要 仓库路径 / ref / 交付目录 三个参数。')
    }
    const catalog = state.importPoseClips ?? {}
    const requested =
      Array.isArray(options.ids) && options.ids.length > 0
        ? options.ids.map(String)
        : Object.keys(catalog)
    const unknown = requested.filter((id) => !catalog[id])
    if (unknown.length > 0) {
      throw new Error(`交付清单里没有这些 id：${unknown.join('、')}（先看 index.json）`)
    }
    const slotAliases =
      options.slotAliases && typeof options.slotAliases === 'object' ? options.slotAliases : {}
    const actions = {}
    const clips = requested.map((id) => {
      const entry = clone(catalog[id])
      actions[id] = clone(entry)
      return {
        id,
        ...entry,
        kp: { joints: 17, frames: Number(entry.frames) || 0 },
      }
    })
    const slots = {}
    for (const [slot, sourceId] of Object.entries(slotAliases)) {
      if (!actions[sourceId]) {
        throw new Error(`slot 别名 ${slot} → ${sourceId}：导入结果里没有这个 id，先确认交付清单。`)
      }
      slots[slot] = { frames: actions[sourceId].frames, step: actions[sourceId].step, slotOf: sourceId }
      actions[slot] = { ...actions[sourceId], slotOf: sourceId }
    }
    const assetsDir = mockAssetsDirOf(slug)
    if (!state.importedAssets || typeof state.importedAssets !== 'object') state.importedAssets = {}
    state.importedAssets[slug] = {
      assetsDir,
      ids: Object.keys(actions),
      actions: clone(actions),
    }
    const bytes = clips.reduce((sum, clip) => sum + (Number(clip.frames) || 0) * 42_000, 512)
    return {
      assetsDir,
      report: {
        createdAt: shanghaiLabel() + ':00',
        source: `${repo} ${ref} ${dir}`,
        assetsDir,
        clips,
        slots,
        bytes,
      },
    }
  })
}

// ── W8 第二轮：模板段落元数据 / 按模板新建 / 模板渲染前置校验与去重 ─────────

/** GET /template 的 mock：段落元数据来自 dev/mock.js 的 `template`。 */
function mockTemplateInfo(src) {
  const state = mockState()
  const tpl = state.template
  if (!tpl || !Array.isArray(tpl.scenes)) {
    throw new Error('演示数据缺少 template（dev/mock.js 版本不一致，重新构建预览页再试）。')
  }
  const wanted = String(src ?? '').trim()
  const actual = String(tpl.src ?? '')
  if (wanted !== '' && wanted.replace(/[\\/]+$/, '') !== actual.replace(/[\\/]+$/, '')) {
    throw new Error(`模板缺少 index.html：${wanted}`)
  }
  return { src: actual, scenes: clone(tpl.scenes), keys: clone(tpl.keys ?? tpl.scenes.map((s) => s.key)) }
}

/** 同 core.validateCopyScenes：模板不认的 key / 一条都对不上 → 给出完整中文提示。 */
function mockValidateTemplateCopy(lines, scenes) {
  const templateKeys = new Set(scenes.map((scene) => scene.key))
  const nameOf = new Map(scenes.map((scene) => [scene.key, scene.name]))
  const copyKeys = (Array.isArray(lines) ? lines : []).map((line) => String(line?.key ?? '')).filter(Boolean)
  const unknown = copyKeys.filter((key) => !templateKeys.has(key))
  const used = copyKeys.filter((key) => templateKeys.has(key))
  const ok = unknown.length === 0 && used.length > 0
  if (ok) return { ok, unknown, used, message: '' }
  const describe = (key) => `${key}${nameOf.get(key) ? `（${nameOf.get(key)}）` : ''}`
  const parts = []
  parts.push('文案段落和模板对不上，模板渲染会出不了 3D 画面。')
  parts.push(`模板需要这些段落键：${scenes.map((scene) => describe(scene.key)).join('、')}`)
  if (copyKeys.length) parts.push(`你现在的文案键：${copyKeys.join('、')}`)
  if (unknown.length) {
    parts.push(
      `模板不认识的键：${unknown.join('、')}（请到「文案」页把它们改成模板段落键，或按模板新建项目）`,
    )
  }
  if (used.length === 0) parts.push('至少要有 1 个段落键与模板一致才能渲 3D。')
  return { ok, unknown, used, message: parts.join('\n') }
}

/** 模板渲染的 mock：先去重、再校验段落键，最后入队（同 Host 的 label 与去重口径）。 */
function mockStartTemplateRender(slug, options = {}) {
  const src = String(options.src ?? '').trim()
  if (src === '') throw new Error('模板渲染需要 TEMPLATE src 路径。')
  const tpl = mockTemplateInfo(src)
  const queue = mockQueueState()
  // 连点去重：同项目已有排队/运行中的模板渲染任务 → 直接返回它（Hark 2026-12-08 #3）。
  const existing = queue.jobs.find(
    (job) =>
      job?.label === `模板渲染成片 ${slug}` && ['queued', 'running'].includes(job.status),
  )
  if (existing) return { queued: true, deduped: true, job: clone(mockJobView(existing)) }

  const entry = mockCopyEntry(slug)
  const check = mockValidateTemplateCopy(entry.doc?.lines ?? [], tpl.scenes)
  if (!check.ok) {
    const error = new Error(check.message)
    error.code = 'operation-failed'
    error.status = 400
    throw error
  }
  const seq = queue.jobs.reduce((max, job) => Math.max(max, Number(job.seq) || 0), 0) + 1
  const job = {
    id: `j-tpl-${seq}`,
    seq,
    label: `模板渲染成片 ${slug}`,
    stage: 'render',
    kind: 'stage',
    status: 'queued',
    attempts: 0,
    progress: { percent: 0, line: '已入队，等待执行…' },
    startedAt: null,
    startedAtLabel: '',
    finishedAt: null,
    finishedAtLabel: '',
    exitSummary: null,
    _w5Slug: slug,
    _w5Kind: 'template',
    _steps: MOCK_W5_STEPS.template,
    _durationMs: 45_000,
  }
  queue.jobs.unshift(job)
  queue.summary = mockQueueSummary(queue)
  return { queued: true, job: clone(mockJobView(job)) }
}

// ── 导出的 API（与路由一一对应） ────────────────────────────────────────────

/** GET /bootstrap → { settings, projects, defaults } */
export async function getBootstrap() {
  if (isMockMode()) return offline(mockBootstrap)
  return request('/bootstrap')
}

/** GET /projects → { projects } */
export async function listProjects() {
  if (isMockMode()) return offline(() => ({ projects: clone(mockState().projects) }))
  return request('/projects')
}

/** 删除（软删，进「最近删除」）：POST /trash {op:'delete', slugs} → { deleted, failed, projects } */
export async function deleteProjects(slugs = []) {
  if (isMockMode()) {
    return offline(() => {
      const state = mockState()
      const set = new Set(slugs)
      state.trash = state.trash ?? []
      const deleted = []
      state.projects = state.projects.filter((item) => {
        if (!set.has(item.slug)) return true
        const id = `${item.slug}__${Date.now()}`
        state.trash.unshift({ id, slug: item.slug, episode: item.episode, title: item.title, deletedAtLabel: shanghaiLabel(), _project: item })
        deleted.push({ slug: item.slug, id })
        return false
      })
      return { deleted, failed: [], projects: clone(state.projects) }
    })
  }
  return request('/trash', { method: 'POST', body: { op: 'delete', slugs } })
}

/** 从「最近删除」恢复：POST /trash {op:'restore', ids} → { restored, failed, projects } */
export async function restoreProjects(ids = []) {
  if (isMockMode()) {
    return offline(() => {
      const state = mockState()
      const set = new Set(ids)
      const restored = []
      state.trash = (state.trash ?? []).filter((item) => {
        if (!set.has(item.id)) return true
        state.projects.unshift(item._project)
        restored.push({ id: item.id, slug: item.slug })
        return false
      })
      return { restored, failed: [], projects: clone(state.projects) }
    })
  }
  return request('/trash', { method: 'POST', body: { op: 'restore', ids } })
}

/** GET /trash → { items } */
export async function listTrash() {
  if (isMockMode()) {
    return offline(() => ({ items: clone((mockState().trash ?? []).map(({ _project, ...rest }) => rest)) }))
  }
  return request('/trash')
}

/** POST /projects → { project, seeded } */
export async function createProject(input = {}) {
  if (isMockMode()) return offline(() => mockCreateProject(input))
  return request('/projects', { method: 'POST', body: input })
}

/** GET /projects/<slug> → { project, history } */
export async function getProject(slug) {
  if (isMockMode()) return offline(() => mockGetProject(slug))
  return request(`/projects/${encodeURIComponent(slug)}`)
}

/** POST /projects/<slug>/approve → { project, history } */
export async function approveStage(slug, stage, note) {
  if (isMockMode()) return offline(() => mockApprove(slug, stage, note))
  return request(`/projects/${encodeURIComponent(slug)}/approve`, {
    method: 'POST',
    body: note ? { stage, note } : { stage },
  })
}

/** POST /projects/<slug>/reject → { project, history } */
export async function rejectStage(slug, stage, note) {
  if (isMockMode()) return offline(() => mockReject(slug, stage, note))
  return request(`/projects/${encodeURIComponent(slug)}/reject`, {
    method: 'POST',
    body: { stage, note },
  })
}

/** POST /projects/<slug>/brief → { project, brief } */
export async function saveBrief(slug, fields = {}) {
  if (isMockMode()) return offline(() => mockWriteBrief(slug, fields))
  return request(`/projects/${encodeURIComponent(slug)}/brief`, { method: 'POST', body: fields })
}

/** GET /projects/<slug>/history?limit= → { history } */
export async function getProjectHistory(slug, limit = 20) {
  if (isMockMode())
    return offline(() => ({
      history: clone(findInternalDetail(slug).history.slice(0, Math.max(1, limit))),
    }))
  const query = limit ? `?limit=${encodeURIComponent(limit)}` : ''
  return request(`/projects/${encodeURIComponent(slug)}/history${query}`)
}

/** GET /settings → { settings } */
export async function getSettings() {
  if (isMockMode()) return offline(() => ({ settings: clone(mockState().settings) }))
  return request('/settings')
}

/** POST /settings → { settings } */
export async function saveSettings(patch) {
  if (isMockMode()) return offline(() => mockSettingsUpdate(patch))
  return request('/settings', { method: 'POST', body: patch })
}

/** GET /stage-models → { catalog: {default, providers}, stageModels: {[stage]: {provider, model, effort}} } */
export async function getStageModels() {
  if (isMockMode()) {
    return offline(() => ({
      catalog: {
        default: { provider: 'opencode-go', model: 'deepseek-v4.1-flash', effort: null },
        providers: [
          { id: 'opencode-go', name: 'opencode-go', models: [{ id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash', efforts: [{ id: 'low', name: 'Low' }, { id: 'max', name: 'Max' }] }] },
        ],
      },
      stageModels: clone(mockState().stageModels ?? {}),
    }))
  }
  return request('/stage-models')
}

/** POST /stage-models {stage, provider, model, effort} | {stage, clear:true} → { stageModels } */
export async function setStageModel(stage, selection) {
  const body = selection ? { stage, provider: selection.provider, model: selection.model, effort: selection.effort ?? null } : { stage, clear: true }
  if (isMockMode()) {
    return offline(() => {
      const state = mockState()
      state.stageModels = { ...(state.stageModels ?? {}) }
      if (selection) state.stageModels[stage] = { provider: selection.provider, model: selection.model, effort: selection.effort ?? null }
      else delete state.stageModels[stage]
      return { stageModels: clone(state.stageModels) }
    })
  }
  return request('/stage-models', { method: 'POST', body })
}

/** GET /doctor → { checks: { name, ok, detail, fix }[] } */
export async function runDoctor() {
  if (isMockMode()) return offline(() => clone(mockState().doctor))
  return request('/doctor')
}

// ── W3：文案 / 分镜 / 模型 ──────────────────────────────────────────────────

/** GET /projects/<slug>/copy → { copy: CopyDoc, versions: CopyVersion[] } */
export async function getCopy(slug) {
  if (isMockMode()) return offline(() => mockGetCopy(slug))
  return request(`/projects/${encodeURIComponent(slug)}/copy`)
}

/** POST /projects/<slug>/copy → { copy, versions }（新版本，永不覆盖） */
export async function saveCopy(slug, lines, note, options = {}) {
  if (isMockMode()) return offline(() => mockSaveCopy(slug, lines, note))
  const body = { lines }
  if (options.review === true) body.review = true
  if (typeof note === 'string' && note.trim() !== '') body.note = note.trim()
  return request(`/projects/${encodeURIComponent(slug)}/copy`, { method: 'POST', body })
}

/** POST /projects/<slug>/copy/sections {key,name} → { breaks, sections }（只改分组显示，不出新版） */
export async function setCopySection(slug, body = {}) {
  if (isMockMode()) return offline(() => ({ breaks: {}, sections: [] }))
  return request(`/projects/${encodeURIComponent(slug)}/copy/sections`, { method: 'POST', body })
}

/** POST /projects/<slug>/copy/analyze → { metrics, problems }（不落盘） */
export async function analyzeCopyDraft(slug, lines) {
  if (isMockMode()) return offline(() => mockAnalyze(lines))
  return request(`/projects/${encodeURIComponent(slug)}/copy/analyze`, {
    method: 'POST',
    body: { lines },
  })
}

/** POST /projects/<slug>/copy/check → { ok, report, files }（跑自检、写检查批次） */
export async function runCopyCheck(slug) {
  if (isMockMode()) return offline(() => mockRunCopyCheck(slug))
  return request(`/projects/${encodeURIComponent(slug)}/copy/check`, { method: 'POST', body: {} })
}

/** GET /projects/<slug>/copy/diff?from=&to= → { from, to, rows, summary } */
export async function getCopyDiff(slug, from, to) {
  if (isMockMode()) return offline(() => mockGetCopyDiff(slug, from, to))
  const query = new URLSearchParams()
  if (from) query.set('from', from)
  if (to) query.set('to', to)
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return request(`/projects/${encodeURIComponent(slug)}/copy/diff${suffix}`)
}

/** GET /projects/<slug>/storyboard → { storyboard: StoryboardDoc, versions } */
export async function getStoryboard(slug) {
  if (isMockMode()) return offline(() => mockGetStoryboard(slug))
  return request(`/projects/${encodeURIComponent(slug)}/storyboard`)
}

/** POST /projects/<slug>/storyboard → { storyboard, versions }（新版本） */
export async function saveStoryboard(slug, rows, note, options = {}) {
  if (isMockMode()) return offline(() => mockSaveStoryboard(slug, rows, note))
  const body = { rows, ...(options.confirm ? { confirm: true } : {}) }
  if (typeof note === 'string' && note.trim() !== '') body.note = note.trim()
  return request(`/projects/${encodeURIComponent(slug)}/storyboard`, { method: 'POST', body })
}

/** GET /model → { model: ModelStatus } */
export async function getModelStatus() {
  if (isMockMode()) return offline(() => mockGetModel())
  return request('/model')
}

/**
 * POST /projects/<slug>/model → { ok, action, text, usage, savedVersion? }
 * `options.onStream(text)` 是给「有流式输出的接口」留的口子；当前 Host 一次性返回，
 * mock 模式下会分块推一次，方便预览「最后 400 字」的流式区。
 */
export async function runModel(slug, action, input = {}, options = {}) {
  if (isMockMode()) return offline(() => mockRunModel(slug, action, input, options))
  const body = { action }
  if (input && typeof input === 'object' && Object.keys(input).length > 0) body.input = input
  return request(`/projects/${encodeURIComponent(slug)}/model`, { method: 'POST', body })
}

// ── W4：配音 / 队列 / 时间线 / 素材 / 媒体 ─────────────────────────────────

/**
 * /video-workbench/media?... 的地址：媒体字节流路由，`<audio>/<video>/<img>` 直接当 src。
 * 空参数返回 ''（调用方据此禁用播放/预览按钮，而不是拼一个必然 404 的地址）。
 */
export function mediaUrl(project, rel) {
  const slug = String(project ?? '')
  const path = String(rel ?? '')
  if (slug === '' || path === '') return ''
  // mock 模式没有 Host 媒体路由：图片给一张 SVG 替身，预览页的 <img src> 一样能出缩略图；
  // 音频 / 视频保持原样（演示环境本来就播不了，不拿图片替身骗播放器）。
  if (isMockMode() && /\.(png|jpe?g|webp|gif)$/i.test(path)) return mockFrameMediaUri(path)
  return `${PREFIX}/media?project=${encodeURIComponent(slug)}&rel=${encodeURIComponent(path)}`
}

/** GET /projects/<slug>/voice → { voice: VoiceDoc, plan: VoicePlan } */
export async function getVoice(slug) {
  if (isMockMode()) return offline(() => mockGetVoice(slug))
  return request(`/projects/${encodeURIComponent(slug)}/voice`)
}

/**
 * POST /projects/<slug>/voice → { queued, job?, reason?, plan }
 * 只入队、不在请求里跑 TTS；`{force:true}` 是强制重配。第二轮起 Host 认 `keys`：
 * 传了只重配这些句子（写进 `--keys`），队列 label 按覆盖范围区分「重配整批 / 重配 N 句」；
 * 不传 keys 就是整批（label「配音 <slug>（N 句）」）。
 */
export async function startVoice(slug, options = {}) {
  if (isMockMode()) return offline(() => mockStartVoice(slug, options))
  const body = {}
  if (options.force) body.force = true
  if (Array.isArray(options.keys) && options.keys.length > 0) body.keys = options.keys
  return request(`/projects/${encodeURIComponent(slug)}/voice`, { method: 'POST', body })
}

/** GET /queue → { summary, jobs: JobView[] }（最近 40 条，最新在前） */
export async function getQueue() {
  if (isMockMode()) return offline(() => mockGetQueue())
  return request('/queue')
}

/** GET /projects/<slug>/timeline?buckets=160 → { timeline: TimelineDoc } */
export async function getTimeline(slug, options = {}) {
  const buckets = Number(options.buckets) > 0 ? Math.round(Number(options.buckets)) : 160
  if (isMockMode()) return offline(() => mockGetTimeline(slug))
  return request(
    `/projects/${encodeURIComponent(slug)}/timeline?buckets=${encodeURIComponent(buckets)}`,
  )
}

/** POST /projects/<slug>/timeline { mode: 'build' } → { built, timeline } */
export async function buildTimeline(slug) {
  if (isMockMode()) {
    return offline(() => {
      const result = mockBuildTimeline(slug)
      mockFlowFlags(slug).timeline = true
      return result
    })
  }
  return request(`/projects/${encodeURIComponent(slug)}/timeline`, {
    method: 'POST',
    body: { mode: 'build' },
  })
}

/** POST /projects/<slug>/timeline { scenes, note? } → { timeline }（新版本，永不覆盖） */
export async function saveTimeline(slug, scenes, note) {
  if (isMockMode()) return offline(() => mockSaveTimeline(slug, scenes))
  const body = { scenes: Array.isArray(scenes) ? scenes : [] }
  if (typeof note === 'string' && note.trim() !== '') body.note = note.trim()
  return request(`/projects/${encodeURIComponent(slug)}/timeline`, { method: 'POST', body })
}

/** GET /projects/<slug>/assets → { assets: AssetsDoc } */
export async function getAssets(slug) {
  if (isMockMode()) return offline(() => mockGetAssets(slug))
  return request(`/projects/${encodeURIComponent(slug)}/assets`)
}

// ── W5：成片 / 混音 / 渲染 / 质检 / 版本历史 ────────────────────────────────

/** GET /projects/<slug>/final → { final: FinalDoc, mix: MixDoc, qc: QcDoc, placeholder } */
export async function getFinal(slug) {
  if (isMockMode()) return offline(() => mockGetFinal(slug))
  return request(`/projects/${encodeURIComponent(slug)}/final`)
}

/** POST /projects/<slug>/mix → { queued: true, job: JobView }（入队跑 CLI mix） */
export async function startMix(slug) {
  if (isMockMode()) return offline(() => mockStartW5Job(slug, 'mix'))
  return request(`/projects/${encodeURIComponent(slug)}/mix`, { method: 'POST', body: {} })
}

/**
 * POST /projects/<slug>/render → { queued: true, job: JobView }（入队跑 CLI render）
 * @param {string} slug
 * @param {{picture?: 'run'}} [options] picture:'run' 时用已导入的 run 真画面渲染
 */
export async function startRender(slug, options = {}) {
  if (isMockMode()) return offline(() => mockStartW5Job(slug, 'render'))
  return request(`/projects/${encodeURIComponent(slug)}/render`, { method: 'POST', body: options })
}

/** POST /projects/<slug>/qc → { report }（同步跑质检，几秒内返回完整报告） */
export async function runQc(slug) {
  if (isMockMode()) return offline(() => mockRunQc(slug))
  return request(`/projects/${encodeURIComponent(slug)}/qc`, { method: 'POST', body: {} })
}

/** GET /projects/<slug>/versions → { stages: StageVersions[], history: HistoryEntry[] } */
export async function getVersions(slug) {
  if (isMockMode()) return offline(() => mockGetVersions(slug))
  return request(`/projects/${encodeURIComponent(slug)}/versions`)
}

/** POST /projects/<slug>/versions { stage, version } → { stage, current }（只挪指针） */
export async function setCurrentVersion(slug, stage, version) {
  if (isMockMode()) return offline(() => mockSetCurrentVersion(slug, stage, version))
  return request(`/projects/${encodeURIComponent(slug)}/versions`, {
    method: 'POST',
    body: { stage, version },
  })
}

// ── W6：版本清理 / run 素材导入 / 队列取消 ────────────────────────────────

/**
 * POST /projects/<slug>/versions/prune → { plan, versions }
 * 不带 `confirm` 只返回计划（dryRun），带了才真删。`project: true` = 所有阶段一起清。
 */
export async function pruneVersions(slug, options = {}) {
  if (isMockMode()) return offline(() => mockPruneVersions(slug, options))
  const body = { keep: Number(options.keep) || 3, project: true }
  if (options.confirm === true) body.confirm = true
  return request(`/projects/${encodeURIComponent(slug)}/versions/prune`, {
    method: 'POST',
    body,
  })
}

/** GET /projects/<slug>/import-run → { run: { exists, video?, sourceMeta?, ... } } */
export async function getImportedRun(slug) {
  if (isMockMode()) return offline(() => mockGetImportedRun(slug))
  return request(`/projects/${encodeURIComponent(slug)}/import-run`)
}

/** POST /projects/<slug>/import-run { from, lang } → { imported, run }（只读源目录，复制进项目） */
export async function importRunFrom(slug, options = {}) {
  if (isMockMode()) return offline(() => mockImportRun(slug, options))
  return request(`/projects/${encodeURIComponent(slug)}/import-run`, {
    method: 'POST',
    body: {
      from: String(options.from ?? ''),
      lang: String(options.lang ?? '').toLowerCase() === 'en' ? 'en' : 'zh',
    },
  })
}

/** POST /queue { action: 'cancel', id } → { changed, status, note?, summary } */
export async function cancelQueueJob(id) {
  if (isMockMode()) return offline(() => mockCancelJob(id))
  return request('/queue', { method: 'POST', body: { action: 'cancel', id } })
}

// ── W8：素材单 / 样帧记录 / 工程搭建 / 画面合成 / 关键帧自查 / 队列重试 ────────

/** GET /projects/<slug>/asset-spec → { version, spec, review }（review 可能为 null） */
export async function getAssetSpec(slug) {
  if (isMockMode()) return offline(() => mockGetAssetSpec(slug))
  return request(`/projects/${encodeURIComponent(slug)}/asset-spec`)
}

/** POST /projects/<slug>/asset-spec → { version, spec, review }（生成素材单并进「待开哥确认」） */
export async function generateAssetSpec(slug) {
  if (isMockMode()) return offline(() => mockGenerateAssetSpec(slug))
  return request(`/projects/${encodeURIComponent(slug)}/asset-spec`, { method: 'POST', body: {} })
}

/** POST /projects/<slug>/review-samples { by, note? } → { review }（记录样帧谁看过） */
export async function recordSampleReview(slug, options = {}) {
  const by = String(options.by ?? '').trim()
  if (by === '') throw new Error('必须写清是谁看的样帧（默认「开哥」）。')
  const note = String(options.note ?? '').trim()
  if (isMockMode()) return offline(() => mockRecordSampleReview(slug, { by, note }))
  const body = { by }
  if (note !== '') body.note = note
  return request(`/projects/${encodeURIComponent(slug)}/review-samples`, {
    method: 'POST',
    body,
  })
}

/** POST /projects/<slug>/scaffold { src } → { version, manifest }（工程搭建） */
export async function runScaffold(slug, options = {}) {
  const src = String(options.src ?? '').trim()
  if (src === '') throw new Error('缺少 TEMPLATE src 路径（src）。')
  if (isMockMode()) return offline(() => mockRunScaffold(slug, { src }))
  return request(`/projects/${encodeURIComponent(slug)}/scaffold`, {
    method: 'POST',
    body: { src },
  })
}

/** POST /projects/<slug>/compose { src, lang? } → { version, manifest }（画面合成） */
export async function runCompose(slug, options = {}) {
  const src = String(options.src ?? '').trim()
  if (src === '') throw new Error('缺少 TEMPLATE src 路径（src）。')
  const lang = String(options.lang ?? '').toLowerCase() === 'en' ? 'en' : 'zh'
  if (isMockMode()) return offline(() => mockRunCompose(slug, { src, lang }))
  return request(`/projects/${encodeURIComponent(slug)}/compose`, {
    method: 'POST',
    body: { src, lang },
  })
}

/**
 * POST /projects/<slug>/contact-sheet → { version, mode, times, sheet }
 * 有 TEMPLATE src 用 `{ src }`；已经导入 run 视频就传 `{ video, times? }` 从视频抽帧。
 */
export async function runContactSheet(slug, options = {}) {
  const video = String(options.video ?? '').trim()
  const src = String(options.src ?? '').trim()
  if (video === '' && src === '') {
    throw new Error('关键帧自查需要 TEMPLATE src（src）或已渲好的视频（video）。')
  }
  const body = {}
  if (video !== '') body.video = video
  else body.src = src
  const times = Array.isArray(options.times)
    ? options.times.map(Number).filter((value) => Number.isFinite(value))
    : []
  if (times.length > 0) body.times = times
  if (isMockMode()) return offline(() => mockRunContactSheet(slug, body))
  return request(`/projects/${encodeURIComponent(slug)}/contact-sheet`, { method: 'POST', body })
}

/** POST /queue { action: 'resume', id } → { job, summary }（失败/中断/取消后重试） */
export async function resumeQueueJob(id) {
  if (isMockMode()) return offline(() => mockResumeJob(id))
  return request('/queue', { method: 'POST', body: { action: 'resume', id } })
}

/**
 * GET /projects/<slug>/import-assets → { assetsDir, exists, ids, actions }
 * 已经导入过的话给 assetsDir 与每个 clip 的 actions（frames/fps/step/box/revision）。
 */
export async function getImportedAssets(slug) {
  if (isMockMode()) return offline(() => mockGetImportedAssets(slug))
  return request(`/projects/${encodeURIComponent(slug)}/import-assets`)
}

/**
 * POST /projects/<slug>/import-assets { repo, ref, dir, ids?, slotAliases? }
 * → { report, assetsDir }（真机 30–60 s；sha256 校验不过会直接抛错停下）
 */
export async function importAssetsFrom(slug, options = {}) {
  const repo = String(options.repo ?? '').trim()
  const ref = String(options.ref ?? '').trim()
  const dir = String(options.dir ?? '').trim()
  if (repo === '' || ref === '' || dir === '') {
    throw new Error('素材导入需要 仓库路径 / ref / 交付目录 三个参数。')
  }
  const body = { repo, ref, dir }
  const ids = Array.isArray(options.ids)
    ? options.ids.map((item) => String(item).trim()).filter(Boolean)
    : []
  if (ids.length > 0) body.ids = ids
  if (options.slotAliases && typeof options.slotAliases === 'object') {
    const entries = Object.entries(options.slotAliases).filter(
      ([slot, source]) => String(slot).trim() !== '' && String(source).trim() !== '',
    )
    if (entries.length > 0) body.slotAliases = Object.fromEntries(entries)
  }
  if (isMockMode()) return offline(() => mockImportAssets(slug, body))
  return request(`/projects/${encodeURIComponent(slug)}/import-assets`, {
    method: 'POST',
    body,
  })
}

/**
 * GET /projects/<slug>/posehub?search=&pack=&channel=
 * → { pack, catalogSha, catalogShaPinned, channel, total, actions[] }
 */
export async function getPoseHubCatalog(slug, options = {}) {
  const query = new URLSearchParams()
  if (options.search) query.set('search', String(options.search))
  const packText = String(options.pack ?? '').trim()
  if (packText) {
    if (['dev', 'beta', 'stable'].includes(packText)) query.set('channel', packText)
    else query.set('pack', packText)
  }
  if (options.channel) query.set('channel', String(options.channel))
  if (options.limit) query.set('limit', String(options.limit))
  if (isMockMode()) return offline(() => mockPoseHubCatalog(slug, Object.fromEntries(query)))
  return request(`/projects/${encodeURIComponent(slug)}/posehub?${query.toString()}`)
}

/**
 * POST /projects/<slug>/posehub-import { ref, pack?, start?, count?, step?, target? }
 * → { id, pack, rev, entry, hands, assetsDir }
 */
export async function importFromPoseHub(slug, options = {}) {
  const ref = String(options.ref ?? '').trim()
  if (ref === '') throw new Error('请填写要导入的动作（id@rev，或从动作库里点「导入」）。')
  const body = { ref }
  if (options.pack) body.pack = String(options.pack)
  if (options.channel) body.channel = String(options.channel)
  for (const key of ['start', 'count', 'step']) {
    if (options[key] !== undefined && options[key] !== '' && Number.isFinite(Number(options[key]))) {
      body[key] = Number(options[key])
    }
  }
  if (options.target) body.target = String(options.target)
  if (isMockMode()) return offline(() => mockPoseHubImport(slug, body))
  return request(`/projects/${encodeURIComponent(slug)}/posehub-import`, { method: 'POST', body })
}

/** mock：动作库列表 */
function mockPoseHubCatalog(slug, query = {}) {
  const search = String(query.search ?? '').toLowerCase()
  const actions = [
    { id: 't-frog-stand', nameZh: '蛙立', revision: 't-frog-stand-r2-v24', mediaRevision: 'r2-v24', muscleGroupsZh: ['手腕'], equipmentZh: ['徒手'], frames: 240, fps: 30 },
    { id: 't-wall-handstand-hold', nameZh: '面墙靠墙倒立', revision: 't-wall-handstand-hold-r2-v40', mediaRevision: 'r2-v40', muscleGroupsZh: ['手腕'], equipmentZh: ['徒手'], frames: 240, fps: 30 },
    { id: 't-flare-side-hold', nameZh: '侧撑', revision: 't-flare-side-hold-r2-v18', mediaRevision: 'r2-v18', muscleGroupsZh: ['核心'], equipmentZh: ['徒手'], frames: 240, fps: 30 },
  ].filter((action) => !search || action.id.includes(search) || action.nameZh.includes(search))
  return {
    ok: true,
    pack: query.pack || 'r2-v44',
    catalogSha: 'aebb8ff664054fe9e0247d76cdb070ab7dcfa9866be0f8be6b1bb843284a8317',
    catalogShaPinned: true,
    channel: 'stable',
    total: 340,
    actions,
  }
}

/** mock：从 PoseHub 导入 */
function mockPoseHubImport(slug, body) {
  const [id, rev] = String(body.ref).split('@')
  return {
    ok: true,
    id: id || 't-frog-stand',
    pack: body.pack || 'r2-v39',
    rev: rev || 'r2-v24',
    catalogSha: 'ea8793e01664b79a753fceb9ad0b828ba033d3dfd044beec115c37626a8d0088',
    catalogShaPinned: false,
    entry: { frames: 30, fps: 10, step: 3, box: [0.067, 0.211, 0.932, 0.786], hands: Array.from({ length: 30 }, () => [[0.5, 0.8]]) },
    hands: 30,
    assetsDir: `projects/${slug}/src/template/assets`,
  }
}

// ── W8：模板段落元数据 + 模板渲染（TEMPLATE 自己逐帧渲画面 + 烧我们自己的字幕）──

/**
 * GET /template?src= → { src, keys, scenes }
 * 不传 src 用默认模板（Host 的 `workbench/TEMPLATE/src`）。模板段落是自动从 index.html 抽的。
 *
 * 兼容两种 Host 路由：接口文档写的是 `GET /video-workbench/template[?src=]`，当前 Host 实现把
 * 同一个 handler 挂在 `GET /video-workbench/projects/<slug>/template`（slug 只是占位、不解析项目）。
 * 先按文档路由请求，失败再退回占位 slug 的那条，保证真机也能读到模板段落。
 */
export async function getTemplate(src, options = {}) {
  const value = String(src ?? '').trim()
  const query = value === '' ? '' : `?src=${encodeURIComponent(value)}`
  if (isMockMode()) return offline(() => mockTemplateInfo(value))
  try {
    return await request(`/template${query}`)
  } catch (error) {
    const probe = encodeURIComponent(String(options.slug ?? '').trim() || 'template-probe')
    try {
      return await request(`/projects/${probe}/template${query}`)
    } catch {
      throw error
    }
  }
}

/**
 * POST /projects/<slug>/template-render { src, force? } → { job, summary }
 * 产物是 `template-frames` 成片：画面由 TEMPLATE src 逐帧渲，字幕仍烧工作台自己的，
 * 不需要导入 run 画面（等同 CLI `vwb render --picture template --reuse-mix`）。
 *
 * 段落键和模板对不上时 Host 返回 400（`error.status === 400`），`error.message` 是
 * 「模板需要这些段落键… / 你现在的文案键… / 请到「文案」页改成模板段落键」的完整多行提示，
 * 界面必须原样展示（不能统一改写成「工作台操作未完成」）。
 * 同项目已有排队/运行中的模板渲染时返回 `{ queued:true, deduped:true, job }`。
 */
export async function startTemplateRender(slug, options = {}) {
  const src = String(options.src ?? '').trim()
  if (src === '') throw new Error('模板渲染需要 TEMPLATE src 路径。')
  if (isMockMode()) return offline(() => mockStartTemplateRender(slug, { src }))
  return request(`/projects/${encodeURIComponent(slug)}/template-render`, {
    method: 'POST',
    body: { src },
  })
}

// ── W9：流水线工位（14 站）────────────────────────────────────────────────
//
// 和 Host 的 routes.js 一一对应（参数/返回见 packages/dsh-plugin/host/service.js）：
//  - GET  /projects/<slug>/stations              → { stations, summary }
//  - GET  /projects/<slug>/stations/<id>          → 站 + { stationMd, example, task, versions }
//  - POST /projects/<slug>/stations/<id>/claim    { by }       → { station, taskFile, task }
//  - POST /projects/<slug>/stations/<id>/submit   { note }     → { version, files, status, checks, reason, view }
//  - POST /projects/<slug>/stations/<id>/check                  → { version, results, status, view }
//  - POST /projects/<slug>/stations/<id>/reject   { note }     → { station, record, view }
//  - POST /projects/<slug>/stations/<id>/approve  { note }     → { station, record, view }
//  - POST /projects/<slug>/stations/<id>/run      {}           → { queued, job?, message? }
// 失败统一是 400 `{ ok:false, message }`，request() 会把它变成 Error(message) 原样抛给界面。

/** GET /projects/<slug>/stations → { stations: Station[], summary: { counts } } */
export async function getStations(slug) {
  if (isMockMode()) return offline(() => mockGetStations(slug))
  return request(`/projects/${encodeURIComponent(slug)}/stations`)
}

/** GET /projects/<slug>/stations/<id> → 站 + 工位卡全文 / 示例 / 任务包 / 版本 */
export async function getStation(slug, stationId) {
  if (isMockMode()) return offline(() => mockGetStation(slug, stationId))
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}`,
  )
}

/** POST .../claim { by } → 领工位 = 生成任务包 + 状态置进行中。 */
export async function claimStation(slug, stationId, options = {}) {
  const body = { by: String(options.by ?? 'model').trim() || 'model' }
  if (isMockMode()) return offline(() => mockClaimStation(slug, stationId, body))
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/claim`,
    { method: 'POST', body },
  )
}

/** POST .../submit { note } → 快照输出成新版本并跑检查。 */
export async function submitStation(slug, stationId, options = {}) {
  const body = {}
  const note = String(options.note ?? '').trim()
  if (note !== '') body.note = note
  if (isMockMode()) return offline(() => mockSubmitStation(slug, stationId, body))
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/submit`,
    { method: 'POST', body },
  )
}

/** POST .../check → 只跑检查（不交件）。 */
export async function checkStation(slug, stationId) {
  if (isMockMode()) return offline(() => mockCheckStation(slug, stationId))
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/check`,
    { method: 'POST', body: {} },
  )
}

/** POST .../reject { note } → 开哥退回（必须写原因）。 */
export async function rejectStation(slug, stationId, note) {
  const body = { note: String(note ?? '').trim() }
  if (isMockMode()) return offline(() => mockRejectStation(slug, stationId, body.note))
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/reject`,
    { method: 'POST', body },
  )
}

/** POST .../approve { note } → 开哥通过（确认点）。 */
export async function approveStation(slug, stationId, note) {
  const body = {}
  const text = String(note ?? '').trim()
  if (text !== '') body.note = text
  if (isMockMode()) return offline(() => mockApproveStation(slug, stationId, body.note))
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/approve`,
    { method: 'POST', body },
  )
}

/** POST .../run {} → 自动工位：入队（配音/渲染/混音）或同步跑（QC/时间线/归档）。 */
export async function runStation(slug, stationId) {
  if (isMockMode()) return offline(() => mockRunStation(slug, stationId))
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/run`,
    { method: 'POST', body: {} },
  )
}

// ── W9 mock 实现（dev/preview 用；形状与 Host 一致，状态存在 mock.pipeline.state）──

function pipelineMock() {
  const state = mockState()
  const pipeline = state.pipeline
  if (!pipeline) throw new Error('演示数据缺少流水线场景（dev/mock.js 的 pipeline）。')
  if (!pipeline.state) pipeline.state = {}
  return pipeline
}

/** 每个项目一份场景；第一次访问时按 mock.js 的场景生成，之后原地改（动作能连续演示）。 */
function mockPipelineScene(slug) {
  const pipeline = pipelineMock()
  if (!pipeline.state[slug]) pipeline.state[slug] = pipeline.sceneFor(slug)
  return pipeline.state[slug]
}

function mockPipelineCard(stationId) {
  const pipeline = pipelineMock()
  const card = pipeline.cards.find((item) => item.id === stationId)
  if (!card) {
    throw new Error(
      `没有这个工位：${stationId}（可用：${pipeline.cards.map((item) => item.id).join('、')}）`,
    )
  }
  return card
}

function mockPipelineStatusLabel(status) {
  return pipelineMock().statusLabel?.[status] ?? status ?? ''
}

/** 项目目录（和 Host 的 project.dir 同形，Windows 路径）。 */
function mockPipelineRoot(slug) {
  const state = mockState()
  const root = state.settings?.projectsRoot ?? state.defaults?.projectsRoot ?? 'projects'
  return `${root}\\${slug}`
}

function mockPipelineTaskFile(slug, stationId) {
  return `${mockPipelineRoot(slug)}\\stations-run\\${stationId}\\task.md`
}

/** v003 → ['v001', 'v002', 'v003']（版本永不覆盖）。 */
function mockPipelineVersions(record) {
  const match = /^v(\d+)$/.exec(String(record?.version ?? ''))
  if (!match) return []
  const last = Number(match[1])
  return Array.from({ length: last }, (_, index) => `v${String(index + 1).padStart(3, '0')}`)
}

function mockNextStationVersion(current) {
  const match = /^v(\d+)$/.exec(String(current ?? ''))
  return `v${String(match ? Number(match[1]) + 1 : 1).padStart(3, '0')}`
}

/** 工位视图（同 host/service.js 的 stationViewJson）。 */
function mockPipelineView(scene, card) {
  const record = scene.records[card.id] ?? {}
  const deps = card.deps.map((id) => ({
    id,
    status: scene.records[id]?.status ?? 'open',
    version: scene.records[id]?.version ?? null,
  }))
  const blockedBy = deps.filter((dep) => dep.status !== 'passed')
  return {
    id: card.id,
    number: card.number,
    name: card.name,
    kind: card.kind,
    confirm: card.confirm,
    purpose: '',
    status: record.status ?? 'open',
    statusLabel: mockPipelineStatusLabel(record.status ?? 'open'),
    version: record.version ?? null,
    claimedBy: record.claimedBy ?? null,
    reason: record.reason ?? '',
    deps,
    ready: blockedBy.length === 0,
    blockedBy,
    checks: record.checks ?? [],
    // 同 host/service.js：交件次数 / 上游问题标记 / 确认点原因（暂时可能为空）。
    attempts: record.attempts ?? 0,
    flagged: Boolean(record.flagged),
    needsConfirmReason: record.needsConfirmReason ?? '',
    inputs: [...card.inputs],
    outputs: [...card.outputs],
    updatedAtLabel: record.updatedAtLabel ?? scene.updatedAtLabel ?? '',
    taskFile: mockPipelineTaskFile(scene.slug, card.id),
  }
}

function mockGetStations(slug) {
  const scene = mockPipelineScene(slug)
  const pipeline = pipelineMock()
  return {
    ok: true,
    stations: pipeline.cards.map((card) => mockPipelineView(scene, card)),
    summary: pipeline.summaryOf(scene),
  }
}

function mockGetStation(slug, stationId) {
  const scene = mockPipelineScene(slug)
  const pipeline = pipelineMock()
  const card = mockPipelineCard(stationId)
  const view = mockPipelineView(scene, card)
  const record = scene.records[card.id] ?? {}
  return {
    ok: true,
    ...view,
    stationMd: pipeline.markdown(card),
    example: pipeline.example(card),
    task: record.task ?? '',
    versions: mockPipelineVersions(record),
    taskFile: view.taskFile,
  }
}

/** 上游出新版本 → 下游（含间接）全部过期（同 core.expireDownstream：没做过的站不算过期）。 */
function mockExpireDownstream(scene, card) {
  const queue = [...(card.downstream ?? [])]
  const seen = new Set()
  while (queue.length > 0) {
    const id = queue.shift()
    if (!id || seen.has(id)) continue
    seen.add(id)
    const record = scene.records[id]
    if (record && record.status !== 'expired' && !(record.status === 'open' && !record.version)) {
      record.status = 'expired'
    }
    const next = mockPipelineCard(id)
    queue.push(...(next.downstream ?? []))
  }
}

function mockSetRecord(scene, card, patch) {
  const record = scene.records[card.id] ?? {}
  Object.assign(record, patch, { updatedAtLabel: shanghaiLabel() })
  scene.records[card.id] = record
  return record
}

function mockClaimStation(slug, stationId, body = {}) {
  const scene = mockPipelineScene(slug)
  const card = mockPipelineCard(stationId)
  const view = mockPipelineView(scene, card)
  if (!view.ready) {
    const missing = view.blockedBy
      .map((dep) => `${dep.id}（${mockPipelineStatusLabel(dep.status)}）`)
      .join('、')
    throw new Error(`前置工位还没通过，不能领：${missing}`)
  }
  const record = scene.records[card.id]
  if (record.status === 'passed') {
    throw new Error(`工位 ${card.id} 已经通过；要重做请先点「退回」。`)
  }
  const by = String(body.by ?? 'model').trim() || 'model'
  const task = pipelineMock().task(card, slug)
  mockSetRecord(scene, card, { status: 'active', claimedBy: by, reason: '', task })
  return {
    ok: true,
    station: card.id,
    taskFile: mockPipelineTaskFile(slug, card.id),
    task,
  }
}

/** 交件 / 检查共用：跑检查并落状态（交件新建版本；只跑检查沿用当前版本）。 */
function mockRunPipelineChecks(scene, card, options = {}) {
  const checks = pipelineMock().checksFor(card)
  const failed = checks.filter((item) => !item.ok)
  const previousAttempts = scene.records[card.id]?.attempts ?? 0
  const attempts = failed.length > 0 ? previousAttempts + 1 : 0
  const flagged = failed.length > 0 && attempts >= 3
  const baseReason =
    failed.length > 0 ? failed.map((item) => `${item.id}：${item.msg}`).join('；') : ''
  const reason = failed.length > 0 && flagged ? `已交 ${attempts} 次仍未过，交开哥处理：${baseReason}` : baseReason
  const status =
    failed.length > 0 ? 'rejected' : card.confirm === true ? 'awaiting_confirm' : 'passed'
  const version = options.keepVersion
    ? scene.records[card.id]?.version
    : mockNextStationVersion(scene.records[card.id]?.version)
  mockSetRecord(scene, card, {
    version,
    checks,
    status,
    reason,
    attempts,
    flagged,
    needsConfirmReason:
      status === 'awaiting_confirm'
        ? `确认点：检查全过，等开哥在界面点「通过」（第 ${attempts + 1} 次交件）`
        : '',
  })
  if (failed.length === 0) mockExpireDownstream(scene, card)
  return { checks, failed, status, reason, version }
}

function mockSubmitStation(slug, stationId, options = {}) {
  const scene = mockPipelineScene(slug)
  const card = mockPipelineCard(stationId)
  const record = scene.records[card.id] ?? {}
  const view = mockPipelineView(scene, card)
  // 同 core.submitStation：前置没全通过（或已过期）不能交件。
  if (!view.ready) {
    const missing = view.blockedBy
      .map((dep) => `${dep.id}（${mockPipelineStatusLabel(dep.status)}）`)
      .join('、')
    throw new Error(`前置工位没通过（或已过期），不能交件：${missing}。先把上游重做通过。`)
  }
  // 产物是项目目录里的文件。归档站的「分支提交」不是文件；没交过件的站也没版本。
  if (card.id === 'S14-archive' || !record.version) {
    throw new Error(
      `没找到任何输出文件（工位 ${card.id} 需要：${card.outputs.join('、')}；写到项目目录对应路径后再交件）。`,
    )
  }
  const result = mockRunPipelineChecks(scene, card)
  return {
    ok: true,
    station: card,
    version: result.version,
    versionDir: `${mockPipelineRoot(slug)}\\stations\\${card.id}\\${result.version}`,
    files: [...card.outputs],
    status: result.status,
    checks: result.checks,
    reason: result.reason,
    view: mockPipelineView(scene, card),
  }
}

function mockCheckStation(slug, stationId) {
  const scene = mockPipelineScene(slug)
  const card = mockPipelineCard(stationId)
  const record = scene.records[card.id] ?? {}
  if (!record.version) {
    throw new Error(`工位 ${card.id} 还没交件，没有可检查的版本。`)
  }
  const result = mockRunPipelineChecks(scene, card, { keepVersion: true })
  if (result.failed.length > 0) {
    // Host 侧 check 的返回会被 {ok:false,message} 覆盖，request() 直接抛错——这里同口径。
    throw new Error(result.reason)
  }
  return {
    ok: true,
    version: result.version,
    results: result.checks,
    status: result.status,
    view: mockPipelineView(scene, card),
  }
}

function mockRejectStation(slug, stationId, note) {
  const scene = mockPipelineScene(slug)
  const card = mockPipelineCard(stationId)
  const text = String(note ?? '').trim()
  if (text === '') throw new Error('退回必须写原因（--note）。')
  const record = mockSetRecord(scene, card, { status: 'rejected', reason: text })
  return {
    ok: true,
    station: card,
    record: { ...record },
    view: mockPipelineView(scene, card),
  }
}

function mockApproveStation(slug, stationId, note) {
  const scene = mockPipelineScene(slug)
  const card = mockPipelineCard(stationId)
  const record = scene.records[card.id] ?? {}
  // 同 core.approveStation：只有停在「待开哥确认」的站能点通过。
  if (record.status !== 'awaiting_confirm') {
    throw new Error(
      `工位 ${card.id} 不是「待开哥确认」状态（当前：${mockPipelineStatusLabel(record.status)}）。`,
    )
  }
  const next = mockSetRecord(scene, card, { status: 'passed', reason: '' })
  if (String(note ?? '').trim() !== '') next.note = String(note).trim()
  return {
    ok: true,
    station: card,
    record: { ...next },
    view: mockPipelineView(scene, card),
  }
}

function mockRunStation(slug, stationId) {
  const card = mockPipelineCard(stationId)
  const at = shanghaiLabel()
  switch (card.id) {
    case 'S05-import':
      return {
        ok: true,
        queued: false,
        message:
          '素材导入请到「素材」页：PoseHub 动作库 / 导入交付 / App 动画，导入后回来「交件」。',
      }
    case 'S06-voice':
      return {
        ok: true,
        queued: true,
        job: { id: `job-voice-${Date.now()}`, label: `配音 ${slug}（58 句）`, status: 'queued', seq: 42, createdAtLabel: at },
      }
    case 'S07-timeline':
      return {
        ok: true,
        queued: false,
        message: '时间线已按配音重建：assets/tl-zh.json 写入 v004（总长 74.9 s，tag 2.6 s）。',
      }
    case 'S10-render':
      return {
        ok: true,
        queued: true,
        job: { id: `job-render-${Date.now()}`, label: `渲染 ${slug}（zh·1080×1920）`, status: 'queued', seq: 43, createdAtLabel: at },
      }
    case 'S11-mix':
      return {
        ok: true,
        queued: true,
        job: { id: `job-mix-${Date.now()}`, label: `混音合成 ${slug}`, status: 'queued', seq: 44, createdAtLabel: at },
      }
    case 'S12-qc':
      return {
        ok: true,
        queued: false,
        message: '质检跑完：6/6 帧全 ok，3D 检出 0 处静默降级，QC 报告 0 fail。',
      }
    case 'S14-archive':
      return {
        ok: true,
        queued: false,
        message: '交付包已生成：deliver/EP.05-zh-20261208-1048/manifest.json（含 sha256，未对外发布）。',
      }
    default:
      throw new Error(
        `工位 ${card.id} 不是自动工位；模型工位请「领工位」生成任务包，模型写完再交件。`,
      )
  }
}

// ── UI v2 · P1 对话坞（只加不改：阶段 refs / 选中态 / 补丁预览与应用 / 对话模型）──
//
// 真实接口（host/routes.js 已实现）：
//   GET  /projects/<slug>/chat?stage=       → 阶段 refs + 关卡 + 选中
//   POST /projects/<slug>/chat/state        → { stage?, selected? }
//   POST /projects/<slug>/chat/preview      → 服务端校验 vwb-patch（不落盘）
//   POST /projects/<slug>/chat/apply        → 应用补丁，生成新版本，列受影响下游
//   POST /projects/<slug>/model             → 草稿文本（可能含 ```vwb-card / ```vwb-patch）
//
// mock 口径与 core/chat.js 一致：id 用原 key、before 必须全文匹配、只改选中 id；
// 预览/应用都在「服务端」（这里指 mock 层）校验，界面不自己判定。

const CHAT_STAGE_KEYS = Object.freeze(['topic', 'script', 'storyboard', 'preview', 'produce'])
const CHAT_PATCHABLE_STAGES = Object.freeze(['script', 'storyboard', 'preview'])
const CHAT_STAGE_LABEL = {
  topic: '选题',
  script: '口播稿',
  storyboard: '分镜',
  preview: '分镜预览',
  produce: '出片',
}
const CHAT_TOPIC_FIELDS = [
  { id: 'title', label: '标题' },
  { id: 'audience', label: '受众' },
  { id: 'hook', label: '钩子' },
  { id: 'claim', label: '论点' },
  { id: 'app', label: '片尾 App' },
  { id: 'style', label: '语言风格' },
]
const CHAT_STATION_OF_STAGE = {
  topic: 'S01-brief',
  script: 'S02-script',
  storyboard: 'S03-storyboard',
  preview: 'S09-review',
  produce: 'S12-qc',
}

function mockChatRuntime() {
  const state = mockState()
  if (!state.chatRuntime || typeof state.chatRuntime !== 'object') state.chatRuntime = {}
  return state.chatRuntime
}

/** 每个项目一份对话坞状态：{ stage, selected, lastPatch }（同 core.readChatState/writeChatState）。 */
function mockChatStateOf(slug) {
  findInternalDetail(slug)
  const runtime = mockChatRuntime()
  if (!runtime[slug]) runtime[slug] = { stage: null, selected: [], lastPatch: null }
  if (!Array.isArray(runtime[slug].selected)) runtime[slug].selected = []
  return runtime[slug]
}

function mockProjectStageOf(slug, id) {
  return findInternalDetail(slug).project.stages.find((stage) => stage.id === id) ?? null
}

function mockStationStatus(state) {
  if (state === 'done') return 'passed'
  if (state === 'needs_review') return 'awaiting_confirm'
  if (state === 'running') return 'active'
  if (state === 'failed') return 'rejected'
  return 'open'
}

/** 同 service.stageStates：5 个对话阶段各自的站状态。 */
function mockChatStageStatus(slug) {
  const brief = mockProjectStageOf(slug, 'brief')
  const copy = mockProjectStageOf(slug, 'copy')
  const board = mockProjectStageOf(slug, 'storyboard')
  const qc = mockProjectStageOf(slug, 'qc')
  const entry = (station, stage) => ({
    station,
    status: stage ? mockStationStatus(stage.state) : 'open',
    version: stage?.version ?? null,
    flagged: Boolean(stage?.stale?.stale),
    reason: stage?.note ?? '',
  })
  return {
    topic: entry('S01-brief', brief),
    script: entry('S02-script', copy),
    storyboard: entry('S03-storyboard', board),
    preview: entry('S09-review', board),
    produce: entry('S12-qc', mockProjectStageOf(slug, 'render') ?? qc),
  }
}

/**
 * 5 个关卡（P1.1）：定题 / 口播定稿 / 分镜定稿 / 预览通过 / 成片通过。
 * 口径同 core.gates：前三个看阶段/工位是否已定，preview 看逐镜是否全过，film 看成片是否已定。
 */
function mockChatGates(slug) {
  const state = (id) => mockProjectStageOf(slug, id)?.state === 'done'
  const progress = mockPreviewProgress(slug)
  const previewStage = state('preview')
  return {
    topic: state('brief'),
    script: state('copy'),
    storyboard: state('storyboard'),
    // 预览通过：逐镜全过 + 人点过（同 core.gates），不因 allPassed 自动算过
    preview:
      ((previewStage || mockState().chatRuntime?.[slug]?.previewConfirmed === true) && progress.allPassed) ||
      // 截图/演示用：预览页直接视为④已通过（只在 mock 生效）
      (typeof window !== 'undefined' && window.__VWB_MOCK_PREVIEW_PASSED__ === true),
    film: state('qc'),
  }
}

// ── UI v2 · P1.1 mock：④逐镜状态 + 对话历史落盘 ─────────────────────────────
//
// 形状对齐 core/chat.js 的 previewProgress / readChatHistory / appendChatMessage：
//  - 逐镜状态按 storyboard 的 scene 记（tag 不算），全过才 allPassed；
//  - 历史按项目+阶段存在 mock 运行时（刷新预览页会重新从 chatData.history 播种）；
//  - applyPatches 成功会追加一条 kind:'patch-adopted'，界面刷新后据此恢复「已采用」。

function mockPreviewShotKeys(slug) {
  const board = mockGetStoryboard(slug).storyboard
  return (board?.rows ?? [])
    .map((row) => String(row.scene ?? row.key ?? '').trim())
    .filter((key) => Boolean(key))
}

function mockPreviewStateOf(slug) {
  const runtime = mockChatStateOf(slug)
  if (!runtime.previewShots || typeof runtime.previewShots !== 'object') {
    const seeded = mockState().chatData?.preview?.[slug] ?? {}
    runtime.previewShots = clone(seeded)
  }
  return runtime.previewShots
}

/** 同 core.previewProgress：{ total, passed, allPassed, shots }。 */
function mockPreviewProgress(slug) {
  const shots = mockPreviewShotKeys(slug)
  const state = mockPreviewStateOf(slug)
  const passed = shots.filter((key) => state?.[key]?.ok === true)
  return {
    total: shots.length,
    passed: passed.length,
    allPassed: shots.length > 0 && passed.length === shots.length,
    shots: clone(state),
  }
}

function mockMarkPreviewShot(slug, input = {}) {
  const key = String(input?.key ?? '').trim()
  if (!key) throw new Error('要指定镜 key')
  if (!mockPreviewShotKeys(slug).includes(key)) throw new Error(`镜 ${key} 不在本期分镜里`)
  const state = mockPreviewStateOf(slug)
  if (input?.withdraw === true) {
    delete state[key]
    return mockPreviewProgress(slug)
  }
  state[key] = { ok: Boolean(input?.ok), note: String(input?.note ?? ''), at: new Date().toISOString() }
  return mockPreviewProgress(slug)
}

/** mock「生成样帧」：写一条运行时 frameRel（同 Host 的返回形状），缩略图由 mediaUrl 的 SVG 替身渲染。 */
function mockRenderPreviewFrame(slug, input = {}) {
  const key = String(input?.key ?? '').trim()
  if (!key) throw new Error('要指定镜 key')
  if (!mockPreviewShotKeys(slug).includes(key)) throw new Error(`镜 ${key} 不在本期分镜里`)
  const runtime = mockChatStateOf(slug)
  if (!runtime.previewFrameRels || typeof runtime.previewFrameRels !== 'object') runtime.previewFrameRels = {}
  const existing = mockState().chatData?.previewFrames?.[slug]?.[key] ?? ''
  const frameRel = existing || `render/template/frames/${key}-mock.png`
  runtime.previewFrameRels[key] = frameRel
  return { key, frameRel, generated: !existing, mode: 'shot', message: '演示环境：样帧替身（真实 Host 走逐镜渲染 / 成片抽帧）。' }
}

/** mock 的素材清单（演示环境：按分镜 key 列出，状态全是缺素材，刷新后演示一镜已到）。 */
function mockMaterials(slug, key = '') {
  const runtime = mockChatStateOf(slug)
  const ready = runtime.materialsReady && typeof runtime.materialsReady === 'object' ? runtime.materialsReady : {}
  const keys = mockPreviewShotKeys(slug)
  if (key && !keys.includes(key)) throw new Error(`镜 ${key} 不在本期分镜里`)
  const inboxDir = `E:\\VWB\\projects\\${slug}\\materials\\inbox`
  const shots = keys
    .map((k, i) => ({
      key: k,
      index: i + 1,
      slot: `shot-${k}`,
      seconds: 4,
      secondsEstimated: true,
      frames: 120,
      picture: '（演示）按分镜画面做',
      voice: '',
      asset: '',
      poseHubHint: '',
      inboxDir,
      files: { rgbAlpha: `${k}.rgb-alpha.mp4`, keypoints: `${k}.kp.json`, sequence: `${k}/000.webp`, video: `${k}.mp4`, still: `${k}.png` },
      recommended: `${inboxDir}\\${k}.rgb-alpha.mp4`,
      status: ready[k] ? 'ready' : 'missing',
      statusLabel: ready[k] ? '已到素材' : '缺素材',
      delivered: null,
      imported: null,
    }))
    .filter((shot) => !key || shot.key === key)
  const list = { project: { dir: '', episode: '', title: '' }, inboxDir, inboxRel: 'materials/inbox', fps: 30, only: key || null, shots }
  const markdown = [
    '# 素材制作清单（演示）',
    '',
    `- 放到这个文件夹：\`${inboxDir}\``,
    '',
    ...shots.flatMap((shot) => [`## ${String(shot.index).padStart(2, '0')} @${shot.key} · 约 4.0 s · 120 帧`, '', `- 叫什么：\`${shot.files.rgbAlpha}\``, `- 现在状态：${shot.statusLabel}`, '']),
  ].join('\n')
  return { list, markdown }
}

function mockRefreshMaterials(slug, key = '') {
  const runtime = mockChatStateOf(slug)
  if (!runtime.materialsReady || typeof runtime.materialsReady !== 'object') runtime.materialsReady = {}
  const keys = key ? [key] : mockPreviewShotKeys(slug)
  const results = keys.map((k) => ({ key: k, slot: `shot-${k}`, result: 'missing' }))
  return { results, imported: [], frames: [], message: `演示环境：${keys.length} 镜还没放素材` }
}

/** mock 的对话历史：优先用运行时（本页新发的消息），首次读时从 chatData.history 播种。 */
function mockChatHistoryOf(slug, stage) {
  const runtime = mockChatStateOf(slug)
  if (!runtime.history || typeof runtime.history !== 'object') runtime.history = {}
  if (!Array.isArray(runtime.history[stage])) {
    const seeded = mockState().chatData?.history?.[slug]?.[stage]
    runtime.history[stage] = Array.isArray(seeded) ? clone(seeded) : []
  }
  return runtime.history[stage]
}

function mockAppendChatMessage(slug, input = {}) {
  const stage = CHAT_STAGE_KEYS.includes(String(input?.stage ?? '')) ? String(input.stage) : 'script'
  const list = mockChatHistoryOf(slug, stage)
  const stamp = nowStamp()
  const message = {
    id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: stamp.at,
    role: String(input?.role ?? 'user'),
    text: String(input?.text ?? ''),
    kind: String(input?.kind ?? 'text'),
    meta: input?.meta ?? null,
  }
  list.push(message)
  return { message: clone(message) }
}

function mockChatTopicItems(slug) {
  const topics = mockState().chatData?.topics ?? {}
  const values = topics[slug] ?? {}
  return CHAT_TOPIC_FIELDS.map((field) => ({
    id: field.id,
    label: field.label,
    text: typeof values[field.id] === 'string' ? values[field.id] : '',
    kind: 'field',
  }))
}

function mockChatItemsOf(slug, stage) {
  if (stage === 'topic') {
    return { items: mockChatTopicItems(slug), source: mockProjectStageOf(slug, 'brief')?.version ?? null }
  }
  if (stage === 'script') {
    const copy = mockGetCopy(slug).copy
    return {
      items: (copy?.lines ?? []).map((line) => ({
        id: line.key,
        label: line.key,
        text: String(line.text ?? ''),
        silent: line.silent ?? null,
        kind: 'line',
      })),
      source: copy?.version ?? null,
    }
  }
  if (stage === 'storyboard' || stage === 'preview') {
    const board = mockGetStoryboard(slug).storyboard
    const seeded = mockState().chatData?.previewFrames?.[slug] ?? {}
    const runtimeFrames = mockChatStateOf(slug).previewFrameRels ?? {}
    return {
      items: (board?.rows ?? []).map((row, index) => {
        const id = String(row.scene ?? row.key ?? '').trim() || `shot-${index + 1}`
        return {
          id,
          label: String(row.scene ?? row.key ?? `镜 ${index + 1}`),
          text: String(row.picture ?? row.copy ?? ''),
          say: String(row.copy ?? ''),
          asset: String(row.asset ?? ''),
          seconds: row.seconds ?? 0,
          frameRel: String(runtimeFrames[id] ?? seeded[id] ?? '') || null,
          kind: 'shot',
        }
      }),
      source: board?.version ?? null,
    }
  }
  // produce：成片 / QC（同 core.produceRefs）
  const bundle = mockGetFinal(slug)
  const items = []
  if (bundle.final?.exists) {
    items.push({
      id: 'final',
      label: '成片',
      text: String(bundle.final.file ?? bundle.final.name ?? ''),
      kind: 'film',
      meta: clone(bundle.final),
    })
  }
  if (bundle.qc?.exists) {
    items.push({
      id: 'qc',
      label: 'QC',
      text: `${bundle.qc.passed ?? '?'}/${bundle.qc.total ?? '?'}`,
      kind: 'qc',
      checks: clone(bundle.qc.checks ?? []),
    })
  }
  return { items, source: bundle.final?.createdAt ?? null }
}

/**
 * 阶段 refs（同 core.buildStageRefs）。
 *
 * 口播稿（script）的逐句 seconds/chars/problems/section + 段分组 sections + 总 metrics 一律由
 * dev/mock.js 的 `copyRefExtras` 现算（它就是 core S02 checkCopy 的 mock 版：汉字/5、每句停顿 0.35s、
 * Tag 3s、示范动作 2.5s/个、上限 90s）——不在 api.js 里再写一套近似规则，避免真机/mock 两个口径。
 */
const P4A_KEYS = ['hook', 'load', 'gap', 'kit', 'setup', 'ex1', 'dose', 'ex2', 'demo', 'ex3', 'rev', 'myth', 'tag']

function mockChatRefs(slug, stage) {
  const value = CHAT_STAGE_KEYS.includes(stage) ? stage : 'script'
  const { items, source } = mockChatItemsOf(slug, value)
  const state = mockChatStateOf(slug)
  const project = findInternalDetail(slug).project
  const mockStateValue = mockState()
  let scriptExtras = null
  if (value === 'script') {
    const copy = mockGetCopy(slug).copy
    const lines = Array.isArray(copy?.lines) ? copy.lines : []
    if (typeof mockStateValue.copyRefExtras === 'function') {
      scriptExtras = mockStateValue.copyRefExtras(lines)
    }
  }
  const mergedItems = scriptExtras
    ? items.map((item) => {
        const extra = scriptExtras.items.find((entry) => entry.id === item.id) ?? {}
        return { ...item, ...extra }
      })
    : items
  return {
    project: { slug: project.slug, episode: project.episode ?? '', title: project.title ?? '' },
    stage: value,
    items: mergedItems,
    sections: scriptExtras ? scriptExtras.sections : [],
    // 分镜/预览/出片没有口播稿口径，metrics 留 null（界面只读 refs.metrics?.xxx）。
    metrics: scriptExtras ? scriptExtras.metrics : null,
    source,
    gates: mockChatGates(slug),
    stages: mockChatStageStatus(slug),
    selection: [...(state.selected ?? [])],
  }
}

function mockGetChat(slug, stage) {
  const runtime = mockChatStateOf(slug)
  const asked = String(stage ?? '')
  const value = CHAT_STAGE_KEYS.includes(asked)
    ? asked
    : CHAT_STAGE_KEYS.includes(runtime.stage)
      ? runtime.stage
      : 'script'
  const refs = mockChatRefs(slug, value)
  // 最近一次采用结果：先认本项目运行时（mockApplyChatPatches 会写），再退回 mock 种子的演示值。
  const seeded = mockState().chatData?.lastPatch?.[slug] ?? null
  return {
    stage: value,
    savedStage: CHAT_STAGE_KEYS.includes(runtime.stage) ? runtime.stage : null,
    refs,
    // 真实 service.getChat 的顶层 selection 读的是 state.selection（恒空），
    // 界面以 refs.selection 为准；这里两个都给，兼容两种读法。
    lastPatch: runtime.lastPatch ?? seeded,
    selection: [...refs.selection],
    // P3：预览关卡「人点过预览通过」才 true（不是 allPassed 自动算）。
    previewConfirmed: runtime.previewConfirmed === true || mockChatGates(slug).preview === true,
    gates: refs.gates,
    stages: refs.stages,
  }
}

function mockSaveChatState(slug, patch = {}) {
  const state = mockChatStateOf(slug)
  if (CHAT_STAGE_KEYS.includes(patch.stage)) state.stage = patch.stage
  if (Array.isArray(patch.selected)) state.selected = patch.selected.map(String)
  if (typeof patch.previewConfirmed === 'boolean') state.previewConfirmed = patch.previewConfirmed
  return { state: clone(state) }
}

/** 校验补丁（同 core.previewPatches）：id 存在 / before 全文匹配 / 只改选中。 */
function mockPreviewChatPatches(slug, input = {}) {
  const stage = CHAT_STAGE_KEYS.includes(String(input.stage ?? '')) ? String(input.stage) : 'script'
  if (!CHAT_PATCHABLE_STAGES.includes(stage)) {
    throw new Error(`阶段 ${stage} 不支持 vwb-patch（只有 script / storyboard / preview）`)
  }
  const patches = Array.isArray(input.patches) ? input.patches : []
  if (patches.length === 0) throw new Error('patches 为空')
  const selected = Array.isArray(input.selected)
    ? input.selected.map(String)
    : [...(mockChatStateOf(slug).selected ?? [])]
  const refs = mockChatRefs(slug, stage)
  const ids = new Set(refs.items.map((item) => item.id))
  const current = new Map(refs.items.map((item) => [item.id, String(item.text ?? '')]))
  const firstDraft =
    patches.every((patch) => String(patch?.before ?? '').trim() === '') &&
    (stage === 'script'
      ? !(mockGetCopy(slug).copy?.lines ?? []).some((line) => String(line.text ?? '').trim() !== '')
      : stage === 'storyboard'
        ? !(mockGetStoryboard(slug).storyboard?.rows ?? []).some((row) => String(row.picture ?? row.text ?? '').trim() !== '')
        : false)
  if (firstDraft) {
    const results = patches.map((patch) => {
      const id = String(patch?.id ?? '').trim()
      return { id, ok: id !== '', problems: id ? [] : ['id 为空'], before: '', after: String(patch?.after ?? ''), why: patch?.why ?? '', create: true }
    })
    return { stage, selected, results, firstDraft, ok: results.every((item) => item.ok) }
  }
  const results = patches.map((patch) => {
    const id = String(patch?.id ?? '')
    const before = String(patch?.before ?? '')
    const after = String(patch?.after ?? '')
    const problems = []
    if (!ids.has(id)) problems.push(`id 不存在：${id}`)
    if (selected.length > 0 && !selected.includes(id)) {
      problems.push(`不在选中范围（选中：${selected.join('、')}）`)
    }
    const currentText = current.has(id) ? current.get(id) : null
    if (currentText === null) problems.push(`当前取不到 ${id} 的文本`)
    else if (before !== currentText) problems.push('before 与当前文本不一致（可能已改过；请重新取 refs）')
    if (after.trim() === '' && stage !== 'script') problems.push('after 为空')
    return { id, ok: problems.length === 0, problems, before, after, why: patch?.why ?? '' }
  })
  return { stage, selected, results, ok: results.every((item) => item.ok) }
}

/**
 * 受影响下游（站 id）：与 core/chat.js 的 STAGE_DOWNSTREAM 逐字一致——
 * 只列真正要重做的站，不整棵依赖树全列（口播改字 = 6 站）。
 */
const MOCK_STAGE_DOWNSTREAM = Object.freeze({
  script: ['S06-voice', 'S07-timeline', 'S10-render', 'S11-mix', 'S12-qc', 'S14-archive'],
  storyboard: ['S08-shots', 'S09-review', 'S10-render', 'S11-mix', 'S12-qc', 'S14-archive'],
  preview: ['S10-render', 'S11-mix', 'S12-qc', 'S14-archive'],
})

function mockChatDownstream(stage) {
  return [...(MOCK_STAGE_DOWNSTREAM[stage] ?? [])]
}

/** 应用补丁（同 core.applyPatches）：校验通过才落盘，生成新版本。 */
async function mockApplyChatPatches(slug, input = {}) {
  const preview = mockPreviewChatPatches(slug, input)
  if (!preview.ok) {
    const bad = preview.results.filter((item) => !item.ok)
    throw new Error(
      `补丁校验未通过：${bad.map((item) => `${item.id}(${item.problems.join('，')})`).join('；')}`,
    )
  }
  const stage = preview.stage
  const byId = new Map(preview.results.map((item) => [item.id, item]))
  const note = `对话坞补丁（${byId.size} 处）`
  let version = null
  if (stage === 'script' && preview.firstDraft) {
    const lines = preview.results.map((item) => ({ key: item.id, text: item.after, silent: null }))
    const saved = mockSaveCopy(slug, lines, `AI 第一版口播稿（${lines.length} 句）`)
    version = saved?.copy?.version ?? null
  } else if (stage === 'script') {
    const copy = mockGetCopy(slug).copy
    const lines = (copy?.lines ?? []).map((line) =>
      byId.has(line.key) ? { ...line, text: byId.get(line.key).after } : line,
    )
    const saved = mockSaveCopy(slug, lines, note)
    version = saved?.copy?.version ?? null
  } else if (stage === 'storyboard' && preview.firstDraft) {
    const rows = preview.results.map((item) => ({ scene: item.id, picture: item.after }))
    const saved = mockSaveStoryboard(slug, rows, `AI 第一版分镜（${rows.length} 镜）`)
    version = saved?.storyboard?.version ?? null
  } else {
    const board = mockGetStoryboard(slug).storyboard
    const rows = (board?.rows ?? []).map((row, index) => {
      const id = String(row.scene ?? row.key ?? '').trim() || `shot-${index + 1}`
      const patch = byId.get(id)
      if (!patch) return row
      return { ...row, picture: patch.after }
    })
    const saved = mockSaveStoryboard(slug, rows, note)
    version = saved?.storyboard?.version ?? null
  }
  const downstream = mockChatDownstream(stage)
  // 同 core.affectedShotIds：只列和改动 id 直接对齐的镜（口播改句 → 引用该句的镜；分镜改镜 → 该镜）。
  const wanted = new Set(byId.keys())
  const affectedShots = (() => {
    const board = mockGetStoryboard(slug).storyboard
    const keys = (board?.rows ?? [])
      .map((row) => String(row.scene ?? row.key ?? '').trim())
      .filter((key) => key && key !== 'tag' && wanted.has(key))
    return [...new Set(keys)]
  })()
  const runtime = mockChatStateOf(slug)
  runtime.selected = []
  runtime.lastPatch = {
    stage,
    at: new Date().toISOString(),
    version,
    count: byId.size,
    downstream,
    affectedShots,
  }
  // 同 core.appendChatMessage：采用成功即落一条 patch-adopted，刷新后靠它恢复「已采用」。
  mockAppendChatMessage(slug, {
    stage,
    role: 'system',
    kind: 'patch-adopted',
    text: `已采用 ${byId.size} 处补丁（${version ?? '新版本'}）`,
    meta: { version, ids: [...byId.keys()], downstream, affectedShots },
  })
  try {
    const detail = findInternalDetail(slug)
    detail.history.unshift({
      at: new Date().toISOString(),
      atLabel: shanghaiLabel(),
      action: 'chat-patch',
      stage: stage === 'script' ? 'S02-script' : 'S03-storyboard',
      version,
      note: `对话坞应用 ${byId.size} 处补丁`,
      by: '工作台',
    })
  } catch {
    // 写历史失败不影响补丁结果
  }
  return { stage, version, applied: preview.results, downstream, affectedShots, state: clone(runtime) }
}

/** mock 里「再改」的确定性改写：保证 after ≠ before，且不破坏 | ^ 标记。 */
function mockChatRewrite(text, stage) {
  const source = String(text ?? '')
  if (stage === 'script') {
    let after = source
      .replace('先别慌，', '先别急，')
      .replace('多数时候', '大多数时候')
      .replace(/——/g, '，')
      .replace('研究表明，', '有不少人反馈，')
    if (after === source) after = `${source.replace(/[。！？]$/, '')}，这么说更顺一点。`
    return after
  }
  if (source.includes('特写') || source.includes('近景')) return `${source}，动作再清楚一点`
  return `${source}（近景特写，动作与角度更清楚）`
}

function mockChatModel(slug, input = {}) {
  const state = mockState()
  const status = state.model
  if (!status || !status.available) {
    const error = new Error(status?.reason || '模型暂不可用：宿主没有配置可用的模型。')
    error.code = 'model-unavailable'
    throw error
  }
  const action = String(input.action ?? '')
  if (!(status.actions ?? []).some((item) => item.id === action)) {
    throw new Error(`未知的模型动作：${action}`)
  }
  const stage = CHAT_STAGE_KEYS.includes(String(input.stage ?? '')) ? String(input.stage) : 'script'
  const refs = mockChatRefs(slug, stage)
  const selected = Array.isArray(input.selected) ? input.selected.map(String) : []
  const prompt = String(input.text ?? input.prompt ?? '').trim()
  const tags = selected.length > 0 ? selected.map((id) => `@${id}`).join('、') : '（没选具体对象）'
  const stageLabel = CHAT_STAGE_LABEL[stage] ?? stage
  const touches = refs.items.filter((item) => selected.includes(item.id))
  let text = ''

  if (stage === 'topic' && /选题|定题|卡片|标题|聊/.test(prompt)) {
    const fallback = {
      title: mockState().projects.find((item) => item.slug === slug)?.title ?? slug,
      audience: '还没定（等开哥补）',
      hook: '（等开哥给一句能停住手指的开头）',
      claim: '（等开哥给核心论点）',
      structure: '钩子 → 怎么做 → 为什么 → 用在哪些动作 → 要点/练法 → 收尾',
      app: '片尾挂「跟练助手」',
      assets: [{ id: '待定', status: '待确认动作库素材' }],
      questions: ['这一期的目标受众要不要再收窄？'],
    }
    const card = clone(mockState().chatData?.cards?.[slug] ?? fallback)
    text = [
      `按「${stageLabel}」阶段的技能过了一遍：题目能立住，钩子够具体，动作库也有对应素材。`,
      '',
      '我把选题卡整理在下面。**定题只能你点**——AI 不能替你过关卡；点了才会进「口播稿」。',
      '',
      '```vwb-card',
      JSON.stringify(card, null, 2),
      '```',
    ].join('\n')
  } else if (CHAT_PATCHABLE_STAGES.includes(stage) && /改|口语|紧凑|补丁|这句|这镜|换|修/.test(prompt)) {
    const targets = (touches.length > 0 ? touches : refs.items.slice(0, 1)).slice(0, 2)
    const bad = /坏补丁|对不上|失败|before/i.test(prompt)
    if (targets.length === 0) {
      text = '画布上还没有可改的卡片：先让上游产出内容（或去「高级」里的旧页补）。'
    } else {
      const patches = targets.map((item) => ({
        id: item.id,
        before: bad ? `【旧文本】${item.text}` : item.text,
        after: mockChatRewrite(item.text, stage),
        why:
          stage === 'script'
            ? '按开哥意见改得更口语，意思不变（只动这一句）'
            : '画面描述改具体一点，方便生成预览（只动这一镜的 picture）',
      }))
      text = [
        `只改你引用的 ${tags}，其它对象不动。`,
        '',
        '下面这组补丁先走服务端校验（before 必须和当前文本一致、只允许改选中的 id）。',
        '校验通过后点「采用」才真正落盘并生成新版本；失败会原样列出 problems。',
        '',
        '```vwb-patch',
        JSON.stringify({ patches }, null, 2),
        '```',
        '',
        '采用后下游站会标成需要重跑（黄条里能看到）。',
      ].join('\n')
    }
  } else {
    text = [
      `收到，${stageLabel}阶段，引用：${tags}。`,
      '',
      prompt ? `你的要求：「${prompt}」` : '你还没写要求，可以直接说想改哪里。',
      '我只会改被 @ 到的对象；关卡按钮都在你手上，AI 不能点通过。',
    ].join('\n')
  }

  return {
    ok: true,
    action,
    stage,
    text,
    usage: { promptTokens: 680, completionTokens: Math.max(48, text.length), totalTokens: 680 + text.length },
    model: status.model,
    saved: false,
  }
}

// ── UI v2 · P1 导出的 API（与 host/routes.js 一一对应）──────────────────────

/** GET /projects/<slug>/chat?stage= → { stage, refs, selection, gates, stages } */
export async function getChat(slug, stage = 'script') {
  if (isMockMode()) return offline(() => mockGetChat(slug, stage))
  const query = stage ? `?stage=${encodeURIComponent(stage)}` : ''
  return request(`/projects/${encodeURIComponent(slug)}/chat${query}`)
}

/** POST /projects/<slug>/chat/state → { state } */
export async function saveChatState(slug, patch = {}) {
  if (isMockMode()) return offline(() => mockSaveChatState(slug, patch))
  return request(`/projects/${encodeURIComponent(slug)}/chat/state`, {
    method: 'POST',
    body: patch,
  })
}

/** POST /projects/<slug>/chat/preview → { ok, results }（服务端校验，不落盘） */
export async function previewChatPatches(slug, body = {}) {
  if (isMockMode()) return offline(() => mockPreviewChatPatches(slug, body))
  const payload = await request(`/projects/${encodeURIComponent(slug)}/chat/preview`, {
    method: 'POST',
    body,
  })
  return typeof payload?.passed === 'boolean' ? { ...payload, ok: payload.passed } : payload
}

/** POST /projects/<slug>/chat/apply → { version, downstream, applied } */
export async function applyChatPatches(slug, body = {}) {
  if (isMockMode()) return offline(() => mockApplyChatPatches(slug, body))
  return request(`/projects/${encodeURIComponent(slug)}/chat/apply`, {
    method: 'POST',
    body,
  })
}

/**
 * POST /projects/<slug>/model → { ok, action, text, usage }
 * UI v2 的对话坞：把「阶段 + 选中 @id + 用户要求」一起带过去；
 * `comment` 兼容 Host 现有 write-copy 的改动意见字段，其余阶段忽略即可。
 */
/** 停掉对话坞正在跑的那次 AI（服务端中止模型调用）。 */
export async function cancelChatModel(slug, requestId) {
  if (isMockMode() || !requestId) return { cancelled: false }
  return request(`/projects/${encodeURIComponent(slug)}/chat/cancel`, { method: 'POST', body: { requestId } }).catch(() => ({ cancelled: false }))
}

export async function runChatModel(slug, input = {}) {
  if (isMockMode()) return offline(() => mockChatModel(slug, input))
  // 对话坞：走 /chat/ai（服务端会拼阶段技能 + 选中 refs，要求回 vwb-card / vwb-patch）
  try {
    return await request(`/projects/${encodeURIComponent(slug)}/chat/ai`, {
      method: 'POST',
      body: {
        stage: input.stage,
        requirement: input.text ?? input.prompt ?? '',
        selected: Array.isArray(input.selected) ? input.selected : undefined,
        currentCard: input.currentCard && typeof input.currentCard === 'object' ? input.currentCard : undefined,
        focusFields: Array.isArray(input.focusFields) ? input.focusFields : undefined,
        requestId: input.requestId || undefined,
      },
      signal: input.signal,
      timeoutMs: 300_000, // 服务端自己 150 秒（选了高推理等级时 290 秒）报超时
    })
  } catch (error) {
    // 老 host 没有 /chat/ai：只有明确 404 才回退到 /model（草稿，无阶段技能）；其余错误一律显示，不再悄悄改走 /model
    if (error?.status !== 404) throw error
    return request(`/projects/${encodeURIComponent(slug)}/model`, { method: 'POST', body: input })
  }
}

// ── UI v2 · P1.1 追加接口（与 host/routes.js 一一对应；只加不改）──────────────

/**
 * GET /projects/<slug>/chat/progress → { total, passed, allPassed, shots }
 * ④分镜预览的逐镜进度；「预览通过」按钮只认 allPassed === true。
 */
export async function getChatProgress(slug) {
  if (isMockMode()) return offline(() => mockPreviewProgress(slug))
  return request(`/projects/${encodeURIComponent(slug)}/chat/progress`)
}

/**
 * POST /projects/<slug>/chat/preview-shot { key, ok, note } → progress
 * 开哥在④点逐镜通过 / 要改；`{withdraw:true}` 是「已通过卡撤回」→ 回到待看。
 */
export async function markChatPreviewShot(slug, body = {}) {
  if (isMockMode()) return offline(() => mockMarkPreviewShot(slug, body))
  return request(`/projects/${encodeURIComponent(slug)}/chat/preview-shot`, {
    method: 'POST',
    body,
  })
}

/**
 * POST /projects/<slug>/preview-frame { key } → { key, frameRel, mode, message, queued? }
 * 「生成样帧」：Host 先试逐镜引擎（render-shots.mjs），再用已渲成片 ffmpeg 抽一帧，
 * 都没有才入现有渲染队列（整片渲一帧，后续可逐镜）。
 */
export async function renderPreviewFrame(slug, key, options = {}) {
  if (isMockMode()) return offline(() => mockRenderPreviewFrame(slug, { key }))
  return request(`/projects/${encodeURIComponent(slug)}/preview-frame`, {
    method: 'POST',
    body: options.draftOnly ? { key, draftOnly: true } : { key },
  })
}

/**
 * GET /projects/<slug>/materials?key= → { list, markdown }
 * 分镜素材清单：每镜要什么素材、放哪（materials/inbox）、叫什么、现在什么状态。
 */
export async function getMaterials(slug, key = '') {
  if (isMockMode()) return offline(() => mockMaterials(slug, key))
  const query = key ? `?key=${encodeURIComponent(key)}` : ''
  return request(`/projects/${encodeURIComponent(slug)}/materials${query}`)
}

/**
 * POST /projects/<slug>/materials/refresh { key? } → { results, imported, frames, message }
 * 扫投放目录导入新素材；该镜已有草稿样帧时顺手重出。
 */
export async function refreshMaterials(slug, key = '') {
  if (isMockMode()) return offline(() => mockRefreshMaterials(slug, key))
  return request(`/projects/${encodeURIComponent(slug)}/materials/refresh`, {
    method: 'POST',
    body: key ? { key } : {},
  })
}

/**
 * POST /projects/<slug>/materials/posehub { keys? } → { id, keys, branch, sessionTitle, message }
 * 在 PoseHub 目录开 DSH 会话做素材；keys 空 = 所有缺素材的镜。
 */
/** route: undefined = 用「PoseHub」环节已存的 AI；null = DSH 默认；{provider, model, effort} = 这一单临时用的。 */
export async function dispatchPoseHub(slug, keys = [], route) {
  if (isMockMode()) return offline(() => ({ id: 'mock', keys, branch: 'video/mock', sessionTitle: 'mock', message: '（离线预览）已派给 PoseHub。' }))
  const body = keys.length ? { keys } : {}
  if (route !== undefined) body.route = route
  return request(`/projects/${encodeURIComponent(slug)}/materials/posehub`, { method: 'POST', body })
}

/**
 * GET /projects/<slug>/chat/history?stage= → { stage, messages }
 * messages: [{ id, at, role, text, kind, meta }]；kind='patch-adopted' 是补丁采用记录。
 */
export async function getChatHistory(slug, stage = 'script') {
  if (isMockMode()) {
    return offline(() => {
      const value = CHAT_STAGE_KEYS.includes(String(stage ?? '')) ? String(stage) : 'script'
      return { stage: value, messages: clone(mockChatHistoryOf(slug, value)) }
    })
  }
  const query = stage ? `?stage=${encodeURIComponent(stage)}` : ''
  return request(`/projects/${encodeURIComponent(slug)}/chat/history${query}`)
}

/**
 * POST /projects/<slug>/chat/message { stage, role, text, kind, meta } → { message }
 * 对话消息落盘（刷新 / 重启后仍在）。
 */
export async function appendChatMessage(slug, body = {}) {
  if (isMockMode()) return offline(() => mockAppendChatMessage(slug, body))
  return request(`/projects/${encodeURIComponent(slug)}/chat/message`, {
    method: 'POST',
    body,
  })
}


/** P4-B 合成计划：服务端算复用/重跑；mock 给演示计划（混音复用） */
export async function getProducePlan(slug) {
  if (isMockMode()) return { plan: mockProduceFlow(slug).mix.plan }
  return request(`/projects/${encodeURIComponent(slug)}/produce-plan`)
}

/** 耗时任务前自检（只读、秒回）：action = mix / render / shot / all（开哥 2026-12-09 23:29） */
export async function getPreflight(slug, action = 'mix') {
  if (isMockMode()) return { ok: true, action, items: [], blockers: [], slow: [] }
  return request(`/projects/${encodeURIComponent(slug)}/preflight?action=${encodeURIComponent(action)}`)
}

/** P4-B 启动合成成片（一个重任务）；options.steps 可只跑部分步（一键出片的「画面」= mix,render） */
export async function startProduce(slug, options = {}) {
  if (isMockMode()) return offline(() => mockStartFlowJob(slug, 'mix'))
  return request(`/projects/${encodeURIComponent(slug)}/produce`, { method: 'POST', body: options })
}

// ── 视频模板库（Hark 2026-12-09）──────────────────────────────────────────

const MOCK_TPL_BUILTIN = {
  id: 'breaking-science',
  name: 'Breaking 科普 · 黑底',
  description: '黑底霓虹、四角取景框、大字幕；EP.01–EP.06 一直在用的科普观感。',
  kind: 'mature',
  builtin: true,
  style: {
    palette: { white: '#F6F3EE', teal: '#4FF0D8', coral: '#FF6B4A', red: '#FF3B3B', grey: '#8E949E', green: '#7CF06A', yellow: '#FFD23F' },
    bg: '#060708',
    fonts: { cn: 'WP', en: 'AN' },
  },
  guidance: '适合：动作讲解、原因科普、错误/正确对比这类「一个点讲透」的竖屏短片，60–90 秒。\n版式：黑底 + 四角取景框，页头放系列名、集号与本期标题；画面中段放 3D 人体动作，大字幕压在下三分之一。',
  guidanceSummary: '适合：动作讲解、原因科普、错误/正确对比这类「一个点讲透」的竖屏短片，60–90 秒。',
  createdAtLabel: '2026-12-01 00:00',
  createdBy: '内置',
  previewRel: 'breaking-science/preview.jpg',
  mockImage: './mock-tpl/breaking.jpg',
}
const MOCK_TPL_AI = {
  name: '霓虹紫 · 训练笔记',
  description: '深紫底、粉紫霓虹、思源黑体 + 等宽英文，圆角 chip，偏实验室笔记感。',
  style: {
    palette: { white: '#F5F0FF', teal: '#B388FF', coral: '#FF4FA3', red: '#FF5370', grey: '#9A93B5', green: '#69F0AE', yellow: '#FFE45C' },
    bg: '#0D0820',
    fonts: { cn: 'noto-sans', en: 'mono' },
  },
  guidance: '适合：偏理性拆解的动作讲解，一期一个结论。\n版式：页头写「LAB NOTES」，关键数字和动作名用黄色强调，圆角 chip 只放关键词。\n口播：像记实验笔记，先结论后原因，句子短。',
}
const MOCK_TPL_FONTS = {
  cn: [{ id: 'WP', label: '模板黑体（粗）' }, { id: 'noto-sans', label: '思源黑体' }, { id: 'noto-serif', label: '思源宋体' }, { id: 'kai', label: '楷体' }],
  en: [{ id: 'AN', label: 'Anton 窄粗' }, { id: 'WP', label: '同中文字体' }, { id: 'sans', label: '无衬线' }, { id: 'serif', label: '衬线' }, { id: 'mono', label: '等宽' }],
}
const MOCK_TPL_TRIAL = { hook: './mock-tpl/neon-hook.jpg', ex1: './mock-tpl/neon-ex1.jpg', dose: './mock-tpl/neon-dose.jpg' }

function mockTplRuntime() {
  const state = mockState()
  if (!state.templates) {
    state.templates = {
      list: [
        clone(MOCK_TPL_BUILTIN),
        { ...clone(MOCK_TPL_AI), id: 'ai-20261208-221500-k3p9', kind: 'ai', createdBy: 'AI（deepseek-v4）· EP.06', createdAtLabel: '2026-12-08 22:15', guidanceSummary: '适合：偏理性拆解的动作讲解，一期一个结论。', previewRel: 'ai-20261208-221500-k3p9/preview.jpg', mockImage: './mock-tpl/neon-ex1.jpg' },
      ],
      current: {},
      drafts: {},
    }
  }
  return state.templates
}

function mockTplView(slug) {
  const rt = mockTplRuntime()
  const currentId = rt.current[slug] ?? 'breaking-science'
  const current = rt.list.find((tpl) => tpl.id === currentId) ?? rt.list[0]
  return { templates: clone(rt.list), currentId: current.id, current: clone(current), staleKeys: clone(rt.stale?.[slug] ?? []), storyboardLocked: false, fonts: MOCK_TPL_FONTS }
}

/** 模板预览图地址（mock 用本地示例图）。 */
export function templateImageUrl(tpl) {
  if (!tpl) return ''
  if (isMockMode()) return tpl.mockImage ?? ''
  return tpl.previewRel ? `${PREFIX}/media?project=${encodeURIComponent('@templates')}&rel=${encodeURIComponent(tpl.previewRel)}` : ''
}

/** GET /projects/<slug>/templates → { templates, currentId, current, staleKeys, storyboardLocked, fonts } */
export async function listVideoTemplates(slug) {
  if (isMockMode()) return offline(() => mockTplView(slug))
  return request(`/projects/${encodeURIComponent(slug)}/templates`)
}

/** POST templates/select { templateId, confirm? } → { changed, needsConfirm?, staleKeys, message, ...列表 } */
export async function selectVideoTemplate(slug, templateId, { confirm = false } = {}) {
  if (isMockMode()) {
    return offline(() => {
      const rt = mockTplRuntime()
      const tpl = rt.list.find((entry) => entry.id === templateId)
      if (!tpl) throw new Error(`找不到模板「${templateId}」`)
      const changed = (rt.current[slug] ?? 'breaking-science') !== templateId
      rt.current[slug] = templateId
      rt.stale = rt.stale ?? {}
      if (changed) rt.stale[slug] = ['hook', 'ex1']
      return { changed, staleKeys: rt.stale[slug] ?? [], message: changed ? `已换成「${tpl.name}」，2 镜样帧过期了，可以用新模板重出。` : `本期已经在用「${tpl.name}」。`, ...mockTplView(slug) }
    })
  }
  return request(`/projects/${encodeURIComponent(slug)}/templates/select`, { method: 'POST', body: { templateId, confirm } })
}

/** POST templates/generate { description, refImage?, previousId? } → { draft, fixes, trialKeys, message } */
export async function generateVideoTemplate(slug, { description = '', refImage = '', previousId = null, baseTemplateId = null } = {}) {
  if (isMockMode()) {
    return offline(() => {
      const rt = mockTplRuntime()
      const draftId = 'd-mock' + Math.random().toString(36).slice(2, 6)
      const draft = { ...clone(MOCK_TPL_AI), draftId, prompt: description, previousId, trial: {} }
      rt.drafts[draftId] = draft
      return { draft, fixes: ['字幕强调色（yellow #FFE45C）对比度够，没改', '英文字体 mono 在可用字体里'].slice(0, previousId ? 0 : 1), trialKeys: ['hook', 'ex1', 'dose'], fonts: MOCK_TPL_FONTS, message: '生成好了。' }
    })
  }
  const first = await request(`/projects/${encodeURIComponent(slug)}/templates/generate`, { method: 'POST', body: { description, refImage, previousId, baseTemplateId }, timeoutMs: 180000 })
  if (!first?.pending) return first
  saveTemplateJob(slug, { jobId: first.jobId, sessionTitle: first.sessionTitle, baseTemplateId, startedAt: Date.now() })
  try {
    return await pollTemplateJob(slug, first.jobId, first.sessionTitle)
  } finally {
    saveTemplateJob(slug, null)
  }
}

/**
 * 「对话·模板」会话在做的任务记在 localStorage，关掉弹窗、刷新页面都不丢；
 * 再打开模板弹窗时接着等（Hark 2026-12-10：弹窗不能挡住其他操作）。
 */
const TPL_JOB_KEY = (slug) => `vwb.templateJob.${slug}`
export function loadTemplateJob(slug) {
  try {
    const job = JSON.parse(window.localStorage.getItem(TPL_JOB_KEY(slug)) || 'null')
    if (!job?.jobId || Date.now() - Number(job.startedAt || 0) > 20 * 60e3) return null
    return job
  } catch {
    return null
  }
}
function saveTemplateJob(slug, job) {
  try {
    if (job) window.localStorage.setItem(TPL_JOB_KEY(slug), JSON.stringify(job))
    else window.localStorage.removeItem(TPL_JOB_KEY(slug))
  } catch {
    /* 存不了就只在本次页面内有效 */
  }
}

/** 轮询「对话·模板」任务直到出草稿（从开始算最多 20 分钟）。 */
export async function pollTemplateJob(slug, jobId, sessionTitle = '对话·模板') {
  const deadline = Date.now() + 20 * 60e3
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2500))
    const job = await request(`/projects/${encodeURIComponent(slug)}/templates/job`, { method: 'POST', body: { jobId }, timeoutMs: 30000 })
    if (job.state === 'done') return { ...job, sessionTitle }
    if (job.state === 'error') throw new Error(`「${sessionTitle}」没给出可用模板：${job.error}`)
  }
  throw new Error(`「${sessionTitle}」20 分钟没出结果，去会话里看看`)
}

/** 同一期同时只跟一个模板任务：关掉弹窗后任务继续，结果留在这里等再打开。 */
const templateRuns = new Map()
export function startTemplateRun(slug, args) {
  const run = { state: 'running', base: args.base ?? null, result: null, error: null, listeners: new Set() }
  run.promise = generateVideoTemplate(slug, args)
    .then((result) => Object.assign(run, { state: 'done', result }))
    .catch((error) => Object.assign(run, { state: 'error', error }))
    .finally(() => run.listeners.forEach((fn) => fn(run)))
  templateRuns.set(slug, run)
  return run
}
export function resumeTemplateRun(slug) {
  const live = templateRuns.get(slug)
  if (live) return live
  const saved = loadTemplateJob(slug)
  if (!saved) return null
  const run = { state: 'running', base: saved.baseTemplateId ? { id: saved.baseTemplateId } : null, result: null, error: null, listeners: new Set() }
  run.promise = pollTemplateJob(slug, saved.jobId, saved.sessionTitle)
    .then((result) => Object.assign(run, { state: 'done', result }))
    .catch((error) => Object.assign(run, { state: 'error', error }))
    .finally(() => {
      saveTemplateJob(slug, null)
      run.listeners.forEach((fn) => fn(run))
    })
  templateRuns.set(slug, run)
  return run
}
export function peekTemplateRun(slug) {
  return templateRuns.get(slug) ?? null
}
export function clearTemplateRun(slug, run) {
  if (templateRuns.get(slug) === run) templateRuns.delete(slug)
}

/** POST templates/trial { key, draftId | templateId } → { key, frameRel, error? } */
export async function renderTemplateTrial(slug, { key, draftId = null, templateId = null }) {
  if (isMockMode()) {
    return offline(() => ({ key, frameRel: `render/template-trial/${draftId ?? templateId}/${key}.png`, url: MOCK_TPL_TRIAL[key] ?? MOCK_TPL_TRIAL.ex1 }))
  }
  return request(`/projects/${encodeURIComponent(slug)}/templates/trial`, { method: 'POST', body: { key, draftId, templateId } })
}

/** POST templates/save { draftId, name?, select?, confirm? } → { template, selected, needsConfirm?, message, ...列表 } */
export async function saveVideoTemplate(slug, { draftId, name, select = true, confirm = false }) {
  if (isMockMode()) {
    return offline(() => {
      const rt = mockTplRuntime()
      const draft = rt.drafts[draftId]
      if (!draft) throw new Error('模板草稿不存在，请重新生成')
      const id = 'ai-20261209-' + Math.random().toString(36).slice(2, 8)
      const tpl = { ...clone(draft), id, kind: 'ai', name: name || draft.name, createdBy: 'AI · 本期', createdAtLabel: '刚刚', guidanceSummary: String(draft.guidance).split('\n')[0], previewRel: `${id}/preview.png`, mockImage: MOCK_TPL_TRIAL.ex1 }
      rt.list.push(tpl)
      if (select) rt.current[slug] = id
      return { template: tpl, selected: select ? { changed: true } : null, message: `「${tpl.name}」已存进模板库${select ? '并选用' : ''}。`, ...mockTplView(slug) }
    })
  }
  return request(`/projects/${encodeURIComponent(slug)}/templates/save`, { method: 'POST', body: { draftId, name, select, confirm } })
}

/** POST templates/discard { draftId } */
export async function discardTemplateDraft(slug, draftId) {
  if (isMockMode()) return offline(() => ({ draftId, discarded: true }))
  return request(`/projects/${encodeURIComponent(slug)}/templates/discard`, { method: 'POST', body: { draftId } })
}
/**
 * GET /projects/<slug>/produce-flow → { voice, timeline, picture, mix, active }
 * ⑤ 一键出片四步的现状（谁完成、谁过期、计数），前端据此排串行计划（lib/produce.js planOneClick）。
 */
export async function getProduceFlow(slug) {
  if (isMockMode()) return offline(() => mockProduceFlow(slug))
  return request(`/projects/${encodeURIComponent(slug)}/produce-flow`)
}

/**
 * POST /projects/<slug>/picture-render → { queued, via: 'produce'|'template', job }
 * ⑤「渲染画面」：有项目画面源走 produce --steps mix,render；没有就用默认 TEMPLATE 模板渲染。
 */
export async function startPictureRender(slug, options = {}) {
  if (isMockMode()) return offline(() => mockStartFlowJob(slug, 'render'))
  return request(`/projects/${encodeURIComponent(slug)}/picture-render`, { method: 'POST', body: options })
}

// ── ⑤ 一键出片 mock：四步现状 + 画面/合成任务 ─────────────────────────────

function mockFlowFlags(slug) {
  const state = mockState()
  if (!state.produceFlow || typeof state.produceFlow !== 'object') state.produceFlow = {}
  if (!state.produceFlow[slug]) {
    const empty = typeof window !== 'undefined' && window.__VWB_MOCK_PRODUCE_EMPTY__ === true
    if (empty) {
      // 演示「刚进⑤什么都没跑」：把配音重置成全部待配
      const entry = mockVoiceEntry(slug)
      const reset = (line) => (line.silent ? line : { ...line, status: 'pending', needRender: true, fileExists: false, durationSeconds: null, url: null })
      entry.doc = { ...entry.doc, version: null, complete: false, lines: (entry.doc.lines ?? []).map(reset) }
      entry.plan = { ...entry.plan, lines: (entry.plan.lines ?? entry.doc.lines ?? []).map(reset) }
      entry.plan.todo = entry.plan.lines.filter((line) => !line.silent)
    }
    state.produceFlow[slug] = { timeline: !empty, picture: !empty, final: !empty, qcOk: empty ? null : true, failOnce: window.__VWB_MOCK_FLOW_FAIL__ ?? '' }
  }
  return state.produceFlow[slug]
}

function mockProduceFlow(slug) {
  const flags = mockFlowFlags(slug)
  const entry = mockVoiceEntry(slug)
  const lines = (entry.plan?.lines?.length ? entry.plan.lines : entry.doc?.lines ?? []).filter((line) => !line.silent && String(line.text ?? '').trim() !== '')
  const docByKey = new Map((entry.doc?.lines ?? []).map((line) => [line.key, line]))
  const todo = lines.filter((line) => docByKey.get(line.key)?.status !== 'ready').length
  return {
    voice: { total: lines.length, todo, version: entry.doc?.version ?? null, complete: lines.length > 0 && todo === 0, stale: false },
    timeline: { version: flags.timeline ? 'v002' : null, stale: false, staleReason: '' },
    picture: { source: 'none', done: flags.picture, reason: flags.picture ? '模板渲染的画面对应当前时间线' : '还没有画面成片（会用默认模板渲染）' },
    mix: {
      plan: [
        { key: 'mix', label: '混音', action: flags.picture ? 'skip' : 'run', reason: flags.picture ? '画面已由模板渲染（含混音），复用' : '还没有混音文件，必须混音' },
        { key: 'render', label: '渲染', action: flags.picture ? 'skip' : 'run', reason: flags.picture ? '画面已由模板渲染（含混音），复用' : '还没有成片文件，必须渲染' },
        { key: 'qc', label: 'QC', action: 'run', reason: 'QC 每次必跑（判据不复用）' },
      ],
      finalExists: flags.final || flags.picture,
      qcOk: flags.qcOk,
    },
    active: [],
  }
}

/** mock 画面 / 合成任务：入 mock 队列，跑完翻 flags（__VWB_MOCK_FLOW_FAIL__='render' 可演示失败一次）。 */
function mockStartFlowJob(slug, kind) {
  const flags = mockFlowFlags(slug)
  const queue = mockQueueState()
  const seq = queue.jobs.reduce((max, job) => Math.max(max, Number(job.seq) || 0), 0) + 1
  const job = {
    id: `j-flow-${kind}-${seq}`,
    seq,
    label: kind === 'render' ? `渲染画面 ${slug}` : `合成成片 ${slug}（混音复用 → 渲染复用 → QC跑）`,
    stage: kind === 'render' ? 'render' : 'produce',
    kind: 'stage',
    status: 'queued',
    attempts: 0,
    progress: { percent: 0, line: '已入队，等待执行…' },
    exitSummary: null,
    _steps: kind === 'render' ? ['混音…', 'Chromium 逐帧渲 3D 画面…', 'ffmpeg 编码…'] : ['混音复用', '渲染复用', 'QC 质检…'],
    _durationMs: kind === 'render' ? 6000 : 3500,
    _flowSlug: slug,
    _flowKind: kind,
    _flowFail: flags.failOnce === kind,
  }
  if (job._flowFail) flags.failOnce = ''
  queue.jobs.unshift(job)
  queue.summary = mockQueueSummary(queue)
  return { queued: true, via: kind === 'render' ? 'template' : 'produce', job: clone(mockJobView(job)) }
}

/** mock 队列跑完一个一键出片任务：翻 flags 或演示失败。 */
function mockFinishFlowJob(job) {
  const flags = mockFlowFlags(job._flowSlug)
  if (job._flowFail) {
    job.status = 'failed'
    job.error = '（演示）模板渲染失败：Chromium 起不来（Target closed）'
    return
  }
  if (job._flowKind === 'render') {
    flags.picture = true
    flags.final = true
  } else {
    flags.final = true
    flags.qcOk = true
  }
}


// ── 画面草稿批注 / 成片导演 / 制作包 / 终稿（Hark 2026-12-09）────────────────

const MOCK_DIRECTOR = { version: 'v001', model: 'rules', templateId: 'breaking-science', fixes: [], shots: [
  { key: 'hook', layout: 'poster', note: '开场抓眼：大字报，缓拉，淡入，静态字幕，「撑得住吗」放大；硬切到下一镜' },
  { key: 'ex1', layout: 'full-bleed', note: '动作演示：满屏，缓推，淡入，静态字幕；缩放溶解到下一镜' },
] }
function mockHints() {
  const state = mockState()
  if (!state.shotHints) state.shotHints = {}
  return state.shotHints
}

/** POST storyboard/hints { key, notes?, intent? } → 批注/意图提示（不出新版、不动关卡） */
export async function updateShotHints(slug, { key, notes, intent }) {
  if (isMockMode()) {
    return offline(() => {
      const hints = mockHints()
      const cur = hints[`${slug}:${key}`] ?? { notes: '', intent: '' }
      const next = { notes: notes !== undefined ? String(notes) : cur.notes, intent: intent !== undefined ? String(intent) : cur.intent }
      hints[`${slug}:${key}`] = next
      const entry = mockStoryboardEntry(slug)
      for (const row of entry.doc?.rows ?? []) if (row.scene === key) Object.assign(row, next)
      return { key, ...next, changed: true, message: '批注已存；成片导演会按新批注重新导演。' }
    })
  }
  const body = { key }
  if (notes !== undefined) body.notes = notes
  if (intent !== undefined) body.intent = intent
  return request(`/projects/${encodeURIComponent(slug)}/storyboard/hints`, { method: 'POST', body })
}
/** mock 里读批注（卡片显示 ✎ 用）。 */
export function mockShotHint(slug, key) {
  if (!isMockMode()) return null
  return mockHints()[`${slug}:${key}`] ?? null
}

/** POST director { mode:'get' } → 当前导演稿 + 批注 + 是否过期 */
export async function getDirector(slug) {
  if (isMockMode()) return offline(() => ({ director: clone(MOCK_DIRECTOR), notes: {}, stale: null, staleMessage: '' }))
  return request(`/projects/${encodeURIComponent(slug)}/director`, { method: 'POST', body: { mode: 'get' } })
}
/** POST director { key? } → 重新导演整片 / 一镜 */
export async function redirectFilm(slug, key = '') {
  if (isMockMode()) return offline(() => ({ director: clone(MOCK_DIRECTOR), notes: {}, stale: null, message: key ? `已重新导演 ${key}` : '已重新导演整片' }))
  return request(`/projects/${encodeURIComponent(slug)}/director`, { method: 'POST', body: { mode: 'run', key } })
}
/** POST brief/export → stages/picture/<v>/brief/{brief.md, manifest.json} */
export async function exportFilmBrief(slug) {
  if (isMockMode()) return offline(() => ({ version: 'v001', dirRel: 'stages/picture/v001/brief', message: '成片制作包已导出：stages/picture/v001/brief（brief.md + manifest.json）' }))
  return request(`/projects/${encodeURIComponent(slug)}/brief/export`, { method: 'POST', body: {} })
}
/** POST final-cut { mode:'get' } → 最新导入终稿 + QC */
export async function getFinalCut(slug) {
  if (isMockMode()) return offline(() => ({ final: null, versions: [], brief: null, handoff: null, inbox: { dirAbs: 'E:\\demo\\stages\\final\\inbox', files: [] }, preflight: { ok: true, problems: [] }, agent: { available: true, label: 'DSH 会话' } }))
  return request(`/projects/${encodeURIComponent(slug)}/final-cut`, { method: 'POST', body: { mode: 'get' } })
}
/** POST final/handoff { target:'agent'|'external' } → 生成终稿交接包（agent = 再派给工作台内负责的 AI） */
export async function createFinalHandoff(slug, target) {
  if (isMockMode()) return offline(() => ({ final: null, versions: [], brief: null, handoff: { id: 'h001', target, status: 'waiting', dirAbs: 'E:\\demo\\stages\\final\\handoff\\h001', handoffAbs: 'E:\\demo\\stages\\final\\handoff\\h001\\HANDOFF.md', expectedFile: 'EP.X-final-h001.mp4', inbox: 'E:\\demo\\stages\\final\\inbox', agent: target === 'agent' ? { sessionId: 'demo', state: 'running' } : null }, inbox: { dirAbs: 'E:\\demo\\stages\\final\\inbox', files: [] }, preflight: { ok: true, problems: [] }, agent: { available: true }, message: '交接包 h001 已导出（演示）' }))
  return request(`/projects/${encodeURIComponent(slug)}/final/handoff`, { method: 'POST', body: { target } })
}
/** POST final/inbox → 收件箱里写完的终稿自动导入 + QC；刷新负责 AI 状态 */
export async function checkFinalInbox(slug) {
  if (isMockMode()) return offline(() => ({ importedNow: [], message: '' }))
  return request(`/projects/${encodeURIComponent(slug)}/final/inbox`, { method: 'POST', body: {} })
}
/** POST final-cut { mode:'import', path } → 导入终稿 + 自动 QC */
export async function importFinalCut(slug, path) {
  if (isMockMode()) return offline(() => ({ final: { version: 'v001', rel: 'stages/final/v001/final.mp4', qc: { ok: true, exists: true, checks: [], passed: 0, total: 0 } }, message: '终稿已导入 v001（演示）' }))
  return request(`/projects/${encodeURIComponent(slug)}/final-cut`, { method: 'POST', body: { mode: 'import', path } })
}

/** ② 口播稿外部生成：列出所有外部文件夹（刷新用） */
export async function listScriptExternal(slug) {
  if (isMockMode()) return offline(() => ({ rootAbs: 'E:\\demo\\script\\external', items: [] }))
  return request(`/projects/${encodeURIComponent(slug)}/script/external`, { method: 'POST', body: {} })
}
/** 新建一次外部生成：新文件夹 + 说明全文（复制给别的 AI） */
export async function createScriptExternal(slug) {
  if (isMockMode()) return offline(() => ({ id: '20261210-100000', dirAbs: 'E:\\demo\\script\\external\\20261210-100000', fileAbs: 'E:\\demo\\script\\external\\20261210-100000\\口播稿.json', text: '# 口播稿外部生成说明（演示）', rootAbs: '', items: [] }))
  return request(`/projects/${encodeURIComponent(slug)}/script/external/new`, { method: 'POST', body: {} })
}
/** 用这一版：外部稿存成口播稿新版本 */
export async function useScriptExternal(slug, id) {
  if (isMockMode()) return offline(() => ({ id, version: 'v009', rootAbs: '', items: [] }))
  return request(`/projects/${encodeURIComponent(slug)}/script/external/use`, { method: 'POST', body: { id } })
}
