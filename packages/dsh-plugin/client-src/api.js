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
  return { copy: clone(entry.doc), versions: clone(entry.versions) }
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

// ── W3：文案 / 分镜 / 模型 ──────────────────────────────────────────────────

/** GET /projects/<slug>/copy → { copy: CopyDoc, versions: CopyVersion[] } */
export async function getCopy(slug) {
  if (isMockMode()) return offline(() => mockGetCopy(slug))
  return request(`/projects/${encodeURIComponent(slug)}/copy`)
}

/** POST /projects/<slug>/copy → { copy, versions }（新版本，永不覆盖） */
export async function saveCopy(slug, lines, note) {
  if (isMockMode()) return offline(() => mockSaveCopy(slug, lines, note))
  const body = { lines }
  if (typeof note === 'string' && note.trim() !== '') body.note = note.trim()
  return request(`/projects/${encodeURIComponent(slug)}/copy`, { method: 'POST', body })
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
export async function saveStoryboard(slug, rows, note) {
  if (isMockMode()) return offline(() => mockSaveStoryboard(slug, rows, note))
  const body = { rows }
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
