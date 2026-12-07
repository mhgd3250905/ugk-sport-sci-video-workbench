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

async function request(path, { method = 'GET', body } = {}) {
  const init = { method, headers: { accept: 'application/json' } }
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  let response
  try {
    response = await fetch(PREFIX + path, init)
  } catch {
    throw new Error(
      '连不上工作台服务（网络请求失败）。请确认「出片工作台」插件已启用，然后刷新页面再试。',
    )
  }
  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error(`工作台服务返回了无法解析的内容（HTTP ${response.status}）。请刷新页面后重试。`)
  }
  if (!payload || payload.ok !== true) {
    const message =
      payload && typeof payload.message === 'string' && payload.message.trim() !== ''
        ? payload.message
        : `工作台服务返回错误（HTTP ${response.status}）。`
    throw new Error(message)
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
    projects: clone(state.projects),
    defaults: clone(state.defaults),
  }
}

function mockCreateProject(input = {}) {
  const state = mockState()
  const title = String(input.title ?? '').trim()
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
  return { project: clone(project), seeded: input.fromTemplate !== false }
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

/** GET /doctor → { checks: { name, ok, detail, fix }[] } */
export async function runDoctor() {
  if (isMockMode()) return offline(() => clone(mockState().doctor))
  return request('/doctor')
}
