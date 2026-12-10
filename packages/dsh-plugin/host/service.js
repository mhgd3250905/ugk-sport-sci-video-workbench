/**
 * 工作台业务服务：插件与 core 之间的唯一适配层。
 *
 * 每个方法都返回**可直接 JSON 化**的对象（Client 端不需要知道 core 的内部结构），
 * 时间字段一律附带 +08:00 的 `*Label`，浏览器不做时区换算。
 */
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { isBlankFramePblack, parseFramePblack, frameVerdict } from './frame-stats.js'
import { join, sep } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { core } from './core.js'
import { prepareDraftShotRoot } from './draft-shots.js'
import { pickFrameRel } from '../client-src/lib/frame-rel.js'
import { loadSettings, rootsOf, saveSettings } from './settings.js'

/** 模型动作定义（界面与校验共用一份）。 */

/** 对话坞用的动作库摘要（id 标准名，一行一个）；进程内缓存 30 分钟，拉不到就返回空串不阻塞对话。 */
let catalogSummaryCache = { at: 0, text: '' }
async function chatCatalogSummary() {
  if (catalogSummaryCache.text && Date.now() - catalogSummaryCache.at < 30 * 60 * 1000) return catalogSummaryCache.text
  try {
    const loaded = await Promise.race([
      core.loadCatalog({ channel: 'stable' }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('catalog timeout')), 6000)),
    ])
    const actions = Array.isArray(loaded?.catalog?.actions) ? loaded.catalog.actions : []
    const text = actions.map((a) => `${a.id} ${a.nameZh ?? a.nameEn ?? ''}`.trim()).join('\n')
    catalogSummaryCache = { at: Date.now(), text }
    return text
  } catch {
    return catalogSummaryCache.text
  }
}

export const MODEL_ACTIONS = Object.freeze([
  { id: 'write-copy', label: '写文案', description: '按选题三件套写一版口播（草稿，不自动保存）' },
  { id: 'review-copy', label: '审文案', description: '逐句挑问题，不重写整篇' },
  { id: 'storyboard', label: '写分镜表', description: '把定稿口播拆成分镜素材表' },
  { id: 'asset-spec', label: '写素材单', description: '把需新做的素材写成派单' },
])

/**
 * @param {{config?: Record<string, any>, logger?: Console}} options
 */
/**
 * 模型返回空文本守卫（Hark 2026-12-09）：/model 与 /chat/ai 拿到空字符串必须报错，
 * 不许静默成功（真机曾出现「已恢复」假成功，实际模型空回复）。
 */
export function ensureModelText(result, provider = '') {
  const text = String(result?.text ?? '')
  if (text.trim() !== '') return text
  const model = String(result?.model ?? '') || '未知模型'
  const route = provider ? `${provider}/${model}` : model
  const error = new Error(`模型返回为空（${route}）：请重试，或检查模型设置/网络`)
  // @ts-expect-error 业务码
  error.code = 'model-empty'
  throw error
}

/** P4-A 资源规则：配音 / 渲染 / 合成视为重任务，同项目同时只允许一个 queued/running。 */
const HEAVY_STAGES = ['voice', 'render', 'mux', 'produce']
function ensureNoHeavyJob(queue, project, action) {
  const active = queue
    .list()
    .find(
      (job) =>
        HEAVY_STAGES.includes(String(job.stage ?? '')) &&
        ['queued', 'running'].includes(String(job.status ?? '')),
    )
  if (!active) return
  const name = active.stage === 'voice' ? '配音' : active.stage === 'render' ? '渲染' : '合成'
  throw new Error(
    `已有重任务在跑：${active.projectSlug ?? '未知项目'} 的${name}（${active.label ?? active.stage}），整机一次只允许一个重任务（${action} 被拒绝），等它结束再试。`,
  )
}

/** 工位视图 → 界面可用 JSON（时间戳带 +08:00 标签）。 */
function stationViewJson(project, view) {
  const record = view.record ?? {}
  return {
    id: view.station.id,
    number: view.station.number,
    name: view.station.name,
    kind: view.station.kind,
    confirm: view.station.confirm,
    purpose: view.station.purpose ?? '',
    status: record.status ?? 'open',
    statusLabel: STATUS_LABEL_CORE[record.status] ?? record.status ?? '',
    version: record.version ?? null,
    claimedBy: record.claimedBy ?? null,
    reason: record.reason ?? '',
    deps: view.deps ?? [],
    ready: Boolean(view.ready),
    blockedBy: view.blockedBy ?? [],
    checks: record.checks ?? [],
    attempts: record.attempts ?? 0,
    flagged: Boolean(record.flagged),
    needsConfirmReason: record.needsConfirmReason ?? '',
    inputs: view.station.inputs ?? [],
    outputs: view.station.outputs ?? [],
    updatedAtLabel: record.updatedAt ? core.formatShanghaiShort(record.updatedAt) : '',
    taskFile: view.taskFile,
  }
}

const STATUS_LABEL_CORE = Object.freeze({
  open: '待接',
  active: '进行中',
  checking: '待检',
  awaiting_confirm: '待开哥确认',
  passed: '通过',
  rejected: '退回',
  expired: '过期',
})

/** 第一个存在的文件（没有就 null）。 */
function firstExisting(files) {
  return files.find((file) => file && existsSync(file)) ?? null
}

/** 取文本末尾几行（时间线脚本失败时给人看的原因，不刷屏）。 */
function tailLines(text, max = 500) {
  const lines = String(text ?? '').trim().split(/\r?\n/).filter(Boolean)
  const tail = lines.slice(-6).join('；')
  return tail.length > max ? `…${tail.slice(-max)}` : tail
}

/** 配音文件扩展名（timeline.py 认的那几种）。 */
const VOICE_AUDIO_RE = /\.(wav|mp3|m4a|aac|flac|ogg)$/i
/** 旧「模型动作」按钮 → 所属环节（各环节 AI 用）。 */
const ACTION_STAGE = Object.freeze({ 'write-copy': 'script', 'review-copy': 'script', storyboard: 'storyboard', 'asset-spec': 'storyboard' })

export function createService({ config = {}, logger = console } = {}) {
  let settings = loadSettings(config)
  /** 这个环节指定的 AI（没指定 = null，跟随 DSH 默认）。 */
  const stageRoute = (stage) => {
    const sel = settings?.stageModels?.[String(stage ?? '')]
    return sel && sel.provider && sel.model ? { provider: sel.provider, model: sel.model, effort: sel.effort ?? null } : null
  }
  let roots = rootsOf(settings)
  /** 「派给负责 AI 做终稿」的会话接口：{ label, available(), start({title,prompt,cwd,project}) → {sessionId,url}, status?(id) → {state,lastText} }。 */
  let finalAgent = null
  /** 模板会话任务（开哥 12-10 19:16：AI 新建模板单拎「对话·模板」会话）：jobId → { state, result?, error?, sessionTitle } */
  const templateJobs = new Map()

  // ── 对话坞 ↔ DSH 会话（开哥 12-10）──
  const CHAT_STAGE_CN = { topic: '选题', script: '口播', storyboard: '分镜', preview: '预览', produce: '出片', template: '模板' }
  const CHAT_STAGE_ID = { topic: 'brief', script: 'copy', storyboard: 'storyboard', preview: 'contact-sheet', produce: 'render' }
  const chatSessionFile = (project) => join(project.dir, 'chat', 'dsh-sessions.json')
  const readChatSessions = (project) => {
    try {
      return JSON.parse(readFileSync(chatSessionFile(project), 'utf8')) ?? {}
    } catch {
      return {}
    }
  }
  const writeChatSessions = (project, map) => {
    mkdirSync(join(project.dir, 'chat'), { recursive: true })
    writeFileSync(chatSessionFile(project), JSON.stringify(map, null, 2))
  }
  async function runChatTurnInSession(project, prompt, route, signal, onSession) {
    const sessions = readChatSessions(project)
    let entry = sessions[prompt.stage]
    let sessionId = entry?.sessionId ?? null
    if (sessionId) {
      const snap = await finalAgent.snapshot(sessionId).catch(() => null)
      if (!snap?.exists) sessionId = null
    }
    const turn = `${prompt.prefix ?? '〔来自工作台对话坞〕'}\n${prompt.requirement}`
    let before = 0
    if (!sessionId) {
      const label = String(project.data.episode ?? project.slug)
      const title = `${label} 对话·${CHAT_STAGE_CN[prompt.stage] ?? prompt.stage}`
      const rememberSession = (id) => {
        if (sessions[prompt.stage]?.sessionId === id) return
        const current = readChatSessions(project)
        sessions[prompt.stage] = current[prompt.stage] = { sessionId: id, title, createdAt: new Date().toISOString() }
        writeChatSessions(project, current)
      }
      const started = await finalAgent.start({ title, prompt: turn, rawPrompt: true, cwd: project.dir, workspaceRoot: roots.projectsRoot, route: route ?? {}, onCreated: rememberSession })
      sessionId = started.sessionId
      rememberSession(sessionId)
      onSession?.(sessionId)
    } else {
      onSession?.(sessionId)
      before = (await finalAgent.snapshot(sessionId).catch(() => null))?.count ?? 0
      await finalAgent.send({ sessionId, text: turn, route })
    }
    let sawRunning = false
    let idleNoText = 0
    for (;;) {
      if (signal?.aborted) throw Object.assign(new Error('已停止'), { code: 'stopped' })
      await new Promise((r) => setTimeout(r, 1000))
      const snap = await finalAgent.snapshot(sessionId).catch(() => null)
      if (!snap) continue
      if (snap.state === 'running') {
        sawRunning = true
        idleNoText = 0
        continue
      }
      if (snap.count > before && snap.lastText) {
        return { text: snap.lastText, model: route?.model ?? null, provider: route?.provider ?? null, effort: route?.effort ?? null, sessionId }
      }
      if (sawRunning && ++idleNoText >= 5) {
        try {
          diag({ kind: 'chat-session-empty', slug: project.slug, stage: prompt.stage, sessionId, before, count: snap.count, state: snap.state, shape: snap.shape })
        } catch {
          /* ignore */
        }
        throw Object.assign(new Error('DSH 会话这一轮结束了但没有文字回复'), { code: 'model-empty' })
      }
    }
  }

  /** 对话坞正在跑的 AI：requestId → { stop() }。 */
  const chatRuns = new Map()

  /** 诊断：最近 20 条（模型设置/对话起止），GET /stage-models 带回 diag；同时写到 <projectsRoot>/.workbench/vwb-model-diag.log（位置固定，不依赖 TEMP）。 */
  const diagRing = []
  const diag = (entry) => {
    const line = { at: new Date().toISOString(), ...entry }
    diagRing.push(line)
    if (diagRing.length > 20) diagRing.shift()
    const text = JSON.stringify(line) + '\n'
    for (const dir of [join(roots.projectsRoot, '.workbench'), tmpdir()]) {
      try {
        mkdirSync(dir, { recursive: true })
        appendFileSync(join(dir, 'vwb-model-diag.log'), text, 'utf8')
      } catch {
        /* ignore */
      }
    }
  }

  /** 界面最近打开的项目（DSH 系统提示/工具用；只存 slug，不缓存项目对象）。 */
  let activeChatSlug = null

  const refresh = () => {
    settings = loadSettings(config)
    roots = rootsOf(settings)
    return roots
  }

  /** 项目根变了就重建 roots（设置页保存后调用）。 */
  const setSettings = (patch) => {
    settings = saveSettings(patch, config)
    roots = rootsOf(settings)
    core.ensureRoots(roots)
    return settings
  }

  const projectDirOf = (slug) => join(roots.projectsRoot, slug)

  /**
   * 把 core 的 Project 映射成 Client 契约里的 ProjectBrief。
   * @param {import('../../core/src/project.js').Project} project
   */
  const brief = (project) => {
    const summary = project.summary()
    const next = project.nextStage()
    return {
      slug: project.slug,
      title: project.data.title,
      episode: project.data.episode || '',
      createdAt: project.data.createdAt,
      createdAtLabel: core.formatShanghaiShort(project.data.createdAt),
      updatedAt: project.data.updatedAt,
      updatedAtLabel: core.formatShanghaiShort(project.data.updatedAt),
      progress: { done: summary.done, total: summary.total, counts: summary.counts },
      nextStage: next ? { id: next.id, title: next.title } : null,
      // P4-E：列表卡片 UI-V2 口径（6 阶段/5 关卡），14 站不进列表
      v2: core.projectV2View(project),
    }
  }

  /** @param {import('../../core/src/project.js').Project} project */
  const detail = (project) => {
    const stages = core.STAGES.map((stage) => {
      const record = project.stage(stage.id)
      const readiness = project.stageReadiness(stage.id)
      return {
        id: stage.id,
        order: stage.order,
        title: stage.title,
        group: stage.group,
        gate: stage.gate,
        description: stage.description,
        state: record.state,
        stateLabel: core.STATE_LABEL[record.state],
        version: record.version,
        note: record.note ?? '',
        ready: readiness.ready,
        blockedReason: readiness.reason,
        dependsOn: stage.dependsOn,
        updatedAtLabel: core.formatShanghaiShort(record.updatedAt),
        stale: project.staleOf ? project.staleOf(stage.id) : { stale: false },
      }
    })
    return {
      ...brief(project),
      dir: project.dir,
      spec: project.data.spec,
      stale: project.data.stale ?? {},
      stages,
    }
  }

  /** @param {import('../../core/src/project.js').Project} project */
  const history = (project, limit = 20) =>
    project.recentHistory(limit).map((entry) => ({
      at: entry.at,
      atLabel: core.formatShanghaiShort(entry.at),
      action: entry.action,
      stage: entry.stage,
      version: entry.version,
      note: entry.note,
      by: entry.by,
    }))

  const resolveProject = (slug) => {
    if (typeof slug !== 'string' || !core.isValidSlug(slug)) {
      throw new Error('项目标识无效。')
    }
    const dir = projectDirOf(slug)
    if (!existsSync(join(dir, 'project.json'))) {
      throw new Error(`找不到项目「${slug}」。`)
    }
    return core.Project.load(dir)
  }

  /** 模板库根（项目之外，跨项目复用）。 */
  const templateLib = () => core.templatesRoot(roots.projectsRoot)
  /** 项目所选模板（找不到/已删 → 内置 breaking-science）。 */
  const templateOf = (project) => {
    const id = core.projectTemplateId(project)
    const tpl = core.readTemplate(templateLib(), id)
    return tpl && !tpl.deletedAt ? tpl : core.readTemplate(templateLib(), core.DEFAULT_TEMPLATE_ID)
  }
  /** 模板 → 界面卡片（不带绝对路径，预览图走 /media?project=@templates）。 */
  const templateCard = (tpl) => {
    if (!tpl) return null
    const { previewFile, ...rest } = tpl
    return {
      ...rest,
      previewRel: previewFile ? `${tpl.id}/${tpl.preview}` : null,
      createdAtLabel: core.formatShanghaiShort(tpl.createdAt),
      guidanceSummary: String(tpl.guidance ?? '').split('\n').filter(Boolean).slice(0, 2).join(' ').slice(0, 90),
    }
  }
  const draftFile = (draftId) => {
    if (!/^d-[a-z0-9-]{4,40}$/.test(String(draftId ?? ''))) throw new Error('模板草稿标识无效')
    return join(templateLib(), '_drafts', `${draftId}.json`)
  }
  /** AI 回复的模板 JSON → 校验纠正 → 存成草稿（templates/_drafts）→ 返回草稿 + 3 个试帧镜。 */
  const finishTemplateDraft = (project, doc, { description, previous, body, model }) => {
    const { draft, fixes } = core.templateDraftFromReply(doc, { previous, current: templateOf(project), description })
    const draftId = 'd-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6)
    const record = { ...draft, draftId, prompt: description, refImage: String(body.refImage ?? ''), previousId: body.previousId ?? null, baseTemplateId: previous?.baseTemplateId ?? null, slug: project.slug, model, createdAt: core.isoShanghai(), trial: {} }
    mkdirSync(join(templateLib(), '_drafts'), { recursive: true })
    core.writeJson(draftFile(draftId), record)
    const keys = core.previewShots(project)
    return { draft: record, fixes, trialKeys: core.pickTrialKeys(keys, 3), fonts: core.FONT_OPTIONS, message: fixes.length ? `生成好了，自动纠正了 ${fixes.length} 处。` : '生成好了。' }
  }
  /** 把项目所选模板的 style 写进所有已存在的正式渲染根。 */
  const syncProjectStyle = (project) => {
    const tpl = templateOf(project)
    const written = []
    for (const dir of core.projectStyleTargets(project.dir)) written.push(core.writeStyleAsset(dir, tpl))
    const draftAssets = join(project.dir, 'render', 'shot-draft', 'src', 'assets')
    if (existsSync(draftAssets)) written.push(core.writeStyleAsset(draftAssets, tpl))
    return written
  }

  /**
   * P3 预览帧兜底（现有渲染只能整片出帧时）：
   * 入本项目现有渲染队列（同一个 Queue + core CLI），不新建渲染服务。
   */
  const enqueueWholeFilmRender = (project) => {
    ensureNoHeavyJob(queueOf(roots), project, 'enqueueWholeFilmRender')
    const queue = queueOf(roots)
    const label = `预览帧整片渲染 ${project.slug}`
    const existing = queue.list().find((item) => item.label === label && ['queued', 'running'].includes(item.status))
    if (existing) return existing
    return queue.enqueue({
      label,
      kind: 'stage',
      stage: 'render',
      projectSlug: project.slug,
      projectDir: project.dir,
      timeoutMs: 60 * 60 * 1000,
      command: {
        file: settings.nodePath || process.execPath,
        args: [cliPath(), 'render', project.dir, '--root', roots.projectsRoot],
        cwd: project.dir,
      },
    })
  }

  return {
    get roots() {
      return roots
    },
    get settings() {
      return settings
    },
    get coreVersion() {
      return '0.1.0'
    },

    /** 首屏：设置 + 项目列表 + 向导默认值。 */
    bootstrap() {
      const projects = core.Project.list(roots.projectsRoot).map(brief)
      return {
        settings,
        projects,
        defaults: {
          episode: suggestEpisode(projects),
          projectsRoot: roots.projectsRoot,
          templateSrc: (() => {
            try {
              return join(core.defaultTemplateDir(), 'src')
            } catch {
              return ''
            }
          })(),
        },
      }
    },

    /** 当前默认模板的段落元数据（按模板新建 / 文案页骨架用）。 */
    getTemplateInfo(templateSrc) {
      const src = String(templateSrc ?? '').trim() || join(core.defaultTemplateDir(), 'src')
      const meta = core.readTemplateScenes(src)
      return { src, scenes: meta.scenes, keys: meta.keys }
    },

    // ── W9 流水线工位 ────────────────────────────────────────────────────

    /** 14 站状态列表（流水线页）。 */
    getStations(slug) {
      const project = resolveProject(slug)
      const views = core.listStationViews(project).map((view) => stationViewJson(project, view))
      const summary = core.stationSummary(project)
      return { stations: views, summary }
    },

    /** 单站：工位卡全文 + 状态 + 任务包 + 版本 + 产物。 */
    getStation(slug, stationId) {
      const project = resolveProject(slug)
      const view = core.stationView(project, stationId)
      const json = stationViewJson(project, view)
      const stationMd = view.station.stationMd && existsSync(view.station.stationMd)
        ? readFileSync(view.station.stationMd, 'utf8')
        : ''
      const taskFile = core.stationTaskFile(project, view.station.id)
      const task = existsSync(taskFile) ? readFileSync(taskFile, 'utf8') : ''
      const versions = core.listStationVersions(project, view.station.id)
      return { ...json, stationMd, example: view.station.example, task, versions, taskFile }
    },

    /** 领工位：生成任务包。 */
    claimStation(slug, stationId, options = {}) {
      const project = resolveProject(slug)
      return core.claimStation(project, stationId, {
        by: options.by ?? 'model',
        buildTask: (ctx) => core.buildTaskPackage(ctx),
      }).then((result) => ({
        station: result.station.id,
        taskFile: result.taskFile,
        task: existsSync(result.taskFile) ? readFileSync(result.taskFile, 'utf8') : '',
      }))
    },

    /** 交件：快照版本 + 跑检查。 */
    async submitStation(slug, stationId, options = {}) {
      const project = resolveProject(slug)
      const result = await core.submitStation(project, stationId, {
        note: options.note,
        handoff: { notes: options.note ?? '', questions: Array.isArray(options.questions) ? options.questions : [] },
        check: (ctx) => core.runChecksFor(ctx.station.id, ctx),
      })
      return { ...result, view: stationViewJson(project, core.stationView(project, stationId)) }
    },

    /** 只跑检查（不交件）。 */
    async checkStation(slug, stationId) {
      const project = resolveProject(slug)
      const result = await core.checkStation(project, stationId, {
        check: (ctx) => core.runChecksFor(ctx.station.id, ctx),
      })
      return { ...result, view: stationViewJson(project, core.stationView(project, stationId)) }
    },

    /** 开哥退回。 */
    rejectStation(slug, stationId, note) {
      const project = resolveProject(slug)
      const result = core.rejectStation(project, stationId, note)
      return { ...result, view: stationViewJson(project, core.stationView(project, stationId)) }
    },

    /** 开哥通过（确认点）。 */
    approveStation(slug, stationId, note) {
      const project = resolveProject(slug)
      const result = core.approveStation(project, stationId, note)
      return { ...result, view: stationViewJson(project, core.stationView(project, stationId)) }
    },

    /**
     * 自动工位「运行」：直接调现有工具（配音/时间线/渲染/混音/QC/归档入队或同步跑）。
     * 返回 { queued, job?, message } —— 跑完再点「交件」让检查器核产物。
     */
    async runStation(slug, stationId, body = {}) {
      const station = core.readStation(stationId)
      const project = resolveProject(slug)
      switch (station.id) {
        case 'S05-import':
          return { queued: false, message: '素材导入请到「素材」页：PoseHub 动作库 / 导入交付 / App 动画，导入后回来「交件」。' }
        case 'S06-voice': {
          const result = this.startVoice(slug, body)
          return { queued: true, ...result }
        }
        case 'S07-timeline': {
          const result = await this.buildTimelineDoc(slug)
          return { queued: false, ...result }
        }
        case 'S10-render': {
          const result = this.startRender(slug, body)
          return { queued: true, ...result }
        }
        case 'S11-mix': {
          const result = this.startMix(slug)
          return { queued: true, ...result }
        }
        case 'S12-qc': {
          const result = await this.runQcNow(slug)
          return { queued: false, ...result }
        }
        case 'S14-archive': {
          const result = await core.buildArchive(project, { lang: body.lang ?? 'zh' })
          return { queued: false, ...result }
        }
        default:
          throw new Error(`工位 ${station.id} 不是自动工位；模型工位请「领工位」生成任务包。`)
      }
    },


    // ── UI v2 对话坞（P1）────────────────────────────────────────────────

    /** 当前阶段 refs + 关卡状态（对话坞/画布用）。 */
    getChat(slug, options = {}) {
      const project = resolveProject(slug)
      activeChatSlug = project.slug
      const savedStage = core.readChatState(project).stage
      const stage = String(options.stage ?? '').trim() || (core.CHAT_STAGES.includes(savedStage) ? savedStage : core.CHAT_STAGES[1])
      const refs = core.buildStageRefs(project, stage)
      const state = core.readChatState(project)
      // P3：分镜 / 预览两页给每镜附 frameRel（关键帧 / 样帧相对路径，没有就是 null）。
      // 扫描口径见 client-src/lib/frame-rel.js（纯函数，单测覆盖）。
      const withFrames =
        stage === 'storyboard' || stage === 'preview'
          ? { ...refs, items: withShotSeconds(attachFrameRels(project, refs.items)) }
          : refs
      return {
        stage,
        // 记住上次阶段：只有 chat-state 真写过（updatedAt）才算「上次在哪」，否则 null，界面按进度推导
        savedStage: state.updatedAt && core.CHAT_STAGES.includes(state.stage) ? state.stage : null,
        refs: withFrames,
        lastPatch: state.lastPatch ?? null,
        selection: state.selection ?? [],
        // 预览关卡要开哥点「预览通过」才算确认：只认 chat-state 里人点过的标记（不是 allPassed）。
        previewConfirmed: state.previewConfirmed === true,
        gates: core.gates(project),
        stages: core.stageStates(project),
      }
    },

    /** 写对话坞状态（切阶段 / 选中 id / 预览关卡确认）。 */
    setChatState(slug, patch = {}) {
      const project = resolveProject(slug)
      activeChatSlug = project.slug
      if (patch.previewConfirmed === true) {
        const progress = core.previewProgress(project)
        if (!progress.allPassed) throw new Error(`分镜预览未全部通过（${progress.passed}/${progress.total}）：逐镜全过后才能点「预览通过」`)
      }
      const next = core.writeChatState(project, {
        ...(patch.stage ? { stage: patch.stage } : {}),
        ...(Array.isArray(patch.selected) ? { selected: patch.selected.map(String) } : {}),
        ...(typeof patch.previewConfirmed === 'boolean' ? { previewConfirmed: patch.previewConfirmed } : {}),
      })
      return { state: next }
    },

    /** 口播段头（只管分组显示）：{key, name} 设/改/删，或 {breaks} 整体替换。 */
    setCopySection(slug, body = {}) {
      const project = resolveProject(slug)
      return core.setCopySection(project, body)
    },

    /** 校验 vwb-patch（不落盘）。 */
    previewChatPatches(slug, body = {}) {
      const project = resolveProject(slug)
      const out = core.previewPatches(project, body)
      diag({ kind: 'patch-preview', slug: project.slug, stage: out.stage, n: (body.patches ?? []).length, ids: (body.patches ?? []).map((p) => p?.id).slice(0, 12), ok: out.ok, firstDraft: out.firstDraft ?? false, bad: out.results.filter((r) => !r.ok).map((r) => `${r.id}:${r.problems.join('/')}`).slice(0, 6) })
      return out
    },

    /** 应用 vwb-patch（生成新版本，返回受影响下游）。 */
    async applyChatPatches(slug, body = {}) {
      const project = resolveProject(slug)
      activeChatSlug = project.slug
      try {
        const out = await core.applyPatches(project, body)
        diag({ kind: 'patch-apply', slug: project.slug, stage: body.stage, ok: true, version: out?.version ?? null })
        return out
      } catch (error) {
        diag({ kind: 'patch-apply', slug: project.slug, stage: body.stage, ok: false, message: String(error?.message ?? error).slice(0, 300) })
        throw error
      }
    },

    /** ⑤出片前置：UI v2 项目必须④预览全过（老项目不拦）。 */
    ensureOutStage(slug) {
      const project = resolveProject(slug)
      if (core.isChatProject(project)) core.requirePreviewPassed(project)
      return true
    },

    /** 对话历史（项目+阶段，落盘 jsonl）。 */
    getChatHistory(slug, stage) {
      const project = resolveProject(slug)
      return { stage, messages: core.readChatHistory(project, stage) }
    },

    /** 追加一条对话消息（落盘）。 */
    appendChat(slug, body = {}) {
      const project = resolveProject(slug)
      const message = core.appendChatMessage(project, body.stage, {
        role: body.role ?? 'user',
        text: String(body.text ?? ''),
        kind: body.kind ?? 'text',
        meta: body.meta ?? null,
      })
      return { message }
    },

    /** ④预览进度 + 逐镜通过（开哥点）。 */
    getPreview(slug) {
      const project = resolveProject(slug)
      return core.previewProgress(project)
    },

    markPreviewShot(slug, body = {}) {
      const project = resolveProject(slug)
      return core.markPreviewShot(project, body.key, body.ok, body.note)
    },

    /** 已通过卡「撤回」：把该镜从 preview-state 删掉 → 回到待看（不是「要改」）。 */
    withdrawPreviewShot(slug, body = {}) {
      const project = resolveProject(slug)
      return core.withdrawPreviewShot(project, body.key)
    },

    /**
     * 分镜素材清单（Hark 2026-12-09）：每镜要什么素材、放哪、叫什么、现在什么状态。
     * @param {string} slug
     * @param {{key?: string}} [query]
     */
    getMaterials(slug, query = {}) {
      const project = resolveProject(slug)
      const key = String(query.key ?? '').trim() || undefined
      const { rows, copyLines } = storyboardInputs(project)
      if (key && !rows.some((row) => String(row?.scene ?? row?.key ?? '').trim() === key)) throw new Error(`镜 ${key} 不在本期分镜里`)
      const list = core.buildMaterialList(project, { key, rows, copyLines })
      return { list, markdown: core.renderMaterialListMarkdown(list) }
    },

    /**
     * 派给 PoseHub 做素材（开哥 2026-12-10）：出任务书 → 在 PoseHub 目录开 DSH 会话（模型 = 「posehub」环节选的）。
     * keys 空 = 本期所有缺素材的镜。
     * @param {string} slug
     * @param {{keys?: string[]}} [body]
     */
    async dispatchPoseHub(slug, body = {}) {
      const project = resolveProject(slug)
      if (!finalAgent?.available?.()) throw new Error('这台 DSH 还接不上会话接口：先用「制作清单」复制给别的 AI。')
      const poseHubDir = String(settings.poseHubDir || '').trim()
      if (!poseHubDir || !existsSync(poseHubDir)) throw new Error(`PoseHub 目录不存在：${poseHubDir || '（没设）'}。到设置里改「PoseHub 目录」。`)
      const { rows, copyLines } = storyboardInputs(project)
      const full = core.buildMaterialList(project, { rows, copyLines })
      const wanted = Array.isArray(body.keys) && body.keys.length ? new Set(body.keys.map((k) => String(k).trim())) : null
      const shots = full.shots.filter((shot) => (wanted ? wanted.has(shot.key) : shot.status === 'missing'))
      if (shots.length === 0) throw new Error(wanted ? '选的镜不在本期分镜里' : '没有缺素材的镜')
      const list = { ...full, shots }
      list.context = poseHubContext(project, rows, copyLines, shots)
      const made = core.createPoseHubTask(project, list, { poseHubDir })
      const title = `${project.data.episode || project.slug} 素材 ${shots.map((s) => '@' + s.key).join(' ')}`.replace(/\s+/g, ' ').trim().slice(0, 80)
      // 这一单临时选的 AI（派单弹窗里选）；没传就用 PoseHub 环节已存的，传 null = DSH 默认
      const route = 'route' in body ? (body.route && body.route.provider && body.route.model ? { provider: String(body.route.provider), model: String(body.route.model), effort: body.route.effort ? String(body.route.effort) : null } : null) : stageRoute('posehub')
      const prompt = [
        `这是视频工作台派来的素材任务：基于 PoseHub 已有的动作素材，制作这期视频缺的 ${shots.length} 镜画面。`,
        `完整任务书：${made.file}。先完整读任务书（尤其「铁规矩」：PoseHub 已有的东西一点都不能改，新增的只放分支 ${made.branch} 的 ${made.saveRel}/），再开工。`,
      ].join('\n')
      const keysText = shots.map((s) => '@' + s.key).join(' ')
      const groupTitle = `素材制作-${project.data.episode || project.slug}-${keysText.length > 40 ? keysText.slice(0, 40) + '…' : keysText}`
      // 开哥 12-10 21:47：素材一律另开会话并行做，不再续在「对话·分镜」会话上；分镜上下文由任务书带（list.context）。
      try {
        // 自己的分组（开哥 12-10 14:15/14:27）：每单一个目录 <PoseHub>-video/<期>-<id>，分组名「素材制作-项目-分镜」，方便核对
        const groupDir = made.groupDir
        mkdirSync(groupDir, { recursive: true })
        const started = await finalAgent.start({ title, prompt, cwd: groupDir, workspaceRoot: groupDir, workspaceTitle: groupTitle, renameWorkspace: true, route, permission: 'danger-full-access' })
        core.updatePoseHubTask(project, made.id, { agent: { sessionId: started?.sessionId ?? null, title, group: started?.group ?? null, route, startedAt: new Date().toISOString() } })
      } catch (error) {
        core.updatePoseHubTask(project, made.id, { agent: { error: String(error?.message ?? error).slice(0, 300) } })
        throw new Error('会话没开起来：' + String(error?.message ?? error))
      }
      const model = route?.model ? `${route.model}${route.effort ? ' · ' + route.effort : ''}` : 'DSH 默认模型'
      return { id: made.id, keys: made.keys, branch: made.branch, sessionTitle: title, taskFile: made.file, message: `已派给 PoseHub（${model}）：${made.keys.map((k) => '@' + k).join(' ')}。去 DSH 左侧分组「${groupTitle}」找会话「${title}」；做完点「刷新素材」。` }
    },

    /**
     * 刷新素材：扫 materials/inbox，导入新的/变了的；有新导入且该镜已有草稿样帧时顺手重出草稿帧。
     * @param {string} slug
     * @param {{key?: string}} [body]
     */
    async refreshMaterials(slug, body = {}) {
      const project = resolveProject(slug)
      const key = String(body.key ?? '').trim() || undefined
      const { rows } = storyboardInputs(project)
      if (key && !rows.some((row) => String(row?.scene ?? row?.key ?? '').trim() === key)) throw new Error(`镜 ${key} 不在本期分镜里`)
      const result = await core.refreshMaterials(project, { key, rows, ffmpeg: settings.ffmpegPath || 'ffmpeg', onLog: (line) => logger.info?.('video-workbench: ' + line) })
      const frames = []
      for (const item of result.results) {
        if (item.result !== 'imported') continue
        const draftRel = `assets/frames/${sanitizeKey(item.key)}-draft.png`
        if (!existsSync(join(project.dir, ...draftRel.split('/')))) continue
        const rendered = renderDraftFrame(project, item.key, draftRel, settings.nodePath, { template: templateOf(project) })
        item.frame = rendered.frameRel ? { frameRel: rendered.frameRel } : { error: String(rendered.error || '草稿帧没出来').slice(0, 300) }
        frames.push({ key: item.key, ...item.frame })
      }
      const redone = frames.filter((entry) => entry.frameRel).length
      const failed = frames.filter((entry) => entry.error)
      let message = result.message
      if (redone) message += `；已重出 ${redone} 镜草稿样帧`
      if (failed.length) message += `；${failed.map((entry) => '@' + entry.key).join('、')} 草稿样帧没重出：${failed[0].error}`
      return { ...result, frames, message }
    },

    // ── 画面草稿批注 / 成片导演 / 成片制作包（Hark 2026-12-09）────────────────

    /** 改某镜批注/意图提示：不出新版、不动关卡；改了让成片导演过期。 */
    updateShotHints(slug, body = {}) {
      const project = resolveProject(slug)
      const key = String(body.key ?? '').trim()
      if (!key) throw new Error('要指定镜 key')
      const patch = {}
      if (body.notes !== undefined) patch.notes = String(body.notes ?? '').slice(0, 1000)
      if (body.intent !== undefined) patch.intent = String(body.intent ?? '')
      const result = core.updateShotHints(project, key, patch)
      return { ...result, message: result.changed ? (patch.notes !== undefined ? '批注已存；成片导演会按新批注重新导演。' : '意图提示已存。') : '没有变化。' }
    },

    /** ⑤画面页：当前导演稿 + 每镜批注 + 是否过期。 */
    getDirector(slug) {
      const project = resolveProject(slug)
      const director = core.readDirector(project)
      let rows = []
      try {
        rows = core.readStoryboard(project).rows ?? []
      } catch {
        rows = []
      }
      const notes = Object.fromEntries(rows.filter((r) => r.notes).map((r) => [r.scene, r.notes]))
      const stale = project.data.directorStale ?? null
      const tpl = templateOf(project)
      return {
        director,
        versions: core.listDirectorVersions(project),
        notes,
        stale: stale && Array.isArray(stale.keys) && stale.keys.length ? stale : null,
        staleMessage: stale && stale.keys?.length ? `有新批注（${stale.keys.join('、')}），建议重新导演` : '',
        templateChanged: Boolean(director && (director.templateId || core.DEFAULT_TEMPLATE_ID) !== tpl.id),
        template: templateCard(tpl),
      }
    },

    /** 重新导演整片（body.key 空）或一镜（body.key）。mock：body.mock 或 VWB_DIRECTOR_MOCK=1。 */
    async redirectFilm(slug, body = {}) {
      const project = resolveProject(slug)
      const key = String(body.key ?? '').trim()
      const record = await core.ensureFilmDirector(project, { redirect: true, redirectKey: key, directorMock: body.mock === true, roots: this.roots ?? undefined }, templateOf(project))
      if (!record) throw new Error('还没有时间线：先在⑤跑完「配音 → 时间线」再导演。')
      return { ...this.getDirector(slug), message: key ? `已重新导演 ${key}（${record.version}）。重渲画面后生效。` : `已重新导演整片（${record.version}）。重渲画面后生效。` }
    },

    /** 导出成片制作包：stages/picture/<v>/brief/{brief.md, manifest.json}。 */
    async exportFilmBrief(slug, body = {}) {
      const project = resolveProject(slug)
      const result = await core.exportFilmBrief(project, { template: templateOf(project), directorMock: body.mock === true })
      const rel = (file) => file.slice(project.dir.length + 1).replace(/\\/g, '/')
      return { version: result.version, briefRel: rel(result.brief), manifestRel: rel(result.manifest), dirRel: rel(result.dir), shots: result.shots, message: `成片制作包已导出：${rel(result.dir)}（brief.md + manifest.json），可以交给渲染机 AI 直接写动画出片。` }
    },

    /** 终稿页：最新导入的终稿 + QC + 制作包状态 + 交接包/收件箱/负责 AI 状态。 */
    getFinalCut(slug) {
      const project = resolveProject(slug)
      const imported = core.readImportedFinal(project)
      const director = core.readDirector(project)
      const briefDir = director ? join(project.dir, 'stages', 'picture', director.version, 'brief') : null
      const handoff = core.readHandoff(project)
      const check = core.handoffPreflight(project)
      const relOf = (abs) => abs.slice(project.dir.length + 1).replace(/\\/g, '/')
      return {
        final: imported ? { ...imported, url: `/video-workbench/media?project=${encodeURIComponent(project.slug)}&rel=${encodeURIComponent(imported.rel)}` } : null,
        versions: core.listFinalVersions(project),
        brief: briefDir && existsSync(join(briefDir, 'brief.md')) ? { version: director.version, dirRel: `stages/picture/${director.version}/brief`, dirAbs: briefDir } : null,
        handoff: handoff ? { id: handoff.id, target: handoff.target, status: handoff.status, createdAt: handoff.createdAt, dirAbs: handoff.dir, dirRel: relOf(handoff.dir), handoffAbs: join(handoff.dir, 'HANDOFF.md'), zipAbs: handoff.zip ?? null, expectedFile: handoff.expectedFile, inbox: handoff.inbox, agent: handoff.agent ?? null, imported: handoff.imported ?? null, assetsCopied: handoff.assetsCopied, fixed: handoff.fixed } : null,
        inbox: { dirAbs: core.inboxDir(project), files: core.scanFinalInbox(project).map(({ name, bytes, ready }) => ({ name, bytes, ready })) },
        preflight: { ok: check.ok, problems: check.problems },
        agent: { available: Boolean(finalAgent?.available?.()), label: finalAgent?.label ?? null },
      }
    },

    /**
     * 终稿交接包（Hark 2026-12-10 开哥）：target=external 导出给外部 AI（说明文件 + 材料 + 收件箱）；
     * target=agent 同一个包，再派给工作台内负责的 AI（DSH 新会话）。
     */
    async createFinalHandoff(slug, body = {}) {
      const project = resolveProject(slug)
      const target = body.target === 'agent' ? 'agent' : 'external'
      if (target === 'agent' && !finalAgent?.available?.()) throw new Error('这台 DSH 还接不上「派给 AI」（缺会话接口）：先用「导出交接包」发给外部 AI。')
      const made = await core.createFinalHandoff(project, { target, template: templateOf(project) })
      let zip = null
      if (target === 'external' && process.platform === 'win32') {
        // Windows 自带 bsdtar 能打 zip（-a 按扩展名）；失败不影响文件夹本身
        const zipFile = made.dir + '.zip'
        try {
          const r = await core.runProcess({ file: 'tar', args: ['-a', '-c', '-f', zipFile, '-C', made.dir, '.'], timeoutMs: 10 * 60 * 1000 })
          if (r.code === 0 && existsSync(zipFile)) { zip = zipFile; core.updateHandoff(project, made.id, { zip }) }
        } catch { /* 不打 zip 也能用 */ }
      }
      if (target === 'agent') {
        const prompt = finalAgentPrompt(project, made)
        try {
          const sessionTitle = `${project.data.episode || project.slug} ${project.data.title || ''} 终稿 ${made.id}`.replace(/\s+/g, ' ').trim()
          const started = await finalAgent.start({ title: sessionTitle, prompt, cwd: project.dir, workspaceRoot: roots.projectsRoot, project: project.slug })
          core.updateHandoff(project, made.id, { agent: { sessionId: started?.sessionId ?? null, title: sessionTitle, group: started?.group ?? null, url: started?.url ?? null, via: finalAgent.label ?? null, startedAt: new Date().toISOString(), state: 'running' } })
        } catch (error) {
          core.updateHandoff(project, made.id, { status: 'dispatch-failed', agent: { error: String(error?.message ?? error).slice(0, 300) } })
          throw new Error(`交接包 ${made.id} 已生成，但派给 AI 失败：${error?.message ?? error}。可以改用「导出交接包」发给外部 AI。`)
        }
      }
      project.recordHistory?.({ action: 'run', stage: 'final', version: made.id, note: target === 'agent' ? '派给 AI 做终稿' : '导出终稿交接包' })
      return {
        ...this.getFinalCut(slug),
        message: target === 'agent'
          ? `已派给 AI 做终稿（交接包 ${made.id}）。它做完把成片放进收件箱，工作台自动导入并质检。`
          : `交接包 ${made.id} 已导出：把${zip ? ' zip 或' : ''}文件夹发给外部 AI，成片放回收件箱即可自动导入。`,
      }
    },

    /** 收件箱巡检：写完的 mp4 自动导入 + QC；顺带刷新负责 AI 的会话状态。 */
    // ② 口播稿外部生成（开哥 12-10）：每次新建一个文件夹 + 说明；刷新列出；「用这一版」存成新版本
    scriptExternalList(slug) {
      const project = resolveProject(slug)
      const items = core.scanScriptExternal(project).map(({ id, dirAbs, fileAbs, file, ready, imported, lines, metrics, problems, error, mtime }) => ({
        id, dirAbs, fileAbs, file, ready, imported, lines, metrics, problems, error, mtime: mtime ?? null,
        mtimeLabel: mtime ? core.formatShanghaiShort(mtime) : '',
      }))
      return { rootAbs: core.scriptExternalRoot(project), items }
    },
    scriptExternalCreate(slug) {
      const project = resolveProject(slug)
      const out = core.createScriptExternal(project)
      diag({ kind: 'script-external-create', slug: project.slug, id: out.id })
      return { ...out, ...this.scriptExternalList(slug) }
    },
    async scriptExternalImport(slug, id) {
      const project = resolveProject(slug)
      const out = await core.importScriptExternal(project, id)
      diag({ kind: 'script-external-import', slug: project.slug, id, version: out.version })
      return { ...out, ...this.scriptExternalList(slug) }
    },

    async checkFinalInbox(slug) {
      const project = resolveProject(slug)
      const results = await core.importFinalInbox(project, { ffmpeg: settings.ffmpegPath || 'ffmpeg' })
      const handoff = core.readHandoff(project)
      if (handoff?.agent?.sessionId && handoff.status === 'waiting' && finalAgent?.status) {
        try {
          const st = await finalAgent.status(handoff.agent.sessionId)
          if (st && (st.state !== handoff.agent.state || st.lastText !== handoff.agent.lastText)) core.updateHandoff(project, handoff.id, { agent: { ...handoff.agent, state: st.state ?? handoff.agent.state, lastText: st.lastText ? String(st.lastText).slice(-600) : handoff.agent.lastText ?? null } })
        } catch { /* 查不到状态不影响收件箱 */ }
      }
      const bad = (r) => r.qc.checks.filter((c) => !c.ok && c.level === 'error')
      return {
        ...this.getFinalCut(slug),
        importedNow: results.map((r) => ({ name: r.name, version: r.version, qcOk: r.qc.ok })),
        message: results.length ? results.map((r) => `收到终稿 ${r.name} → ${r.version}，QC ${r.qc.ok ? '通过' : `${bad(r).length} 项不合格（${bad(r).map((c) => c.label).join('、')}）`}`).join('；') + '。成片确认仍需开哥点。' : '',
      }
    },

    /** 宿主注入「派给负责 AI」的会话接口（index.js 按 DSH 能力装配）。 */
    setFinalAgent(agent) {
      finalAgent = agent ?? null
    },
    /** 终稿 AI 用哪个模型：⑤出片环节指定的模型，没指定跟 DSH 默认。 */
    finalAgentRoute() {
      return stageRoute('produce')
    },

    /** 导入终稿（本机 mp4 路径）→ stages/final/v###/final.mp4 + 自动 QC。成片确认关卡仍只由开哥点。 */
    async importFinalCut(slug, body = {}) {
      const project = resolveProject(slug)
      const result = await core.importFinalCut(project, { file: String(body.path ?? '').trim(), ffmpeg: settings.ffmpegPath || 'ffmpeg', note: body.note })
      const bad = result.qc.checks.filter((c) => !c.ok && c.level === 'error')
      return { ...this.getFinalCut(slug), message: `终稿已导入 ${result.version}；QC ${result.qc.ok ? '通过' : `${bad.length} 项不合格（${bad.map((c) => c.label).join('、')}）`}。成片确认仍需开哥点。` }
    },

    // ── 视频模板库（Hark 2026-12-09）──────────────────────────────────────

    /** 模板库 + 本项目当前模板 + 过期草稿帧。slug 可空（只看库）。 */
    listVideoTemplates(slug = '') {
      const templates = core.listTemplates(templateLib()).map(templateCard)
      if (!slug) return { templates, currentId: null, fonts: core.FONT_OPTIONS }
      const project = resolveProject(slug)
      const current = templateOf(project)
      const stale = project.data.templateStale
      return {
        templates,
        currentId: current.id,
        current: templateCard(current),
        staleKeys: stale && stale.templateId === current.id && Array.isArray(stale.keys) ? stale.keys : [],
        storyboardLocked: Boolean(core.gates(project).storyboard),
        fonts: core.FONT_OPTIONS,
      }
    },

    /** 项目选用模板。分镜已定稿时要 body.confirm=true 才换。 */
    selectVideoTemplate(slug, body = {}) {
      const project = resolveProject(slug)
      const id = String(body.templateId ?? '').trim()
      const tpl = core.readTemplate(templateLib(), id)
      if (!tpl) throw new Error(`找不到模板「${id}」`)
      const storyboardLocked = Boolean(core.gates(project).storyboard)
      const result = core.setProjectTemplate(project, tpl, { confirm: body.confirm === true, storyboardLocked, by: 'user' })
      if (result.changed) syncProjectStyle(project)
      const message = result.needsConfirm
        ? result.message
        : result.changed
          ? `已换成「${tpl.name}」${result.staleKeys.length ? `，${result.staleKeys.length} 镜样帧过期了，可以用新模板重出` : ''}。`
          : `本期已经在用「${tpl.name}」。`
      return { ...result, message, ...this.listVideoTemplates(slug) }
    },

    /**
     * AI 新建模板：一句话（可带参考图路径、上一版草稿）→ 校验纠正后的模板草稿（存在 templates/_drafts）。
     * mock：body.mock=true 或环境变量 VWB_TEMPLATE_MOCK=1 时用固定示例，不调模型。
     */
    async generateVideoTemplate(slug, body = {}) {
      const project = resolveProject(slug)
      const description = String(body.description ?? '').trim().slice(0, 300)
      if (!description && !body.previousId) throw new Error('先用一句话说说想要什么样的模板')
      let previous = null
      if (body.previousId) previous = core.readJson(draftFile(body.previousId), null)
      // 「让 AI 改」库里已有模板：以它为上一版，存入时另起新模板，不覆盖原版
      if (!previous && body.baseTemplateId) {
        const base = core.readTemplate(templateLib(), String(body.baseTemplateId))
        if (!base || base.deletedAt) throw new Error('要改的模板不存在')
        if (!description) throw new Error('说一句想怎么改')
        previous = { name: base.name, style: base.style, look: base.look, guidance: base.guidance, baseTemplateId: base.id }
      }
      let doc
      let model = 'mock'
      const useSession = body.mock !== true && process.env.VWB_TEMPLATE_MOCK !== '1' && process.env.VWB_TEMPLATE_DIRECT !== '1' && Boolean(finalAgent?.available?.() && typeof finalAgent.send === 'function' && typeof finalAgent.snapshot === 'function')
      if (useSession) {
        // 走本期「对话·模板」会话：同一会话来回改，有上下文；回复里的模板 JSON 由工作台校验后存进 templates/_drafts
        const prompt = core.buildTemplatePrompt({ description, refImage: String(body.refImage ?? '').slice(0, 300), previous, current: templateOf(project) })
        const requirement = [
          prompt.system,
          '当前目录是本期项目目录：设计前可以先看本期口播和分镜，让模板贴合这期内容。不要改项目里的任何文件；模板由工作台校验后存进模板库。',
          prompt.messages[0].content,
          '最后一条回复只放模板 JSON。',
        ].join('\n\n')
        const jobId = 'tj-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6)
        const sessionTitle = `${project.data.episode ?? project.slug} 对话·模板`
        const job = { state: 'running', sessionTitle, startedAt: Date.now() }
        templateJobs.set(jobId, job)
        for (const [id, old] of templateJobs) if (Date.now() - old.startedAt > 6 * 3600e3) templateJobs.delete(id)
        const route = stageRoute('storyboard')
        runChatTurnInSession(project, { stage: 'template', requirement, prefix: '〔来自工作台模板库〕' }, route, null, null)
          .then((reply) => {
            job.result = finishTemplateDraft(project, core.parseTemplateReply(reply.text), { description, previous, body, model: reply.model ?? route?.model ?? 'DSH 会话' })
            job.state = 'done'
          })
          .catch((error) => {
            job.state = 'error'
            job.error = String(error?.message ?? error).slice(0, 300)
          })
        return { pending: true, jobId, sessionTitle, message: `已交给「${sessionTitle}」会话，做好自动出试帧。` }
      }
      if (body.mock === true || process.env.VWB_TEMPLATE_MOCK === '1') {
        doc = JSON.parse(JSON.stringify(core.MOCK_AI_TEMPLATE))
      } else {
        const status = core.getModelStatus()
        if (!status.available) {
          const error = new Error(status.reason || '没有可用的模型')
          // @ts-expect-error 业务码
          error.code = 'model-unavailable'
          throw error
        }
        const prompt = core.buildTemplatePrompt({ description, refImage: String(body.refImage ?? '').slice(0, 300), previous, current: templateOf(project) })
        const result = await core.complete({ system: prompt.system, messages: prompt.messages, maxTokens: 4096, temperature: 0.8, sessionId: 'vwb-' + project.slug + '-template', purpose: 'template', route: stageRoute('storyboard') })
        doc = core.parseTemplateReply(ensureModelText(result, status.provider ?? ''))
        model = result.model ?? status.model ?? ''
      }
      return finishTemplateDraft(project, doc, { description, previous, body, model })
    },

    /** 模板会话任务进度：running → done（带草稿与试帧镜）/ error。 */
    templateJobStatus(body = {}) {
      const job = templateJobs.get(String(body.jobId ?? ''))
      if (!job) throw new Error('模板任务不存在（工作台可能重启过），请重新生成')
      return { jobId: body.jobId, state: job.state, sessionTitle: job.sessionTitle, ...(job.state === 'done' ? job.result : {}), ...(job.state === 'error' ? { error: job.error } : {}) }
    },

    /** 用模板草稿（draftId）或已存模板（templateId）给本项目一镜出试帧（不动正式草稿帧）。 */
    renderTemplateTrial(slug, body = {}) {
      const project = resolveProject(slug)
      const key = String(body.key ?? '').trim()
      if (!core.previewShots(project).includes(key)) throw new Error(`镜 ${key} 不在本期分镜里`)
      let template
      let tag
      if (body.draftId) {
        const draft = core.readJson(draftFile(body.draftId), null)
        if (!draft) throw new Error('模板草稿不存在（可能已放弃），请重新生成')
        template = { id: draft.draftId, name: draft.name, style: draft.style, look: draft.look }
        tag = draft.draftId
      } else {
        template = core.readTemplate(templateLib(), String(body.templateId ?? ''))
        if (!template) throw new Error('模板不存在')
        tag = template.id
      }
      const outDir = join(project.dir, 'render', 'template-trial', tag)
      // 试帧按「成片导演」的规则版导演一次（构图/装饰/字幕动效都画出来），这样 3 张试帧能直观看出模板差异
      const rendered = renderDraftFrame(project, key, null, settings.nodePath, { template, outDir, name: `${sanitizeKey(key)}.png`, trial: true, directTrial: true })
      // 渲完把草稿根的 style 还原成项目所选模板，免得下一张正式草稿帧用错风格
      syncProjectStyle(project)
      if (!rendered.frameRel) return { key, frameRel: null, error: String(rendered.error || '试帧没渲出来（没有分镜或引擎不可用）').slice(0, 300) }
      if (body.draftId) {
        const file = draftFile(body.draftId)
        const draft = core.readJson(file, null)
        if (draft) core.writeJson(file, { ...draft, trial: { ...(draft.trial ?? {}), [key]: rendered.frameRel } })
      }
      return { key, frameRel: rendered.frameRel, message: '试帧出好了。' }
    },

    /** 模板草稿存入模板库（预览图 = 第一张试帧），select=true 时顺手选用。 */
    saveVideoTemplate(slug, body = {}) {
      const project = resolveProject(slug)
      const draft = core.readJson(draftFile(body.draftId), null)
      if (!draft) throw new Error('模板草稿不存在，请重新生成')
      const firstTrial = Object.values(draft.trial ?? {}).find((rel) => rel && existsSync(join(project.dir, ...String(rel).split('/'))))
      const saved = core.saveTemplate(templateLib(), {
        name: String(body.name ?? draft.name),
        description: draft.description,
        kind: 'ai',
        style: draft.style,
        look: draft.look,
        guidance: draft.guidance,
        createdBy: `AI（${draft.model || '模型'}）· ${project.data.episode || project.slug}`,
        prompt: draft.prompt,
      }, { previewFrom: firstTrial ? join(project.dir, ...String(firstTrial).split('/')) : undefined })
      let selected = null
      if (body.select !== false) selected = this.selectVideoTemplate(slug, { templateId: saved.id, confirm: body.confirm === true })
      return { template: templateCard(saved), selected, message: `「${saved.name}」已存进模板库${selected?.changed ? '并选用' : ''}。`, ...(selected?.needsConfirm ? { needsConfirm: true } : {}), ...this.listVideoTemplates(slug) }
    },

    /** 放弃模板草稿（软删：草稿文件改名 .discarded）。 */
    discardTemplateDraft(body = {}) {
      const file = draftFile(body.draftId)
      if (existsSync(file)) renameSync(file, file.replace(/\.json$/, '.discarded.json'))
      return { draftId: body.draftId, discarded: true }
    },

    /** 软删一个自定义模板。 */
    deleteVideoTemplate(body = {}) {
      return core.deleteTemplate(templateLib(), String(body.templateId ?? ''))
    },

    /** 模板预览图的字节流路径（media 路由 project=@templates）。 */
    resolveTemplateMedia(rel) {
      const raw = String(rel ?? '').replace(/\\/g, '/')
      const [id, name] = raw.split('/')
      if (!core.isValidTemplateId(id) || !name || raw.includes('..')) throw new Error('非法的媒体路径。')
      const tpl = core.readTemplate(templateLib(), id)
      if (!tpl || !tpl.previewFile || tpl.preview !== name) throw new Error(`文件不存在：${raw}`)
      return { file: tpl.previewFile, slug: '@templates' }
    },

    /**
     * P3「生成样帧」：给一镜出一张关键帧（Hark 2026-12-09 改单）。
     *
     * 顺序：
     *  1) 已经有样帧 → 直接返回 frameRel（不重复生成）；
     *  2) 本期有 shots.json + tl-zh.json → 用 TEMPLATE/engine/render-shots.mjs 逐镜渲一帧（PNG）；
     *  3) 已有整片成片（out/final.meta.json / out/*.mp4）→ ffmpeg 抽该镜中点一帧；
     *  4) 都没有 → 入现有渲染队列，如实返回「整片渲一帧，后续可逐镜」（frameRel 仍是 null）。
     */
    previewFrame(slug, body = {}) {
      const project = resolveProject(slug)
      const key = String(body.key ?? '').trim()
      if (!key) throw new Error('要指定镜 key')
      const shots = core.previewShots(project)
      if (!shots.includes(key)) throw new Error(`镜 ${key} 不在本期分镜里`)
      const item = (core.buildStageRefs(project, 'preview').items ?? []).find((entry) => entry.id === key) ?? { id: key }
      const existing = frameRelOf(project, item)
      if (existing && !isDraftFrameRel(existing)) {
        const absExisting = join(project.dir, ...existing.split('/'))
        const probe = inspectFrame(absExisting, settings.ffmpegPath || 'ffmpeg')
        if (probe.action === 'keep') {
          return { key, frameRel: existing, generated: false, mode: 'existing', pblack: probe.pblack, message: '这一镜已经有样帧了，直接刷新卡片即可。' }
        }
        if (probe.action === 'unknown') logger.warn?.('video-workbench: 已有样帧无法判断黑场（' + existing + '）：' + probe.warning)
        try {
          fsUnlinkSync(absExisting)
        } catch {
          /* ignore */
        }
      }
      // 画面草稿页自动出图（开哥 12-10：分镜阶段要直接看图）：只走草稿帧，不入整片渲染队列
      if (body.draftOnly === true) {
        if (existing && isDraftFrameRel(existing)) return { key, frameRel: existing, generated: false, mode: 'existing' }
        const drafted = renderDraftFrame(project, key, existing, settings.nodePath, { template: templateOf(project) })
        if (drafted.frameRel) return drafted
        return { key, frameRel: null, mode: 'draft', error: String(drafted.error || '草稿图没出来').slice(0, 300) }
      }
      const midpoint = shotMidSeconds(project, key, item)
      const seconds = midpoint.seconds
      const shotEngine = shotEngineInputs(project)
      if (shotEngine) {
        // 正式渲染根也带上所选模板的风格包
        try {
          core.writeStyleAsset(join(shotEngine.templateRoot, 'src', 'assets'), templateOf(project))
        } catch {
          /* ignore */
        }
        const rendered = renderShotFrame(project, key, seconds, shotEngine, settings.nodePath || process.execPath)
        if (rendered.frameRel) {
          return {
            key,
            frameRel: rendered.frameRel,
            generated: true,
            mode: 'shot',
            estimated: midpoint.estimated,
            message: `逐镜渲了一帧（render-shots.mjs，${seconds.toFixed(2)} s${midpoint.estimated ? '，估算位置' : '，时间线中点'}）。`,
          }
        }
      }
      const films = filmCandidates(project)
      const warnings = []
      for (const film of films) {
        const frameRel = extractFilmFrame(project, key, seconds, film, settings.ffmpegPath || 'ffmpeg')
        const abs = join(project.dir, ...frameRel.split('/'))
        const probe = inspectFrame(abs, settings.ffmpegPath || 'ffmpeg')
        if (probe.action !== 'keep') {
          if (probe.warning) warnings.push(film.split(/[\\/]/).pop() + '：' + probe.warning)
          try {
            fsUnlinkSync(abs)
          } catch {
            /* ignore */
          }
          continue
        }
        return {
          key,
          frameRel,
          generated: true,
          mode: 'film',
          source: film.split(/[\\/]/).pop(),
          estimated: midpoint.estimated,
          pblack: probe.pblack,
          warnings: warnings.length > 0 ? warnings : undefined,
          message: '整片渲一帧（从已渲成片 ' + formatSeconds(seconds) + ' s 抽帧' + (midpoint.estimated ? '，估算位置' : '，时间线中点') + '）；后续可逐镜。' + (warnings.length > 0 ? '（跳过 ' + warnings.length + ' 个无法判断的候选）' : ''),
        }
      }
      if (films.length > 0) {
        throw new Error(`成片抽帧全是黑场/空底或无法判断（候选 ${films.length} 个）：${warnings.join('；') || '候选均被判黑场'}。请确认成片文件或重渲后再试。`)
      }
      // 配音/正式镜头数据还没有（④预览常态）：按分镜秒数搭草稿时间轴 + 草稿 shots.json 逐镜出一帧
      const draftResult = renderDraftFrame(project, key, existing, settings.nodePath, { template: templateOf(project) })
      if (draftResult.frameRel) return draftResult
      const draftError = draftResult.error ?? ''
      if (draftError) logger.warn?.('video-workbench: 草稿样帧失败，改走整片渲染：' + draftError)
      const job = enqueueWholeFilmRender(project)
      return {
        key,
        frameRel: null,
        queued: true,
        mode: 'whole-film',
        message: '整片渲一帧（现有渲染只能整片出帧），后续可逐镜。刷到这一镜的样帧后再回来刷新。' + (draftError ? '（草稿样帧没渲出来：' + draftError.slice(0, 160) + '）' : ''),
        draftError: draftError || undefined,
        job: jobView(job),
      }
    },

    /** buildStageRefs 直通（工具 vwb_refs 用）。 */
    chatRefs(slug, stage) {
      return this.getChat(slug, { stage })
    },

    /** 界面当前项目/阶段/选中/关卡（systemPrompt.context 用）。 */
    activeChat() {
      if (!activeChatSlug) return null
      try {
        const project = resolveProject(activeChatSlug)
        const state = core.readChatState(project)
        return {
          slug: project.slug,
          episode: project.data.episode ?? '',
          title: project.data.title ?? '',
          stage: state.stage ?? 'script',
          selection: state.selected ?? [],
          gates: core.gates(project),
        }
      } catch {
        return null
      }
    },

    /** 对话坞 AI：阶段技能 + 选中 refs → 模型（返回可解析的 vwb-card / vwb-patch 文本）。 */
    /** 停掉对话坞某次 AI（开哥 12-10：发错了要能中断）。 */
    cancelChatAi(slug, body = {}) {
      const id = String(body.requestId ?? '')
      const run = chatRuns.get(id)
      if (!run) return { cancelled: false }
      run.stop()
      if (run.sessionId) Promise.resolve(finalAgent?.interrupt?.(run.sessionId)).catch(() => {})
      chatRuns.delete(id)
      return { cancelled: true }
    },

    async runChatAi(slug, body = {}) {
      const project = resolveProject(slug)
      activeChatSlug = project.slug
      const status = core.getModelStatus()
      if (!status.available) {
        const error = new Error(status.reason || '没有可用的模型')
        // @ts-expect-error 业务码
        error.code = 'model-unavailable'
        throw error
      }
      const stageNow = body.stage ?? core.readChatState(project).stage
      const catalogSummary = stageNow === 'topic' || stageNow === 'storyboard' ? await chatCatalogSummary() : ''
      const prompt = core.buildChatPrompt(project, { ...body, catalogSummary })
      // Hark 2026-12-09：DS 实测第 3 轮「臀大肌」90 秒无回复也无报错——模型调用没有超时，挂住就永远不回。
      // 给 150 秒上限：到点报错，界面显示「AI 没回，再发一次」，不再无声卡住。
      // 各环节指定了较高推理等级时放宽到 290 秒（Max 档会慢）
      const route = stageRoute(stageNow)
      const CHAT_AI_TIMEOUT_MS = route?.effort ? 290_000 : finalAgent?.available?.() ? 240_000 : 150_000
      const controller = new AbortController()
      let timer
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort()
          const sid = requestId ? chatRuns.get(requestId)?.sessionId : null
          if (sid) Promise.resolve(finalAgent?.interrupt?.(sid)).catch(() => {})
          const error = new Error(`AI ${Math.round(CHAT_AI_TIMEOUT_MS / 1000)} 秒没有回复（模型可能卡住了），请再发一次`)
          // @ts-expect-error 业务码
          error.code = 'model-timeout'
          reject(error)
        }, CHAT_AI_TIMEOUT_MS)
      })
      const requestId = String(body.requestId ?? '')
      const stopped = new Promise((_, reject) => {
        if (!requestId) return
        chatRuns.set(requestId, {
          stop: () => {
            controller.abort()
            const error = new Error('已停止')
            // @ts-expect-error 业务码
            error.code = 'stopped'
            reject(error)
          },
        })
      })
      stopped.catch(() => {})
      // 多轮记忆（开哥 12-10：要像真实 DSH 对话一样能接着上一条改）：带同阶段最近几轮
      let memory = { messages: [], note: '' }
      try {
        memory = core.buildChatHistoryMessages(project, prompt.stage, String(body.requirement ?? body.text ?? body.prompt ?? ''))
      } catch {
        /* 历史读不到就按单轮走 */
      }
      const memoryRule = memory.messages.length
        ? '\n\n---\n\n前面几轮是开哥和你在这一阶段的对话记录，用来理解他说的「上一版」「刚才那句」「再短一点」等指代；但画布上的当前稿以本轮消息里的 refs / 选题卡为准，旧回复里的文本可能没被采用或已被他改过，before 必须照本轮 refs 逐字写。'
        : ''
      const chatDiag = (kind, extra = {}) => diag({ kind, slug: project.slug, stage: prompt.stage, ...extra })
      const chatStarted = Date.now()
      chatDiag('chat-ai-start', { requirement: String(body.requirement ?? '').slice(0, 40), focusFields: body.focusFields ?? null, memoryTurns: memory.messages.length })
      // 开哥 12-10：「DSH 里已经有完整的对话功能…复用 DSH 完整功能，以后装不同 skill 也通用」
      // 有会话接口就走真 DSH 会话（每项目每阶段一个，进「视频工作台」分组）；没有才退回直连模型。
      const useSession = Boolean(finalAgent?.available?.() && typeof finalAgent.send === 'function' && typeof finalAgent.snapshot === 'function') && process.env.VWB_CHAT_DIRECT !== '1'
      const existingCopyVersions = useSession && prompt.stage === 'script' ? new Set(core.listVersionIds(project, 'copy')) : null
      const viaSession = () => runChatTurnInSession(project, prompt, route, controller.signal, (id) => {
        const run = requestId ? chatRuns.get(requestId) : null
        if (run) run.sessionId = id
      })
      let result
      try {
        result = await Promise.race([
          useSession ? viaSession() : core.complete({ system: prompt.system + memoryRule, messages: [...memory.messages, { role: 'user', content: memory.note ? memory.note + '\n\n' + prompt.user : prompt.user }], maxTokens: route?.effort ? 16384 : 8192, signal: controller.signal, sessionId: 'vwb-' + project.slug + '-' + prompt.stage, route }),
          timeout,
          stopped,
        ])
        chatDiag('chat-ai-done', { ms: Date.now() - chatStarted })
      } catch (error) {
        chatDiag('chat-ai-error', { ms: Date.now() - chatStarted, code: error?.code ?? '', message: String(error?.message ?? error).slice(0, 200) })
        throw error
      } finally {
        clearTimeout(timer)
        if (requestId) chatRuns.delete(requestId)
      }
      const text = ensureModelText(result, status.provider ?? '')
      chatDiag('chat-ai-text', { chars: text.length, hasPatch: text.includes('vwb-patch'), head: text.slice(0, 160) })
      let savedCopyVersion
      if (existingCopyVersions) {
        const copy = core.Project.load(project.dir).stage('copy')
        const saved = copy.versions?.find(({ id }) => id === copy.version && !existingCopyVersions.has(id))
        if (saved?.note?.startsWith('DSH 会话改稿')) savedCopyVersion = saved.id
      }
      return { stage: prompt.stage, selected: prompt.selected, text, model: result?.model ?? null, provider: result?.provider ?? null, effort: result?.effort ?? null, ...(savedCopyVersion ? { savedCopyVersion } : {}) }
    },

    listProjects() {
      return core.Project.list(roots.projectsRoot).map(brief)
    },

    // ── 删除 / 最近删除（Hark 2026-12-09：开哥要能删测试期；软删，移到 <项目根>/.trash，可恢复）──
    listTrash() {
      const trashRoot = join(roots.projectsRoot, '.trash')
      if (!existsSync(trashRoot)) return { items: [] }
      const items = []
      for (const name of readdirSync(trashRoot)) {
        const dir = join(trashRoot, name)
        try {
          if (!statSync(dir).isDirectory() || !existsSync(join(dir, 'project.json'))) continue
          const data = JSON.parse(readFileSync(join(dir, 'project.json'), 'utf8'))
          const meta = existsSync(join(dir, '.deleted.json'))
            ? JSON.parse(readFileSync(join(dir, '.deleted.json'), 'utf8'))
            : {}
          items.push({
            id: name,
            slug: meta.slug ?? name.replace(/__\d+$/, ''),
            episode: data.episode ?? '',
            title: data.title ?? name,
            deletedAt: meta.deletedAt ?? '',
            deletedAtLabel: meta.deletedAt ? core.formatShanghaiShort(meta.deletedAt) : '',
          })
        } catch {
          /* 坏目录跳过 */
        }
      }
      items.sort((a, b) => String(b.deletedAt).localeCompare(String(a.deletedAt)))
      return { items }
    },

    deleteProjects(slugs = []) {
      const list = (Array.isArray(slugs) ? slugs : [slugs]).map((s) => String(s ?? '').trim()).filter(Boolean)
      if (list.length === 0) throw new Error('没有要删除的项目。')
      const trashRoot = join(roots.projectsRoot, '.trash')
      mkdirSync(trashRoot, { recursive: true })
      const deleted = []
      const failed = []
      for (const slug of list) {
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(slug) || slug.startsWith('.')) {
          failed.push({ slug, reason: '项目名不合法' })
          continue
        }
        const src = projectDirOf(slug)
        if (!existsSync(join(src, 'project.json'))) {
          failed.push({ slug, reason: '找不到这个项目' })
          continue
        }
        const at = new Date().toISOString()
        const id = `${slug}__${Date.now()}`
        try {
          renameSync(src, join(trashRoot, id))
          try {
            writeFileSync(join(trashRoot, id, '.deleted.json'), JSON.stringify({ slug, deletedAt: at }, null, 2))
          } catch {
            /* 元数据写不上也不影响恢复（按目录名回退 slug） */
          }
          deleted.push({ slug, id })
        } catch (cause) {
          failed.push({ slug, reason: String(cause?.code === 'EBUSY' || cause?.code === 'EPERM' ? '文件被占用（可能正在渲染或被打开）' : cause?.message ?? cause) })
        }
      }
      return { deleted, failed, projects: core.Project.list(roots.projectsRoot).map(brief) }
    },

    restoreProjects(ids = []) {
      const list = (Array.isArray(ids) ? ids : [ids]).map((s) => String(s ?? '').trim()).filter(Boolean)
      if (list.length === 0) throw new Error('没有要恢复的项目。')
      const trashRoot = join(roots.projectsRoot, '.trash')
      const restored = []
      const failed = []
      for (const id of list) {
        if (id.includes('/') || id.includes('\\') || id.startsWith('.')) {
          failed.push({ id, reason: '不合法' })
          continue
        }
        const src = join(trashRoot, id)
        if (!existsSync(join(src, 'project.json'))) {
          failed.push({ id, reason: '最近删除里没有它' })
          continue
        }
        let baseSlug = id.replace(/__\d+$/, '')
        try {
          const meta = JSON.parse(readFileSync(join(src, '.deleted.json'), 'utf8'))
          if (meta.slug) baseSlug = meta.slug
        } catch {
          /* 用目录名 */
        }
        let slug = baseSlug
        let n = 2
        while (existsSync(join(roots.projectsRoot, slug))) {
          slug = `${baseSlug}-${n}`
          n += 1
        }
        try {
          renameSync(src, join(roots.projectsRoot, slug))
          try {
            unlinkSync(join(roots.projectsRoot, slug, '.deleted.json'))
          } catch {
            /* 无所谓 */
          }
          restored.push({ id, slug })
        } catch (cause) {
          failed.push({ id, reason: String(cause?.message ?? cause) })
        }
      }
      return { restored, failed, projects: core.Project.list(roots.projectsRoot).map(brief) }
    },

    getProject(slug) {
      const project = resolveProject(slug)
      return { project: detail(project), history: history(project) }
    },

    /**
     * 新建一期。可选：从 TEMPLATE 播种 + 同步写选题三件套。
     * @param {{title?: string, episode?: string, fromTemplate?: boolean, brief?: Record<string,string>}} input
     */
    async createProject(input = {}) {
      // UI-V2 §新建：一键新建（draft:true）不要求标题，先叫「待定题」，开哥在 ① 选题点「定题」时用选题卡标题回填
      const draft = input.draft === true
      const title = String(input.title ?? '').trim() || (draft ? DRAFT_TITLE : '')
      if (title === '') throw new Error('标题不能为空。')
      const episode = String(input.episode ?? '').trim()
      if (episode !== '' && !/^EP\.\d{1,3}$/.test(episode)) {
        throw new Error('期号格式应为 EP.05 这种（EP. + 数字）。')
      }
      const baseSlug = makeSlug(title, episode)
      // Hark 2026-12-09：名字退化撞已有目录时不要 400，自动加 -2/-3 后缀
      let slug = baseSlug
      let suffix = 2
      while (existsSync(join(roots.projectsRoot, slug))) {
        slug = `${baseSlug}-${suffix}`
        suffix += 1
      }
      core.ensureRoots(roots)
      const project = core.Project.create({
        projectsRoot: roots.projectsRoot,
        slug,
        title,
        episode,
        roots: roots.projectsRoot,
      })

      let seeded = null
      const templateSrc = String(input.templateSrc ?? '').trim()
      const templateDir = templateSrc === '' ? null : (templateSrc.replace(/[\\\\/]src[\\\\/]?$/, '') || templateSrc)
      const briefFields = input.brief ?? {}
      const hasBrief = Object.values(briefFields).some(
        (value) => typeof value === 'string' && value.trim() !== '',
      )
      if (input.fromTemplate !== false) {
        try {
          if (templateDir) {
            // 按模板新建（Hark 2026-12-08）：文案生成「段落键 + 中文段名、正文为空」的骨架
            seeded = await core.seedFromTemplate(project, { templateDir, skeleton: true, brief: false })
          } else {
            // 向导已经给了选题三件套就不再播种模板 brief，避免同阶段出现两个版本
            seeded = await core.seedFromTemplate(project, { brief: !hasBrief, content: input.fromTemplate === true })
          }
          project.recordHistory({
            action: 'seed',
            stage: 'copy',
            note: `从模板播种 ${seeded.seeded.map((item) => `${item.stage}/${item.version}`).join('、')}`,
          })
          project.save()
        } catch (error) {
          logger.warn?.(`video-workbench: 模板播种失败：${error instanceof Error ? error.message : error}`)
          seeded = null
        }
      }

      if (hasBrief) {
        const written = await core.writeBrief(project, briefFields, {
          note: '新建向导写入选题三件套',
          generator: '新建向导',
        })
        project.recordHistory({ action: 'run', stage: 'brief', version: written.version, note: '向导写入' })
        project.save()
      }

      if (draft && title === DRAFT_TITLE) {
        project.data.titlePending = true
        project.save()
        // 一键新建 = 直接进 ① 选题空白对话（UI-V2 §新建）
        core.writeChatState(core.Project.load(project.dir), { stage: 'topic' })
      }

      const fresh = core.Project.load(project.dir)
      return { project: detail(fresh), seeded: Boolean(seeded) }
    },

    async writeBrief(slug, fields = {}) {
      const project = resolveProject(slug)
      const written = await core.writeBrief(project, fields, {
        note: '看板补登选题三件套',
        generator: '看板',
      })
      project.recordHistory({ action: 'run', stage: 'brief', version: written.version, note: '补登' })
      project.save()
      const fresh = core.Project.load(project.dir)
      return {
        project: detail(fresh),
        brief: { version: written.version, markdown: written.markdown, checks: written.checks },
      }
    },

    approve(slug, stageId, note) {
      const project = resolveProject(slug)
      project.approve(stageId, { note, by: '开哥' })
      if (stageId === 'brief') syncDraftTitle(project)
      const fresh = core.Project.load(project.dir)
      return { project: detail(fresh), history: history(fresh) }
    },

    reject(slug, stageId, note) {
      const project = resolveProject(slug)
      project.reject(stageId, { note, by: '开哥' })
      const fresh = core.Project.load(project.dir)
      return { project: detail(fresh), history: history(fresh) }
    },

    history(slug, limit) {
      const project = resolveProject(slug)
      return { history: history(project, Number(limit) > 0 ? Number(limit) : 20) }
    },

    // ── 文案（W3）────────────────────────────────────────────────────────

    /** 当前文案 + 版本列表。 */
    getCopy(slug) {
      const project = resolveProject(slug)
      return { copy: copyDoc(project), versions: core.listCopyVersions(project) }
    },

    /** 用持久会话映射找项目及 core 阶段，绝不用浏览器当前选择或模型提供的 slug。 */
    stageSessionDraft(sessionId, title) {
      if (!sessionId || !existsSync(roots.projectsRoot)) return null
      let match = null
      for (const entry of readdirSync(roots.projectsRoot, { withFileTypes: true })) {
        if (!entry.isDirectory() || !core.isValidSlug(entry.name)) continue
        const sessions = readChatSessions({ dir: projectDirOf(entry.name) })
        for (const [stage, stageId] of Object.entries(CHAT_STAGE_ID)) {
          const stored = sessions[stage]
          if (stored?.sessionId !== sessionId || stored.title !== title) continue
          const project = resolveProject(entry.name)
          const prefix = `${project.data.episode} 对话·`
          if (title !== `${prefix}${CHAT_STAGE_CN[stage]}` && title !== `${prefix}${stage}`) continue
          if (match) return null // 重复映射不猜写入目标
          let versionDir = null
          try { versionDir = core.currentVersionDir(project, 'copy') } catch { versionDir = null }
          match = { slug: project.slug, dir: project.dir, stageId, version: project.stage(stageId).version ?? null, file: versionDir ? join(versionDir, 'lines', 'zh.json') : null }
        }
      }
      return match
    },

    /** 存整份会话稿：使用 CLI copy-save 的同一 core 函数，但只进待确认。 */
    async saveScriptSessionDraft(slug, lines, note) {
      const project = resolveProject(slug)
      const previous = new Map(core.readCopy(project).lines.map((line) => [line.key, line]))
      if (!Array.isArray(lines) || !lines.length) throw new Error('请提交整份口播稿。')
      const keys = new Set()
      const complete = lines.map((line) => {
        const key = typeof line?.key === 'string' ? line.key.trim() : ''
        if (!key || keys.has(key) || typeof line.text !== 'string' || !(line.silent === null || (Number.isFinite(line.silent) && line.silent > 0))) {
          throw new Error('每句须有唯一 key、text 与 silent（正秒数或 null）。')
        }
        keys.add(key)
        const saved = previous.get(key)
        return { key, text: line.text, silent: line.silent, rate: line.rate ?? saved?.rate, pitch: line.pitch ?? saved?.pitch }
      })
      const missing = [...previous.keys()].filter((key) => !keys.has(key))
      if (missing.length) throw new Error(`请提交整份口播稿，缺少原稿句：${missing.join('、')}`)
      if (!complete.some((line) => line.silent === null && line.text.trim())) throw new Error('口播稿不能没有口播正文。')
      const detail = typeof note === 'string' ? note.trim().replace(/\s+/g, ' ').slice(0, 160) : ''
      const { version, metrics } = await core.saveCopyVersion(project, complete, {
        note: detail ? `DSH 会话改稿：${detail}` : 'DSH 会话改稿', review: true,
      })
      return { version, chars: metrics.chars, estimatedSeconds: metrics.estimatedSeconds, overBudget: metrics.overChars > 0 || metrics.overSeconds > 0 }
    },

    /** 实时分析（不落盘）。 */
    analyzeCopyDraft(lines) {
      const normalized = core.normalizeLines(lines ?? [])
      return core.analyzeCopy(normalized)
    },

    /** 保存成新版本（永不覆盖）。 */
    async saveCopyDoc(slug, lines, note, options = {}) {
      const project = resolveProject(slug)
      // review：界面结构性改动（挪句、加空句）只进「待确认」，关卡只由开哥点
      await core.saveCopyVersion(project, lines ?? [], { note: note ?? '工作台保存文案', ...(options.review === true ? { review: true } : {}) })
      const fresh = core.Project.load(project.dir)
      return { copy: copyDoc(fresh), versions: core.listCopyVersions(fresh) }
    },

    /** 跑 copy-check（写检查批次，推进状态）。 */
    async runCopyCheck(slug) {
      const project = resolveProject(slug)
      const result = await core.runTarget(project, 'copy-check')
      const fresh = core.Project.load(project.dir)
      return {
        ok: result.ok,
        report: result.report,
        files: result.files,
        totals: result.totals,
        state: fresh.stage('copy').state,
        copy: copyDoc(fresh),
        versions: core.listCopyVersions(fresh),
      }
    },

    /** 版本对比：不给 from/to 时默认「上一版 vs 当前版」。 */
    copyDiff(slug, fromArg, toArg) {
      const project = resolveProject(slug)
      const versions = core.listCopyVersions(project)
      if (versions.length < 2) throw new Error('只有一版文案，没有可对比的上一版。')
      const to = toArg || versions[0].id
      const from = fromArg || versions[1].id
      return core.diffCopyVersions(project, from, to)
    },

    // ── 分镜（W3）───────────────────────────────────────────────────────

    getStoryboard(slug) {
      const project = resolveProject(slug)
      return { storyboard: storyboardDoc(project), versions: core.listStoryboardVersions(project) }
    },

    async saveStoryboardDoc(slug, rows, note, options = {}) {
      const project = resolveProject(slug)
      // 定稿后改分镜（Hark 2026-12-09 开哥 C）：先确认一次，确认后撤回定稿回待确认、画面草稿样帧标过期
      if (core.gates(project).storyboard && options.confirm !== true) {
        return { needsConfirm: true, message: '分镜已定稿。保存新版本会撤回分镜定稿、画面草稿样帧标过期，需要重新点定稿。确定保存吗？', storyboard: storyboardDoc(project), versions: core.listStoryboardVersions(project) }
      }
      await core.saveStoryboardVersion(project, rows ?? [], { note: note ?? '工作台保存分镜' })
      const fresh = core.Project.load(project.dir)
      return { storyboard: storyboardDoc(fresh), versions: core.listStoryboardVersions(fresh) }
    },

    // ── 模型阶段（W3）───────────────────────────────────────────────────

    /** 模型可用性与可执行动作。 */
    modelStatus() {
      const status = core.getModelStatus()
      return { model: { ...status, actions: MODEL_ACTIONS } }
    },

    /**
     * 跑一次模型动作。**只产出草稿**：不自动落盘，界面确认后再保存成新版本。
     * @param {string} slug
     * @param {'write-copy'|'review-copy'|'storyboard'|'asset-spec'} action
     * @param {Record<string, any>} [input]
     */
    async runModel(slug, action, input = {}) {
      const project = resolveProject(slug)
      const status = core.getModelStatus()
      if (!status.available) {
        const error = new Error(status.reason || '没有可用的模型')
        // @ts-expect-error 业务码
        error.code = 'model-unavailable'
        throw error
      }
      if (!MODEL_ACTIONS.some((item) => item.id === action)) {
        throw new Error(`未知的模型动作：${action}`)
      }

      const copy = core.readCopy(project)
      const storyboard = core.readStoryboard(project)
      const brief = readBriefFields(project)
      const lineText = copy.lines
        .map((line, index) => `${index + 1}. ${line.silent ? '（无口播 Tag）' : line.text.replace(/[|^]/g, '')}`)
        .join('\n')

      /** @type {{prompt: string, maxTokens: number}} */
      let request
      if (action === 'write-copy') {
        const nextN = nextVersionNumber(project, 'copy')
        request = {
          maxTokens: 2048,
          prompt: core.buildPrompt('write-copy', {
            N: nextN,
            NN: (project.data.episode || 'EP.00').replace(/^EP\./, ''),
            题目: project.data.title,
            受众: brief.audience || '（待补）',
            核心论点: brief.thesis || '（待补）',
            钩子: brief.hook || '（待补）',
            结构: brief.structure || '钩子 → 怎么做 → 为什么 → 用在哪些场景/动作 → 要点/练法 → 收尾',
            '片尾 App': brief.app || '（待补）',
            事实与出处: brief.research || '无（本轮不写数字）',
            '如果是改稿：上一版全文 + 开哥原话意见': lineText
              ? `上一版全文：\n${lineText}\n开哥意见：${input.comment ?? '按 STYLE 与预算自行优化，不要改结构'}`
              : '',
          }),
        }
      } else if (action === 'review-copy') {
        if (copy.lines.length === 0) throw new Error('还没有文案可审。')
        request = {
          maxTokens: 2048,
          prompt: core.buildPrompt('review-copy', {
            编号行稿件: lineText,
            列表: brief.research || '无',
            '粘贴脚本输出': core.renderCopyReport(core.checkCopy(copy.lines)),
          }),
        }
      } else if (action === 'storyboard') {
        if (copy.lines.length === 0) throw new Error('还没有文案，先写文案再拆分镜。')
        request = {
          maxTokens: 3072,
          prompt: core.buildPrompt('storyboard', {
            lines: lineText,
            'tl-zh.json 的 scenes 和 beats': '（暂无时间线，按口播顺序给建议时长）',
            'id — 内容 — 机位 — 帧数': storyboard.rows.length
              ? storyboard.rows.map((row) => `${row.asset || '（缺）'} — ${row.scene} — ${row.picture}`).join('\n')
              : '（素材库为空）',
          }),
        }
      } else {
        if (storyboard.rows.length === 0) throw new Error('还没有分镜表，先拆分镜再写素材单。')
        const needNew = storyboard.rows.filter((row) => row.asset.trim() === '' || /需新做|待定/.test(row.asset))
        request = {
          maxTokens: 3072,
          prompt: core.buildPrompt('asset-spec', {
            NN: (project.data.episode || 'EP.00').replace(/^EP\./, ''),
            slug: project.slug,
            SHA: '（待填：3D-Pose-Hub main 提交）',
            版本: '（待填）',
            '分镜表里每个需新做的素材：用途、对应口播句': needNew.length
              ? needNew.map((row) => `${row.scene}：${row.copy}`).join('\n')
              : '全部素材现成，无需新做',
            '素材库 id 列表': storyboard.rows.map((row) => row.asset).filter(Boolean).join('、') || '无',
            N: nextVersionNumber(project, 'asset-spec'),
          }),
        }
      }

      const result = await core.complete({
        messages: [{ role: 'user', content: request.prompt }],
        maxTokens: Math.max(Number(request.maxTokens) || 0, 4096),
        sessionId: 'vwb-' + project.slug + '-' + action,
        route: stageRoute(ACTION_STAGE[action] ?? ''),
      })
      const modelText = ensureModelText(result, status.provider ?? '')

      /** @type {Record<string, unknown>} */
      const extra = {}
      if (action === 'write-copy') {
        extra.proposal = { lines: core.modelTextToLines(modelText, copy.lines) }
        extra.proposal.metrics = core.analyzeCopy(extra.proposal.lines).metrics
      } else if (action === 'storyboard') {
        extra.proposal = { rows: core.modelTableToRows(modelText) }
      }
      return {
        ok: true,
        action,
        text: modelText,
        usage: result.usage ?? {},
        model: result.model ?? status.model,
        saved: false,
        ...extra,
      }
    },

    // ── 配音 / 时间线 / 素材（W4）────────────────────────────────────────

    /** 合成计划（混音/渲染/QC 谁复用、谁跑）——前端步骤列表只读这个，不在前端算。 */
    getProducePlan(slug) {
      const project = resolveProject(slug)
      return { plan: producePlanOf(project).plan }
    },

    /** 耗时任务前自检（只读）：action = mix（合成）/ render（渲染画面）/ shot（单镜重渲）/ all */
    getPreflight(slug, action = 'mix') {
      const project = resolveProject(slug)
      return preflightOf(project, ['mix', 'render', 'shot', 'all'].includes(String(action)) ? String(action) : 'mix')
    },

    /**
     * ⑤ 一键出片的四步现状（配音 → 时间线 → 画面 → 合成+QC）：只读，前端据此排计划。
     * 每步给 done / stale / 关键计数，判断口径和各自的「开始」接口一致。
     */
    getProduceFlow(slug) {
      const project = resolveProject(slug)
      const vplan = core.planVoice(project)
      const voice = core.readVoice(project)
      const spoken = vplan.lines.filter((line) => !line.silent && line.status !== 'empty')
      const timeline = core.readTimeline(project)
      const voiceAt = Date.parse(project.stage('voice').updatedAt || '') || 0
      const timelineAt = Date.parse(project.stage('timeline').updatedAt || '') || 0
      const timelineStaleMark = project.staleOf('timeline')
      const timelineOlder = Boolean(timeline?.version) && Boolean(voice.version) && voiceAt > timelineAt
      const { plan, source, final, picture } = producePlanOf(project)
      const qc = readQcReport(project, final)
      const active = queueOf(roots)
        .list()
        .filter((job) => job.projectSlug === project.slug && ['queued', 'running'].includes(String(job.status ?? '')))
        .map(jobView)
      return {
        voice: {
          total: spoken.length,
          todo: vplan.todo.length,
          version: voice.version ?? null,
          complete: spoken.length > 0 && vplan.todo.length === 0,
          stale: project.staleOf('voice').stale === true,
        },
        timeline: {
          version: timeline?.version ?? null,
          stale: timelineStaleMark.stale === true || timelineOlder,
          staleReason: timelineOlder ? '配音比时间线新' : timelineStaleMark.reason || '',
        },
        picture: { source: source.kind, ...picture, contactSheet: contactSheetView(project) },
        mix: {
          plan,
          finalExists: final?.exists === true,
          qcOk: qc.exists ? qc.ok === true : null,
        },
        active,
      }
    },

    /**
     * ⑤「渲染画面」：有项目画面源（src 模板 / 导入 run）→ 入队 `vwb produce --steps mix,render`
     * （带画面版本，之后「合成」能复用）；没有 → 用默认 TEMPLATE src 模板渲染（与成片页同一入口）。
     */
    startPictureRender(slug, options = {}) {
      this.ensureOutStage(slug)
      const project = resolveProject(slug)
      const source = core.pickPictureSource(project)
      if (source.kind === 'none') {
        const src = String(options?.src ?? '').trim() || join(core.defaultTemplateDir(), 'src')
        if (!existsSync(join(src, 'index.html'))) {
          throw new Error(`没有画面源：项目里没有 src 模板、也没导入 run，默认模板 ${src} 也找不到 index.html。先到素材页准备画面。`)
        }
        return { via: 'template', ...this.startTemplateRender(slug, { src, reuseMix: true, force: options?.force === true, allowPlaceholders: options?.allowPlaceholders !== false, contactSheet: !options?.shotKey, shotKey: options?.shotKey }) }
      }
      return { via: 'produce', ...this.startProduce(slug, { steps: ['mix', 'render'], force: options?.force === true, allowPlaceholders: options?.allowPlaceholders !== false, contactSheet: true }) }
    },

    /** 合成成片：一个重任务按计划跑 混音 → 渲染 → QC（跳过的不跑，失败停在当期步）。 */
    startProduce(slug, options = {}) {
      this.ensureOutStage(slug)
      const project = resolveProject(slug)
      ensureNoHeavyJob(queueOf(roots), project, 'startProduce')
      const requested = Array.isArray(options?.steps)
        ? options.steps.map(String)
        : typeof options?.steps === 'string' && options.steps.trim() !== ''
          ? options.steps.split(',').map((item) => item.trim())
          : null
      // 自检：跑了必然失败的（配音没配完、时间线对不上配音、文案段落对不上模板）直接拦下，不排任务
      if (options?.skipPreflight !== true) assertPreflight(project, requested ? 'render' : 'mix')
      const base = producePlanOf(project, { force: options?.force === true })
      // 没有项目画面源但画面已由模板渲好：合成只跑 QC（混音/渲染都在模板渲染里做过了）
      let steps = requested ?? base.steps
      if (!requested && base.source.kind === 'none' && !base.final?.exists) {
        throw new Error('还没有画面：先在「画面」页点「渲染画面」，再合成。')
      }
      // 只跑 QC 却拿过期画面去比时间线，必然「时长不一致」失败（开哥 22:07 EP.947：画面 59.73s / 时间线 55.07s）：直接说清楚
      // 2026-12-09 23:12 开哥：「等了半天最后告诉我失败」→ 合成发现画面过期时不再报错，自动先重渲画面（含混音）再质检，一个任务跑完
      if (Array.isArray(steps) && steps.length === 1 && steps[0] === 'qc' && base.picture && base.picture.done === false && base.final?.exists) {
        const src = String(options?.src ?? '').trim() || join(core.defaultTemplateDir(), 'src')
        if (!existsSync(join(src, 'index.html'))) {
          throw new Error(`画面是按旧时间线渲的（${base.picture.reason || '时间线变了'}），默认模板 ${src} 找不到，没法自动重渲：先在「样片·画面」点「渲染画面」。`)
        }
        return {
          via: 'template',
          rerender: base.picture.reason || '画面过期',
          ...this.startTemplateRender(slug, { src, reuseMix: false, force: options?.force === true, allowPlaceholders: options?.allowPlaceholders !== false, thenQc: true, skipPreflight: true }),
        }
      }
      const plan = steps ? core.limitPlan(base.full, steps) : base.full
      const args = [cliPath(), 'produce', project.dir, '--root', roots.projectsRoot]
      if (options?.force === true) args.push('--force')
      // 用户在⑤确认过「缺素材用占位框出片」才带；不带时缺素材照旧报错
      if (options?.allowPlaceholders !== false) args.push('--allow-placeholders')
      // ⑤「渲染画面」：先自动出 6 帧关键帧拼图（画面步第一小步），再整片渲染；不用 --force 绕过
      if (options?.contactSheet === true) args.push('--contact-sheet')
      if (steps) args.push('--steps', steps.join(','))
      const pictureOnly = Array.isArray(steps) && !steps.includes('qc')
      const job = queueOf(roots).enqueue({
        label: `${pictureOnly ? '渲染画面' : '合成成片'} ${project.slug}（${plan.map((step) => step.label + (step.action === 'skip' ? '复用' : '跑')).join(' → ')}）`,
        kind: 'stage',
        stage: 'produce',
        projectSlug: project.slug,
        projectDir: project.dir,
        timeoutMs: 120 * 60 * 1000,
        command: { file: settings.nodePath || process.execPath, args, cwd: project.dir },
      })
      return { queued: true, plan, job: jobView(job) }
    },

    /** 配音现状 + 计划（谁已配、谁要重配）。 */
    getVoice(slug) {
      const project = resolveProject(slug)
      return { voice: voiceDoc(project), plan: core.planVoice(project) }
    },

    /**
     * 开始配音：不占 HTTP 请求，丢进持久队列由 CLI 跑（W5 的渲染也走这条路）。
     * @param {string} slug
     * @param {{force?: boolean, keys?: string[]}} [options]
     */
    startVoice(slug, options = {}) {
      this.ensureOutStage(slug)
      const project = resolveProject(slug)
      ensureNoHeavyJob(queueOf(roots), project, 'startVoice')
      const plan = core.planVoice(project)
      const keys = Array.isArray(options.keys)
        ? options.keys.map((item) => String(item).trim()).filter(Boolean)
        : []
      if (plan.todo.length === 0 && !options.force && keys.length === 0) {
        return { queued: false, reason: '所有句子都已配好，无需重配。', plan }
      }
      const queue = queueOf(roots)
      const args = [cliPath(), 'voice', project.dir, '--root', roots.projectsRoot]
      if (options.force) args.push('--force')
      if (keys.length > 0) args.push('--keys', keys.join(','))
      const job = queue.enqueue({
        label: keys.length === 1
          ? `单句重配 @${keys[0]} ${project.slug}`
          : keys.length > 0
            ? `重配 ${keys.length} 句 ${project.slug}`
            : `配音 ${project.slug}（${plan.todo.length} 句）`,
        kind: 'stage',
        stage: 'voice',
        projectSlug: project.slug,
        projectDir: project.dir,
        timeoutMs: 30 * 60 * 1000,
        command: {
          file: settings.nodePath || process.execPath,
          args,
          cwd: project.dir,
        },
      })
      return { queued: true, job: jobView(job), plan, keys }
    },

    /** 队列现状（界面轮询用）。 */
    getQueue() {
      const queue = queueOf(roots)
      queue.recover()
      return {
        summary: queue.summary(),
        jobs: queue.list().slice(-40).reverse().map(jobView),
      }
    },

    /**
     * 队列执行器：插件进程里每 2 秒试跑一个任务。
     *
     * 为什么需要它：界面只负责**入队**（配音/混音/渲染都是 CLI 子进程），必须有人来消费队列。
     * 队列本身用 `runner.lock` 保证全局串行，所以多开/重复调用是安全的——抢不到锁就直接跳过。
     * @returns {Promise<{ran: boolean, job?: any}>}
     */
    async runQueueOnce() {
      const queue = queueOf(roots)
      const outcome = await queue.runOnce()
      if (outcome.skipped) return { ran: false, reason: outcome.reason }
      return { ran: true, job: jobView(outcome.job) }
    },

    /** 取消一个排队中/运行中的任务（运行中的会发取消信号，由 runner 收尾）。 */
    cancelJob(id) {
      const queue = queueOf(roots)
      const result = queue.cancel(String(id ?? ''))
      return { ...result, summary: queue.summary() }
    },

    /** 重试：失败/被中断/被取消的任务重新入队（P0-1 的「重试」按钮）。 */
    resumeJob(id) {
      const queue = queueOf(roots)
      const job = queue.resume(String(id ?? ''))
      return { job: jobView(job), summary: queue.summary() }
    },

    // ── W8 四个机器阶段的界面入口（与 CLI 同一套 core 逻辑，不另写）──────────

    /** 素材单：生成并进「待开哥确认」；顺带返回样帧查看记录（谁、何时）。 */
    async runAssetSpec(slug) {
      const project = resolveProject(slug)
      const result = await core.saveAssetSpec(project)
      const fresh = core.Project.load(project.dir)
      return { version: result.version, spec: result.spec, review: core.readSampleReview(fresh) ?? null }
    },

    /** 素材单当前状态（含样帧谁看过、何时）。 */
    getAssetSpec(slug) {
      const project = resolveProject(slug)
      const review = core.readSampleReview(project) ?? null
      return { version: project.stage('asset-spec').version ?? null, review, spec: core.buildAssetSpec(project) }
    },

    /** 记录「样帧被看过」。 */
    recordSampleReview(slug, options = {}) {
      const project = resolveProject(slug)
      const review = core.recordSampleReview(project, { by: options.by, note: options.note })
      return { review }
    },

    /** 工程搭建：复制 TEMPLATE src 到项目 src/template。 */
    async runScaffold(slug, options = {}) {
      if (!options.src) throw new Error('缺少 TEMPLATE src 路径（src）。')
      const project = resolveProject(slug)
      const result = await core.scaffoldProject(project, { src: String(options.src) })
      return { version: result.version, manifest: result.manifest }
    },

    /** 画面合成：写 assets/tl-zh.json 与清单。 */
    async runCompose(slug, options = {}) {
      this.ensureOutStage(slug)
      if (!options.src) throw new Error('缺少 TEMPLATE src 路径（src）。')
      const project = resolveProject(slug)
      const result = await core.composeProject(project, { src: String(options.src), lang: options.lang })
      return { version: result.version, manifest: result.manifest }
    },

    /** 关键帧自查：模板渲染器抽帧，或从已渲好的视频抽帧。 */
    async runContactSheet(slug, options = {}) {
      this.ensureOutStage(slug)
      const project = resolveProject(slug)
      const times = Array.isArray(options.times) ? options.times.map(Number).filter((value) => Number.isFinite(value)) : undefined
      if (options.video) {
        const result = await core.buildContactSheetFromVideo(project, { video: String(options.video), times })
        return { version: result.version, mode: result.mode, times: result.times, sheet: result.sheet }
      }
      if (!options.src) throw new Error('关键帧自查需要 TEMPLATE src（src）或已渲好的视频（video）。')
      const result = await core.buildContactSheet(project, { src: String(options.src), times })
      return { version: result.version, mode: 'template', times: result.times, sheet: result.sheet }
    },

    /**
     * 素材导入：从渲染机标准交付（git 仓库 + RGB-alpha mp4 + index.json）生成 assets/。
     * 与 CLI `vwb import-assets` 同一个 core 实现（P0-3）。
     */
    async importAssets(slug, options = {}) {
      if (!options.repo || !options.ref || !options.dir) {
        throw new Error('素材导入需要 repo / ref / dir 三个参数。')
      }
      const project = resolveProject(slug)
      const assetsDir = options.target ? String(options.target) : join(project.dir, 'src', 'template', 'assets')
      const ids = Array.isArray(options.ids) ? options.ids.map(String) : undefined
      const slotAliases = options.slotAliases && typeof options.slotAliases === 'object' ? options.slotAliases : undefined
      const result = await core.importDeliveryClips({
        repo: String(options.repo),
        ref: String(options.ref),
        dir: String(options.dir),
        assetsDir,
        ids: ids?.length ? ids : undefined,
        slotAliases,
        stagingDir: join(project.dir, 'out', '.asset-staging'),
      })
      return { report: result.report, assetsDir }
    },

    /** PoseHub 动作库：通道 → catalog（校验 sha）→ 搜索。 */
    async getPoseHubCatalog(slug, options = {}) {
      const project = resolveProject(slug)
      const CHANNELS = ['dev', 'beta', 'stable']
      const pack = String(options.pack ?? '').trim()
      const channel = options.channel ?? (CHANNELS.includes(pack) ? pack : undefined)
      const loaded = await core.loadCatalog({ channel, pack: channel ? undefined : (pack || undefined) })
      const actions = core.searchCatalog(loaded.catalog, options.search, Number(options.limit) || 60)
      return {
        pack: loaded.pack,
        catalogSha: loaded.catalogSha,
        catalogShaPinned: loaded.catalogShaPinned,
        channel: loaded.channel,
        total: loaded.catalog.actions.length,
        actions,
      }
    },

    /** 从 PoseHub 导入一个动作（id@rev + start/count/step），默认写项目 src/template/assets。 */
    async importPoseHubAction(slug, options = {}) {
      if (!options.ref) throw new Error('缺少动作引用（id@rev 或 id）。')
      const project = resolveProject(slug)
      const assetsDir = options.target ? String(options.target) : join(project.dir, 'src', 'template', 'assets')
      const result = await core.importPoseHubAction({
        ref: String(options.ref),
        pack: options.pack ? String(options.pack) : undefined,
        channel: options.channel ? String(options.channel) : undefined,
        start: Number.isFinite(options.start) ? Number(options.start) : undefined,
        count: Number.isFinite(options.count) ? Number(options.count) : undefined,
        step: Number.isFinite(options.step) ? Number(options.step) : undefined,
        assetsDir,
      })
      return { ...result, assetsDir }
    },

    /** 素材导入报告（frames/box 清单给界面显示）。 */
    getImportedAssets(slug) {
      const project = resolveProject(slug)
      const assetsDir = join(project.dir, 'src', 'template', 'assets')
      const pose = core.readJson(join(assetsDir, 'pose.json'), null)
      return {
        assetsDir,
        exists: Boolean(pose),
        actions: pose?.actions ?? {},
        ids: Object.keys(pose?.actions ?? {}),
      }
    },

    /** 时间线 + 每段波形峰值。 */
    getTimeline(slug, options = {}) {
      const project = resolveProject(slug)
      const timeline = core.readTimeline(project)
      const buckets = Number(options.buckets) > 0 ? Number(options.buckets) : 160
      // 卡结构（timeline.py 写的 assets/tl-zh.json 原样 + 版本）：⑤时间线页三条轨按它画（口播/字幕/切点都在里面）
      const cardFile = join(project.dir, 'assets', 'tl-zh.json')
      const cardDoc = existsSync(cardFile) ? core.readJson(cardFile, null) : null
      const card = cardDoc && typeof cardDoc === 'object' && cardDoc.scenes ? { ...cardDoc, version: timeline.version ?? null } : null
      return {
        timeline: {
          ...timeline,
          scenes: core.attachPeaks(project, timeline.scenes, { buckets }),
        },
        card,
      }
    },

    /**
     * 按当前配音重建时间线并保存新版本。
     *
     * Hark 清单 1（2026-12-09）：不再调老的 core.buildTimeline（那套是「句长首尾相接」的老口径），
     * 改为跑 TEMPLATE/src/timeline.py zh —— 读 src/lines/zh.json + src/voice/zh/ + timing.json，
     * 产出卡结构 assets/tl-zh.json（duration/scenes/voice/subs/beats + frames/cuts/timelineVersion/voiceVersion）。
     * 再把卡结构同步成 core 的时间线版本，界面时间线编辑器/老阶段继续能用。
     */
    async buildTimelineDoc(slug) {
      this.ensureOutStage(slug)
      let project = resolveProject(slug)
      // 收紧停顿放在排时间线之前（开哥 23:29）：以前混音时才收紧，配音时长一变，刚核对过的时间线就作废了
      if (!core.isTightened(project) && core.readVoice(project).lines.length > 0) {
        await core.tightenVoice(project, { ffmpeg: settings.ffmpegPath || 'ffmpeg', roots, cacheDir: join(project.dir, 'out', '.tighten') })
        project = core.Project.load(project.dir)
      }
      const srcDir = join(project.dir, 'src')
      const voiceDir = join(srcDir, 'voice', 'zh')
      // ⑤ 一键出片：工作台「配音」产物在 stages/voice/<版本>/voice/zh，timeline.py 读 src/voice/zh —— 先同步过去
      syncVoiceToSrc(project, srcDir)
      let audioFiles = []
      try {
        audioFiles = readdirSync(voiceDir)
      } catch {
        audioFiles = []
      }
      if (!audioFiles.some((name) => VOICE_AUDIO_RE.test(name))) {
        throw new Error('还没有配音，先跑「配音」再生成时间线（python timeline.py zh 要读 src/voice/zh/NN-key.wav）。')
      }
      const script = join(core.defaultTemplateDir(), 'src', 'timeline.py')
      if (!existsSync(script)) {
        throw new Error(`找不到时间线脚本：${script}（仓库 TEMPLATE/src/timeline.py 缺失）。`)
      }
      const outDir = join(project.dir, 'assets')
      const timing = firstExisting([
        join(project.dir, 'timing.json'),
        join(srcDir, 'timing.json'),
        join(project.dir, 'stations', 'S07-timeline', 'timing.json'),
      ])
      const voiceReport = firstExisting([
        join(srcDir, 'voice-report.json'),
        join(project.dir, 'voice-report.json'),
      ])
      const args = [script, 'zh', '--src', srcDir, '--out', outDir]
      if (timing) args.push('--timing', timing)
      if (voiceReport) args.push('--voice-report', voiceReport)
      const tempDir = roots?.cacheDirs?.TEMP ?? (roots?.cacheRoot ? join(roots.cacheRoot, 'tmp') : null)
      const logFile = join(project.dir, 'out', 'timeline-python.log')
      const result = await core.runProcess({
        file: settings.pythonPath || 'python',
        args,
        cwd: srcDir,
        // 中文 Windows 上 python 默认 GBK：显式 UTF-8；临时目录落到 E 盘缓存（不写 C 盘）
        env: { PYTHONIOENCODING: 'utf-8', ...(tempDir ? { TEMP: tempDir, TMP: tempDir } : {}) },
        roots,
        timeoutMs: 10 * 60 * 1000,
        logFile,
      })
      if (result.code !== 0) {
        const reason = tailLines(result.stderr || result.stdout) || '没有任何输出'
        throw new Error(
          `时间线脚本失败（python timeline.py zh，退出码 ${result.code ?? result.signal ?? '未知'}）：${reason}。` +
            '先查 src/lines/zh.json、src/voice/zh 的配音文件与 timing.json 格式；完整日志在 out/timeline-python.log。',
        )
      }
      const tlFile = join(outDir, 'tl-zh.json')
      const tlDoc = existsSync(tlFile) ? core.readJson(tlFile, null) : null
      if (!tlDoc || typeof tlDoc.scenes !== 'object' || tlDoc.scenes === null) {
        throw new Error(`时间线脚本跑完了，但没有写出卡结构 assets/tl-zh.json（${tlFile}）；看 out/timeline-python.log。`)
      }
      // 卡结构 → core 时间线版本（界面「时间线」页和老的下游阶段继续可用）
      const voicedKeys = new Set((Array.isArray(tlDoc.voice) ? tlDoc.voice : []).map((line) => String(line?.key ?? '')))
      const scenes = Object.entries(tlDoc.scenes).map(([key, span]) => {
        const start = Number(span?.[0] ?? 0)
        const end = Number(span?.[1] ?? start)
        return {
          key,
          start,
          end,
          duration: Math.round((end - start) * 1000) / 1000,
          silent: !voicedKeys.has(key),
          text: '',
          picture: '',
          asset: '',
          status: 'mapped',
        }
      })
      const saved = await core.saveTimeline(project, scenes, { note: 'TEMPLATE/src/timeline.py 重建（卡结构 assets/tl-zh.json）', voiceVersion: project.stage('voice')?.version ?? '', builder: 'timeline.py' })
      const fresh = core.Project.load(project.dir)
      const timeline = core.readTimeline(fresh)
      return {
        built: saved.version,
        script: 'TEMPLATE/src/timeline.py zh',
        timelineVersion: tlDoc.timelineVersion ?? null,
        frames: tlDoc.frames ?? null,
        logFile,
        timeline: {
          ...timeline,
          scenes: core.attachPeaks(fresh, timeline.scenes, { buckets: 160 }),
        },
      }
    },

    /** 保存拖拽后的时间线（新版本）。 */
    async saveTimelineDoc(slug, scenes, note) {
      const project = resolveProject(slug)
      const before = core.readTimeline(project)
      await core.saveTimeline(project, scenes ?? [], { note: note ?? '工作台拖动后保存', voiceVersion: before.voiceVersion ?? '', builder: before.builder ?? '' })
      const fresh = core.Project.load(project.dir)
      const timeline = core.readTimeline(fresh)
      return {
        timeline: {
          ...timeline,
          scenes: core.attachPeaks(fresh, timeline.scenes, { buckets: 160 }),
        },
      }
    },

    /** 素材清单与对账。 */
    getAssets(slug) {
      const project = resolveProject(slug)
      const report = core.assetsReport(project)
      return {
        assets: {
          ...report,
          items: report.items.map((item) => ({
            ...item,
            url: `/video-workbench/media?project=${encodeURIComponent(project.slug)}&rel=${encodeURIComponent(item.rel)}`,
          })),
        },
      }
    },

    /**
     * 把项目内的相对路径解析成绝对路径（媒体预览用）。
     * 只允许项目目录内的文件，挡住 `..` 与绝对路径。
     * @param {string} slug
     * @param {string} rel
     */
    resolveMedia(slug, rel) {
      if (slug === '@templates') return this.resolveTemplateMedia(rel)
      const project = resolveProject(slug)
      const raw = String(rel ?? '').replace(/\\/g, '/')
      if (raw === '' || raw.includes('..') || raw.startsWith('/')) {
        throw new Error('非法的媒体路径。')
      }
      const candidate = join(project.dir, raw)
      if (!existsSync(candidate)) throw new Error(`文件不存在：${raw}`)
      // 先解析真实路径再判归属：挡符号链接逃逸，也挡 ep05 / ep05-x 这种前缀误判。
      let real
      let rootReal
      try {
        real = realpathSync(candidate)
        rootReal = realpathSync(project.dir)
      } catch {
        throw new Error(`文件不存在：${raw}`)
      }
      const prefix = rootReal.endsWith(sep) ? rootReal : `${rootReal}${sep}`
      if (real !== rootReal && !real.startsWith(prefix)) {
        throw new Error('非法的媒体路径。')
      }
      return { file: real, slug: project.slug }
    },

    // ── 混音 / 渲染 / 质检 / 版本历史（W5）──────────────────────────────

    /** 成片页数据：成片、混音、QC 报告、版本摘要。 */
    getFinal(slug) {
      const project = resolveProject(slug)
      const final = core.readFinal(project)
      const mix = core.readMix(project)
      const qc = readQcReport(project, final)
      return {
        final: { ...final, url: final.url ?? null },
        mix,
        qc,
        placeholder: final.exists ? final.mode === 'placeholder-subtitles' : true,
        // 用户确认后用占位框出片的镜（⑥醒目提示「本片 N 镜为占位框」）
        placeholders: final.exists && Array.isArray(final.placeholders) ? final.placeholders : [],
      }
    },

    /** 混音：入队跑 CLI（tighten + 拼音频 + 响度，几秒到几十秒）。 */
    startMix(slug) {
      this.ensureOutStage(slug)
      const project = resolveProject(slug)
      ensureNoHeavyJob(queueOf(roots), project, 'startMix')
      const job = queueOf(roots).enqueue({
        label: `混音 ${project.slug}`,
        kind: 'stage',
        stage: 'mux',
        projectSlug: project.slug,
        projectDir: project.dir,
        timeoutMs: 30 * 60 * 1000,
        command: {
          file: settings.nodePath || process.execPath,
          args: [cliPath(), 'mix', project.dir, '--root', roots.projectsRoot],
          cwd: project.dir,
        },
      })
      return { queued: true, job: jobView(job) }
    },

    /**
     * 渲染：入队跑 CLI（混音 + 字幕 + 编码 + 抽帧，通常 15–60 s）。
     * @param {string} slug
     * @param {{picture?: 'run'}} [options] picture:'run' 时用已导入的 run 真画面
     */
    /**
     * 模板渲染：工作台用本期 TEMPLATE 自己逐帧渲 3D 画面 + 烧我们的字幕。
     * 与 CLI `vwb render --picture template --src <src> --reuse-mix` 同一套 core。
     */
    startTemplateRender(slug, options = {}) {
      this.ensureOutStage(slug)
      const project = resolveProject(slug)
      ensureNoHeavyJob(queueOf(roots), project, 'startTemplateRender')
      if (options?.skipPreflight !== true) assertPreflight(project, options?.shotKey ? 'shot' : 'render')
      const src = String(options?.src ?? '').trim()
      if (!src) throw new Error('模板渲染需要 TEMPLATE src 路径（src）。')
      const args = [cliPath(), 'render', project.dir, '--root', roots.projectsRoot, '--picture', 'template', '--src', src]
      if (options?.reuseMix !== false) args.push('--reuse-mix')
      if (options?.force) args.push('--force')
      if (options?.allowPlaceholders !== false) args.push('--allow-placeholders')
      if (options?.contactSheet === true) args.push('--contact-sheet')
      const shotKey = String(options?.shotKey ?? '').trim()
      if (shotKey) args.push('--shot', shotKey)
      if (options?.thenQc === true && !shotKey) args.push('--then-qc')
      const queue = queueOf(roots)
      // 连点去重（Hark 2026-12-08 #3）：同项目已有排队/运行中的模板渲染任务 → 直接返回它
      const label = shotKey ? `单镜重渲 @${shotKey} ${project.slug}` : options?.thenQc === true ? `合成成片 ${project.slug}（画面过期 → 重渲 → 质检）` : `模板渲染成片 ${project.slug}`
      const existing = queue.list().find((item) => item.label === label && ['queued', 'running'].includes(item.status))
      if (existing) return { queued: true, deduped: true, job: jobView(existing) }
      const job = queue.enqueue({
        label,
        kind: 'stage',
        stage: 'render',
        projectSlug: project.slug,
        projectDir: project.dir,
        timeoutMs: 2 * 60 * 60 * 1000,
        command: {
          file: settings.nodePath || process.execPath,
          args,
          cwd: project.dir,
        },
      })
      return { queued: true, job: jobView(job) }
    },

    startRender(slug, options = {}) {
      this.ensureOutStage(slug)
      const project = resolveProject(slug)
      ensureNoHeavyJob(queueOf(roots), project, 'startRender')
      const usePicture = options?.picture === 'run'
      if (usePicture && !core.readImportedRun(project).exists) {
        throw new Error('还没有导入 run 真画面：先去素材页导入，或跑 vwb import-run。')
      }
      const args = [cliPath(), 'render', project.dir, '--root', roots.projectsRoot]
      if (usePicture) args.push('--picture', 'run')
      const job = queueOf(roots).enqueue({
        label: usePicture ? `渲染成片（真画面）${project.slug}` : `渲染成片 ${project.slug}`,
        kind: 'stage',
        stage: 'render',
        projectSlug: project.slug,
        projectDir: project.dir,
        timeoutMs: 60 * 60 * 1000,
        command: {
          file: settings.nodePath || process.execPath,
          args,
          cwd: project.dir,
        },
      })
      return { queued: true, job: jobView(job) }
    },

    /** 质检：几秒内完成，直接在请求里跑（要拿完整报告）。 */
    async runQcNow(slug) {
      this.ensureOutStage(slug)
      const project = resolveProject(slug)
      const report = await core.runQc(project, {})
      return { report }
    },

    /**
     * 版本历史：每个阶段的版本列表（当前指针 + 元信息）。
     * @param {string} slug
     */
    getVersions(slug) {
      const project = resolveProject(slug)
      const stages = core.STAGES.map((stage) => {
        const record = project.stage(stage.id)
        const versions = core.versionReport(project, stage.id)
        return {
          id: stage.id,
          order: stage.order,
          title: stage.title,
          gate: stage.gate,
          state: record.state,
          stateLabel: core.STATE_LABEL[record.state],
          current: record.version,
          versions,
        }
      }).filter((stage) => stage.versions.length > 0)
      const history = project.recentHistory(40).map((entry) => ({
        at: entry.at,
        atLabel: core.formatShanghaiShort(entry.at),
        action: entry.action,
        stage: entry.stage,
        version: entry.version,
        note: entry.note,
        by: entry.by,
      }))
      return { stages, history }
    },

    /** 把某阶段指针切到指定版本（不删不覆盖）。 */
    setCurrentVersion(slug, stageId, versionId) {
      const project = resolveProject(slug)
      core.setCurrent(project, stageId, versionId)
      const fresh = core.Project.load(project.dir)
      return { stage: stageId, current: fresh.stage(stageId).version }
    },

    /**
     * 清理旧版本（W6）：默认只预览；`confirm: true` 才真删。
     * 规则：永远保留 current + 最近 keep 个。
     */
    pruneVersions(slug, options = {}) {
      const project = resolveProject(slug)
      const keep = options.keep ? Number(options.keep) : 3
      const dryRun = options.confirm !== true
      const plan = options.project
        ? core.pruneProject(project, { keep, dryRun })
        : core.pruneVersions(project, String(options.stage ?? ''), { keep, dryRun })
      const fresh = core.Project.load(project.dir)
      return { plan, versions: this.getVersions(fresh.slug) }
    },

    /** 已导入的 run 素材（W6）。 */
    getImportedRun(slug) {
      const project = resolveProject(slug)
      return { run: core.readImportedRun(project) }
    },

    /** 从渲染机 run 目录导入真画面（只读源，复制进项目）。 */
    async importRunFrom(slug, options = {}) {
      const project = resolveProject(slug)
      if (!options.from) throw new Error('缺少 run 目录路径（from）。')
      const imported = await core.importRun(project, {
        from: String(options.from),
        lang: options.lang ? String(options.lang) : 'zh',
      })
      const fresh = core.Project.load(project.dir)
      return { imported, run: core.readImportedRun(fresh) }
    },

    getSettings() {
      return { settings }
    },

    /** 各环节 AI：可选模型目录 + 每个环节当前选的（空 = 跟随 DSH 默认）。 */
    async stageModels() {
      const catalog = await core.listModelCatalog()
      return { catalog, stageModels: settings.stageModels ?? {}, diag: diagRing.slice(-10) }
    },

    /** 设某个环节的 AI；clear=true 或没给 model 就恢复跟随默认。 */
    setStageModel(body = {}) {
      const stage = String(body.stage ?? '').trim()
      if (!/^[a-z][a-z0-9-]{0,31}$/.test(stage)) {
        const error = new Error('环节名不对')
        // @ts-expect-error 业务码
        error.code = 'bad-request'
        throw error
      }
      const next = { ...(settings.stageModels ?? {}) }
      if (body.clear || !body.provider || !body.model) delete next[stage]
      else next[stage] = { provider: String(body.provider), model: String(body.model), effort: body.effort ? String(body.effort) : null }
      const saved = setSettings({ stageModels: next })
      // 诊断（Hark 2026-12-09：DS 报换模型后 chip 仍是旧模型）：记下收到什么、存成什么
      diag({ kind: 'set', body, saved: saved.stageModels?.[stage] ?? null })
      return { stageModels: saved.stageModels ?? {} }
    },

    updateSettings(patch) {
      const saved = setSettings(patch)
      return { settings: saved }
    },

    /**
     * 环境自检：与 `vwb doctor` 同一套判定，但只读、不建目录。
     */
    doctor() {
      refresh()
      /** @type {{name: string, ok: boolean, detail: string, fix: string}[]} */
      const checks = []
      const add = (name, ok, detail, fix) => checks.push({ name, ok, detail, fix })

      add('node', true, process.version, '')
      const python = core.probeVersion(settings.pythonPath, ['--version'])
      add('python', Boolean(python), python ?? `未找到 ${settings.pythonPath}`, '设置页里配置 python 路径')
      const edge = core.probeVersion(settings.pythonPath, ['-m', 'edge_tts', '--version'])
      add('edge-tts', Boolean(edge), edge ?? 'python -m edge_tts 不可用', 'pip install edge-tts')
      const ffmpeg = core.probeVersion(settings.ffmpegPath, ['-version'])
      add('ffmpeg', Boolean(ffmpeg), firstLine(ffmpeg) ?? `未找到 ${settings.ffmpegPath}`, '把 ffmpeg 加进 PATH 或填绝对路径')
      const ffprobe = core.probeVersion(settings.ffmpegPath.replace(/ffmpeg(\.exe)?$/i, 'ffprobe$1'), ['-version'])
      add('ffprobe', Boolean(ffprobe), firstLine(ffprobe) ?? '未找到 ffprobe', '与 ffmpeg 同目录')
      const template = core.defaultTemplateDir()
      add('TEMPLATE', existsSync(join(template, 'src')), template, '从仓库根同步 TEMPLATE/')
      add(
        '项目根',
        existsSync(settings.projectsRoot) || true,
        settings.projectsRoot,
        '',
      )
      add(
        '缓存重定向',
        core.IS_WINDOWS ? /^[Ee]:[\\/]/.test(settings.cacheRoot) : true,
        `TEMP → ${settings.cacheRoot}`,
        core.IS_WINDOWS ? 'Windows 上缓存必须在 E 盘（C 盘不写）' : '',
      )
      return { checks }
    },
  }
}

/** 当前文案 → 界面契约的 CopyDoc。 */
function copyDoc(project) {
  const doc = core.readCopy(project)
  const updatedAt = project.stage('copy').updatedAt
  return {
    version: doc.version,
    lines: doc.lines,
    metrics: doc.metrics,
    problems: doc.problems,
    updatedAtLabel: updatedAt ? core.formatShanghaiShort(updatedAt) : '',
  }
}

/** 当前分镜 → 界面契约的 StoryboardDoc。 */
function storyboardDoc(project) {
  const doc = core.readStoryboard(project)
  const updatedAt = project.stage('storyboard').updatedAt
  return {
    version: doc.version,
    rows: doc.rows,
    missingAssets: doc.missingAssets,
    totalSeconds: doc.totalSeconds,
    updatedAtLabel: updatedAt ? core.formatShanghaiShort(updatedAt) : '',
  }
}

/** 派给负责 AI 的开场提示词：任务书是 HANDOFF.md，这里只交代位置与边界。 */
function finalAgentPrompt(project, made) {
  const r = made.record
  return [
    `你负责短视频《${r.project.episode} ${r.project.title}》的终稿制作。`,
    `完整任务书：${made.handoffFile}（同目录有 brief.md、manifest.json、混音、字幕、样片、参考素材）。先完整读任务书，再开工。`,
    `成片按任务书规格做，文件名 ${r.expectedFile}，做完放进 ${r.inbox}（先写临时名，写完再改成 .mp4）。工作台会自动导入并质检。`,
    '边界：只在这一期项目目录和你自己的临时目录里写文件；不改台词、配音、时间线和工作台代码；不点任何关卡；重任务一次一个。',
    '做完在本会话回一句：文件名、时长、用了哪些素材、哪些镜头是你自己做的画面、自查结果。',
  ].join('\n')
}

/** 读当前 brief 的字段（模型提示词要填）。读不到就返回空对象，不编造。 */
function readBriefFields(project) {
  try {
    const dir = core.currentVersionDir(project, 'brief')
    if (!dir) return {}
    const file = join(dir, 'brief.md')
    if (!existsSync(file)) return {}
    return core.parseBrief(core.readFileSyncText(file))
  } catch {
    return {}
  }
}

/** 下一个版本号（给模型提示词里的 v{{N}} 用）。 */
function nextVersionNumber(project, stageId) {
  const ids = core.listVersionIds(project, stageId)
  const max = ids.reduce((acc, id) => Math.max(acc, Number(id.slice(1))), 0)
  return max + 1
}

/** 当前配音 → 界面契约。 */
function voiceDoc(project) {
  const voice = core.readVoice(project)
  const plan = core.planVoice(project)
  const updatedAt = project.stage('voice').updatedAt
  return {
    version: voice.version,
    voice: voice.voice,
    rate: voice.rate,
    pitch: voice.pitch,
    complete: voice.complete,
    totalSeconds: voice.totalSeconds,
    updatedAtLabel: updatedAt ? core.formatShanghaiShort(updatedAt) : '',
    lines: voice.lines.map((line) => ({
      index: line.index,
      key: line.key,
      text: line.text,
      silent: line.silent,
      durationSeconds: line.durationSeconds,
      fileExists: line.fileExists,
      status: line.status,
      needRender: (plan.todo.find((item) => item.key === line.key) ?? null) !== null,
      url: line.file
        ? `/video-workbench/media?project=${encodeURIComponent(project.slug)}&rel=${encodeURIComponent(`stages/voice/${voice.version}/${line.file.replace(/\\/g, '/')}`)}`
        : null,
    })),
    pending: plan.todo.length,
  }
}

// ── P3 预览帧：扫描 / 逐镜出图 / 从成片抽帧 ─────────────────────────────────

/** 扫样帧的目录（顺序 = frame-rel.js 的优先级；`assets` 同时兜底 `<asset>.png|jpg`）。 */
const FRAME_SCAN_DIRS = Object.freeze(['render/template/frames', 'out/frames', 'assets/frames', 'assets'])

/** 目录里的图片 → 项目内相对路径（`/` 分隔；只认 png/jpg/jpeg 文件）。 */
function listDirImages(project, relDir) {
  const abs = join(project.dir, ...relDir.split('/'))
  if (!existsSync(abs)) return []
  try {
    return readdirSync(abs, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(png|jpe?g)$/i.test(entry.name))
      .map((entry) => `${relDir}/${entry.name}`)
  } catch {
    return []
  }
}

/** 本项目所有候选样帧（相对路径，`/` 分隔）。 */
function listProjectFrameFiles(project) {
  return FRAME_SCAN_DIRS.flatMap((dir) => listDirImages(project, dir))
}

/** 单镜的 frameRel（存在才返回，否则 null）。 */
function frameRelOf(project, item) {
  return pickFrameRel({ id: item?.id, asset: item?.asset, files: listProjectFrameFiles(project) })
}

/** 镜没给时长时，按口播句估（开哥 12-10：卡片别写「接口没给」）。 */
function withShotSeconds(items) {
  return items.map((item) => {
    if (Number(item?.seconds) > 0 || !String(item?.say ?? '').trim()) return item
    let seconds = 0
    try { seconds = Number(core.estimateSeconds(String(item.say).replace(/[|^]/g, ''))) } catch { seconds = 0 }
    return seconds > 0 ? { ...item, seconds: Math.round(seconds * 10) / 10, secondsEstimated: true } : item
  })
}

/** 给 refs.items 批量附 frameRel（分镜 / 预览页用）。 */
function attachFrameRels(project, items) {
  const files = listProjectFrameFiles(project)
  return (Array.isArray(items) ? items : []).map((item) => ({
    ...item,
    frameRel: pickFrameRel({ id: item?.id, asset: item?.asset, files }) ?? null,
  }))
}

/** 时间线文档（tl-zh.json 的候选位置，只读不写）。 */
function readTimelineDoc(project) {
  const candidates = [
    join(project.dir, 'render', 'template', 'assets', 'tl-zh.json'),
    join(project.dir, 'assets', 'tl-zh.json'),
    join(project.dir, 'out', 'tl-zh.json'),
  ]
  for (const file of candidates) {
    if (!existsSync(file)) continue
    const doc = core.readJson(file, null)
    if (doc && typeof doc === 'object') return doc
  }
  return null
}

/** 这一镜的时间中点（秒）：优先时间线 scenes，其次按分镜 rows 的时长累加。 */
function shotMidSeconds(project, key, item) {
  const tl = readTimelineDoc(project)
  const scene = tl?.scenes?.[key]
  if (Array.isArray(scene) && scene.length >= 2) {
    const start = Number(scene[0])
    const end = Number(scene[1])
    if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
      return { seconds: (start + end) / 2, estimated: false }
    }
  }
  let offset = 0
  for (const entry of core.buildStageRefs(project, 'preview').items ?? []) {
    const duration = Number(entry.seconds) || 0
    if (entry.id === key) return { seconds: offset + duration / 2, estimated: true }
    offset += duration
  }
  return { seconds: Math.max(0, Number(item?.seconds) || 0) / 2, estimated: true }
}

/** 逐镜引擎的输入（shots.json + tl-zh.json + TEMPLATE/engine）；缺一个就不走这条路。 */
/** 最新关键帧拼图（⑤画面页顶部缩略图）：rel + 帧数 + 占位框镜。 */
function contactSheetView(project) {
  try {
    const sheet = core.readContactSheet(project)
    if (!sheet) return null
    return { version: sheet.version, rel: sheet.sheet, frames: sheet.frames, createdAt: sheet.createdAt, placeholders: sheet.placeholders ?? [], renderer: sheet.renderer ?? 'template' }
  } catch {
    return null
  }
}

function shotEngineInputs(project) {
  const shots = [
    join(project.dir, 'shots.json'),
    join(project.dir, 'render', 'template', 'shots.json'),
  ].find((file) => existsSync(file))
  const tlFile = [
    join(project.dir, 'render', 'template', 'assets', 'tl-zh.json'),
    join(project.dir, 'assets', 'tl-zh.json'),
  ].find((file) => existsSync(file))
  const templateRoot = join(project.dir, 'render', 'template')
  const engine = fileURLToPath(new URL('../../../TEMPLATE/engine/render-shots.mjs', import.meta.url))
  if (!shots || !tlFile || !existsSync(engine) || !existsSync(templateRoot)) return null
  return { shots, tlFile, templateRoot, engine }
}

function sanitizeKey(key) {
  return String(key ?? 'shot').replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '') || 'shot'
}

function formatSeconds(value) {
  const number = Number(value)
  return (Number.isFinite(number) ? Math.max(0, number) : 0).toFixed(2)
}

/**
 * 逐镜渲一帧（现有 render-shots.mjs：`<shots.json> <outDir> <times> [key]`，times 模式只出一帧），
 * 产物从 `t<sec>.png` 改名成 `<id>-<sec>s.png`，和 frame-rel.js 的扫描口径一致。
 * 失败（没有 node playwright / 引擎报错）返回 null，交给成片抽帧兜底。
 */
function renderShotFrame(project, key, seconds, inputs, nodePath, options = {}) {
  const time = Number(formatSeconds(seconds))
  const framesDir = options.outDir ?? join(project.dir, 'render', 'template', 'frames')
  const tmpDir = join(framesDir, '.tmp-preview')
  try {
    mkdirSync(tmpDir, { recursive: true })
    const renderEnv = core.RENDER_ENV ?? {}
    const result = spawnSync(nodePath || process.execPath, [inputs.engine, inputs.shots, tmpDir, String(time)], {
      cwd: inputs.templateRoot,
      encoding: 'utf8',
      timeout: 180000,
      env: {
        ...process.env,
        ENGINE_ROOT: inputs.templateRoot,
        DATA_DIR: join(inputs.templateRoot, 'src'),
        TL: inputs.tlFile,
        PNG: '1',
        PW_DIR: process.env.VWB_PW_DIR ?? process.env.PW_DIR ?? renderEnv.PW_DIR,
        CHROME: process.env.VWB_CHROME ?? process.env.CHROME ?? renderEnv.CHROME,
        PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH ?? 'E:\\DevCaches\\playwright',
      },
    })
    if (result.error || result.status !== 0) {
      return { frameRel: null, error: String(result.error?.message ?? '') + tailText(result.stderr || result.stdout, 400) }
    }
    const source = join(tmpDir, `t${time.toFixed(2)}.png`)
    if (!existsSync(source)) return { frameRel: null, error: '引擎没写出 ' + `t${time.toFixed(2)}.png：` + tailText(result.stdout, 300) }
    const name = options.name ?? `${sanitizeKey(key)}-${time.toFixed(2)}s.png`
    renameSync(source, join(framesDir, name))
    const rel = framesDir.slice(project.dir.length).replace(/^[\\/]+/, '').split(/[\\/]/).join('/')
    return { frameRel: `${rel}/${name}`, error: '' }
  } catch (cause) {
    return { frameRel: null, error: String(cause?.message ?? cause) }
  }
}

function tailText(text, max) {
  const value = String(text ?? '').trim()
  return value.length > max ? '…' + value.slice(-max) : value
}

/** 草稿帧（④预览、配音前）：assets/frames/<id>-draft.png。 */
function isDraftFrameRel(rel) {
  return /^assets\/frames\/[^/]+-draft\.png$/.test(String(rel ?? ''))
}

/** 分镜行 + 口播（素材清单、草稿镜头共用）。 */
/**
 * 素材任务书的上下文（开哥 12-10 21:47：新会话没有分镜会话的记忆，这里转述）：
 * 本期论点/钩子、整期分镜（标出本单的镜）、开哥对本单这几镜的批注与退回意见。
 */
function poseHubContext(project, rows, copyLines, shots) {
  let brief = null
  try {
    const version = project.stage('brief')?.version
    brief = version ? JSON.parse(readFileSync(join(project.dir, 'stages', 'brief', version, 'brief.json'), 'utf8')) : null
  } catch {
    brief = null
  }
  const text = (v) => (typeof v === 'string' ? v.trim() : '')
  let preview = { shots: {} }
  try {
    preview = core.readPreviewState(project) ?? preview
  } catch {
    /* 没有就算了 */
  }
  const mine = new Set(shots.map((s) => s.key))
  const board = rows
    .map((row, i) => {
      const key = String(row?.scene ?? row?.key ?? '').trim()
      if (!key) return null
      return { index: i + 1, key, mine: mine.has(key), picture: String(row?.picture ?? '').trim(), voice: String(copyLines.get(key) ?? row?.copy ?? '').replace(/[|^]/g, '').trim(), asset: String(row?.asset ?? '').trim() }
    })
    .filter(Boolean)
  const notes = []
  for (const row of rows) {
    const key = String(row?.scene ?? row?.key ?? '').trim()
    if (!mine.has(key)) continue
    if (text(row?.notes)) notes.push({ key, kind: '批注', text: text(row.notes) })
    const shot = preview.shots?.[key]
    if (shot && shot.ok === false && text(shot.note)) notes.push({ key, kind: '退回意见', text: text(shot.note) })
  }
  return { thesis: text(brief?.thesis) || text(brief?.claim), hook: text(brief?.hook), audience: text(brief?.audience), board, notes }
}

function storyboardInputs(project) {
  const rows = core.readStoryboard(project)?.rows ?? []
  const copyLines = new Map((core.readCopy(project)?.lines ?? []).map((line) => [String(line.key), String(line.text ?? '')]))
  return { rows, copyLines }
}

/**
 * 出一镜草稿样帧（assets/frames/<id>-draft.png）。成功返回 previewFrame 的同款结果；失败返回 {frameRel: null, error}。
 * @param {any} project
 * @param {string} key
 * @param {string|null} [existing] 旧帧 rel（是草稿帧且换了名就删掉）
 */
function renderDraftFrame(project, key, existing = null, nodePath = process.execPath, options = {}) {
  const draft = draftShotInputs(project, options.template ?? null, { directTrial: options.directTrial === true })
  if (!draft) return { frameRel: null, error: '' }
  const scene = draft.scenes.find((entry) => entry.key === key)
  if (!scene) return { frameRel: null, error: '' }
  const at = scene.start + (scene.end - scene.start) / 2
  const outDir = options.outDir ?? join(project.dir, 'assets', 'frames')
  mkdirSync(outDir, { recursive: true })
  const rendered = renderShotFrame(project, key, at, draft, nodePath || process.execPath, { outDir, name: options.name ?? `${sanitizeKey(key)}-draft.png` })
  if (!rendered.frameRel) return { frameRel: null, error: rendered.error || '草稿帧没渲出来' }
  if (options.trial) return { key, frameRel: rendered.frameRel, generated: true, mode: 'trial', estimated: true }
  try {
    core.clearTemplateStale(project, key)
  } catch {
    /* ignore */
  }
  if (existing && existing !== rendered.frameRel && isDraftFrameRel(existing)) {
    try {
      fsUnlinkSync(join(project.dir, ...existing.split('/')))
    } catch {
      /* ignore */
    }
  }
  return {
    key,
    frameRel: rendered.frameRel,
    generated: true,
    mode: 'draft',
    estimated: true,
    message: `草稿样帧（按分镜秒数估的时间轴，${at.toFixed(2)} s）；配音后出片会换成正式帧。`,
  }
}

/** 草稿引擎输入：分镜行 + 口播，按每镜秒数估时间轴（见 draft-shots.js）。 */
function draftShotInputs(project, template = null, options = {}) {
  try {
    const { rows, copyLines } = storyboardInputs(project)
    const templateDir = fileURLToPath(new URL('../../../TEMPLATE', import.meta.url))
    let director = null
    if (options.directTrial) {
      const durations = Object.fromEntries((rows ?? []).map((row) => [String(row.scene ?? row.key ?? ''), Number(row.seconds) > 0 ? Number(row.seconds) : core.estimateSeconds(copyLines.get(row.scene) ?? row.copy ?? '')]))
      director = core.ruleDirector({ rows, template, durations, copyLines })
    }
    return prepareDraftShotRoot({ project, rows, copyLines, templateDir, buildTimelineAsset: core.buildTimelineAsset, readJson: core.readJson, template, director })
  } catch (cause) {
    return null
  }
}

/** 已渲好的整片候选：final.meta 优先，其余按**文件大小**降序（最新小文件常是黑场废片）。 */
function filmCandidates(project) {
  const result = []
  const meta = core.readJson(join(project.dir, 'out', 'final.meta.json'), null)
  const metaMode = String(meta?.mode ?? '') + ' ' + String(meta?.picture?.source ?? '')
  const metaIsPlaceholder = /placeholder/i.test(metaMode)
  let metaFile = null
  if (meta?.file) {
    const file = join(project.dir, ...String(meta.file).replace(/\\\\/g, '/').split('/'))
    try {
      if (existsSync(file) && statSync(file).isFile()) metaFile = file
    } catch {
      /* 忽略坏路径 */
    }
  }
  // final.meta 正常时优先；若它是「占位字幕片」（深色底+字幕，抽帧多为黑场），降级到最后，
  // 让真正的 3D 成片（通常文件更大）优先。现场证据：EP.05 10-14 mode=placeholder-subtitles。
  if (metaFile && !metaIsPlaceholder) result.push(metaFile)
  const outDir = join(project.dir, 'out')
  if (existsSync(outDir)) {
    try {
      const videos = readdirSync(outDir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && /\.mp4$/i.test(entry.name))
        .map((entry) => {
          const file = join(outDir, entry.name)
          return { file, size: statSync(file).size }
        })
        .sort((left, right) => right.size - left.size)
      for (const item of videos) if (!result.includes(item.file)) result.push(item.file)
    } catch {
      /* 忽略 */
    }
  }
  if (metaFile && metaIsPlaceholder && !result.includes(metaFile)) result.push(metaFile)
  return result
}

/** 读一帧的 blackframe pblack 并给三态判定（供已有帧复用与新帧兜底共用）。 */
function inspectFrame(file, ffmpegPath) {
  try {
    const result = spawnSync(
      ffmpegPath || 'ffmpeg',
      ['-hide_banner', '-i', file, '-vf', 'format=gray,blackframe=amount=0:threshold=32', '-frames:v', '1', '-f', 'null', process.platform === 'win32' ? 'NUL' : '/dev/null'],
      { encoding: 'utf8', timeout: 30000 },
    )
    const text = String(result.stdout ?? '') + String(result.stderr ?? '')
    return { pblack: parseFramePblack(text), ...frameVerdict(parseFramePblack(text)) }
  } catch (error) {
    return { pblack: null, ...frameVerdict(null), warning: 'ffmpeg 执行失败：' + (error instanceof Error ? error.message : String(error)) }
  }
}

/** 一帧是不是黑场/空底（兼容旧调用）。 */
function frameIsBlank(file, ffmpegPath) {
  try {
    const result = spawnSync(
      ffmpegPath || 'ffmpeg',
      ['-hide_banner', '-i', file, '-vf', 'format=gray,blackframe=amount=0:threshold=32', '-frames:v', '1', '-f', 'null', process.platform === 'win32' ? 'NUL' : '/dev/null'],
      { encoding: 'utf8', timeout: 30000 },
    )
    const text = String(result.stdout ?? '') + String(result.stderr ?? '')
    return isBlankFramePblack(parseFramePblack(text))
  } catch {
    return false
  }
}

/** 从已渲成片抽这一镜中点的一帧（ffmpeg 只读成片，不重渲）。 */
function extractFilmFrame(project, key, seconds, filmFile, ffmpegPath) {
  const framesDir = join(project.dir, 'render', 'template', 'frames')
  mkdirSync(framesDir, { recursive: true })
  const time = Number(formatSeconds(seconds))
  const name = `${sanitizeKey(key)}-${time.toFixed(2)}s.jpg`
  const target = join(framesDir, name)
  const result = spawnSync(
    ffmpegPath || 'ffmpeg',
    ['-y', '-ss', String(time), '-i', filmFile, '-frames:v', '1', '-q:v', '2', target],
    { encoding: 'utf8', timeout: 120000 },
  )
  if (result.error || result.status !== 0 || !existsSync(target)) {
    const detail = String(result.stderr ?? result.error?.message ?? '').trim().split(/\r?\n/).slice(-2).join(' ')
    throw new Error(`从成片抽帧失败（${formatSeconds(seconds)} s）：${detail || 'ffmpeg 未产出图片'}`)
  }
  return `render/template/frames/${name}`
}

/** 队列任务 → 界面契约。 */
function jobView(job) {
  return {
    id: job.id,
    seq: job.seq ?? null,
    label: job.label,
    stage: job.stage ?? null,
    kind: job.kind ?? 'command',
    status: job.status,
    attempts: job.attempts,
    progress: job.progress ?? null,
    startedAt: job.startedAt ?? null,
    finishedAt: job.finishedAt ?? null,
    startedAtLabel: job.startedAt ? core.formatShanghaiShort(job.startedAt) : '',
    finishedAtLabel: job.finishedAt ? core.formatShanghaiShort(job.finishedAt) : '',
    exitSummary: job.exitSummary
      ? {
          code: job.exitSummary.code,
          durationMs: job.exitSummary.durationMs,
          // 失败原因要能看到：stdout/stderr 尾部都给前端（P0-1）
          stdoutTail: job.exitSummary.stdoutTail ?? '',
          stderrTail: job.exitSummary.stderrTail ?? '',
        }
      : null,
    // 队列自己在 error 里写的原因（超时/被中止/心跳中断/取消）
    error: job.error ?? null,
    canResume: [core.JOB_STATUS.FAILED, core.JOB_STATUS.INTERRUPTED, core.JOB_STATUS.CANCELLED].includes(job.status),
  }
}

/**
 * 把工作台配音（当前版本）同步到 src/voice/zh，并在缺 src/lines/zh.json 时按当前文案写一份。
 * 用 src/voice/zh/.vwb-voice-version 记来源版本：版本没变不重复拷；src/voice/zh 已有别处（工位 S06）
 * 产出的音频且没有这个记号时不覆盖。
 * @returns {{synced: number, version: string|null}}
 */
function syncVoiceToSrc(project, srcDir) {
  const voice = core.readVoice(project)
  if (!voice.version || !voice.dir) return { synced: 0, version: null }
  const from = join(voice.dir, 'voice', 'zh')
  if (!existsSync(from)) return { synced: 0, version: voice.version }
  const target = join(srcDir, 'voice', 'zh')
  const marker = join(target, '.vwb-voice-version')
  let existing = []
  try {
    existing = readdirSync(target).filter((name) => VOICE_AUDIO_RE.test(name) || name.endsWith('.words.json'))
  } catch {
    existing = []
  }
  const markerText = existsSync(marker) ? readFileSync(marker, 'utf8').trim() : null
  if (existing.length > 0 && markerText === null) return { synced: 0, version: voice.version }
  if (markerText === String(voice.version) && existing.length > 0) return { synced: 0, version: voice.version }
  mkdirSync(target, { recursive: true })
  if (existing.length > 0) {
    // 软删：旧版音频挪进 src/voice/.trash/<时间>/，不直接删
    const trash = join(srcDir, 'voice', '.trash', new Date().toISOString().replace(/[:.]/g, '-'))
    mkdirSync(trash, { recursive: true })
    for (const name of existing) renameSync(join(target, name), join(trash, name))
  }
  // timeline.py 的口径：lines/zh.json 第 i 行（0 起）配 voice/zh/<i:02d>-<key>.*；空骨架行不进
  const copyByKey = new Map((core.readCopy(project)?.lines ?? []).map((line) => [String(line.key), line]))
  const lines = []
  let synced = 0
  for (const line of voice.lines) {
    if (line.status === 'empty') continue
    const index = lines.length
    const original = copyByKey.get(String(line.key)) ?? {}
    if (line.silent) {
      lines.push({ key: line.key, text: '', silent: line.silent })
      continue
    }
    if (!line.file || !line.fileExists) continue
    const sourceFile = join(voice.dir, line.file)
    const ext = sourceFile.slice(sourceFile.lastIndexOf('.'))
    const base = `${String(index).padStart(2, '0')}-${line.key}`
    copyFileSync(sourceFile, join(target, base + ext))
    const words = sourceFile.replace(/\.[^.]+$/, '.words.json')
    if (existsSync(words)) copyFileSync(words, join(target, base + '.words.json'))
    lines.push({ key: line.key, text: String(original.text ?? line.text ?? '') })
    synced += 1
  }
  const linesFile = join(srcDir, 'lines', 'zh.json')
  mkdirSync(join(srcDir, 'lines'), { recursive: true })
  if (existsSync(linesFile)) {
    const trash = join(srcDir, 'lines', '.trash')
    mkdirSync(trash, { recursive: true })
    renameSync(linesFile, join(trash, `zh-${new Date().toISOString().replace(/[:.]/g, '-')}.json`))
  }
  writeFileSync(linesFile, JSON.stringify(lines, null, 2), 'utf8')
  writeFileSync(marker, String(voice.version), 'utf8')
  return { synced, version: voice.version }
}

/**
 * 合成计划 + 画面现状（⑤ 页、一键出片共用）。
 * 项目自带画面源（src 模板 / 导入 run）→ 原计划；没有但已有模板渲染成片 → 只跑 QC（steps=['qc']）。
 */
/**
 * 耗时任务前的自检（开哥 2026-12-09 23:29：「合成之前，那些导致合成失败的地方能不能预先都检查出来？比如时间线对不上」）。
 * 只读、秒回。block = 跑了必然失败，直接不让跑；rerender/fallback = 能跑但会很久，前端先确认；warn = 提醒。
 * @param {'mix'|'render'|'shot'|'all'} action
 */
function preflightOf(project, action = 'mix') {
  /** @type {{id: string, label: string, state: 'ok'|'warn'|'block'|'rerender'|'fallback', detail: string, fix?: string}[]} */
  const items = []
  const vplan = core.planVoice(project)
  const voice = core.readVoice(project)
  const spoken = vplan.lines.filter((line) => !line.silent && line.status !== 'empty')
  const stale = spoken.filter((line) => line.needRender)
  if (spoken.length === 0) items.push({ id: 'voice', label: '配音', state: 'block', detail: '还没有台词可配', fix: 'voice' })
  else if (stale.length > 0) items.push({ id: 'voice', label: '配音', state: 'block', detail: `${stale.length} 句没配或文字改过还没重配：${stale.slice(0, 4).map((line) => '@' + line.key).join('、')}${stale.length > 4 ? '…' : ''}`, fix: 'voice' })
  else items.push({ id: 'voice', label: '配音', state: 'ok', detail: `${spoken.length} 句都是最新（${voice.version ?? '—'}）` })

  const timeline = core.readTimeline(project)
  const voiceNow = String(voice.version ?? '')
  if (!timeline.version) {
    items.push({ id: 'timeline', label: '时间线', state: 'block', detail: '还没有时间线', fix: 'timeline' })
  } else if (timeline.voiceVersion && voiceNow && String(timeline.voiceVersion) !== voiceNow) {
    items.push({ id: 'timeline', label: '时间线', state: 'block', detail: `时间线按配音 ${timeline.voiceVersion} 排的，配音已经换成 ${voiceNow}：先按配音重建时间线`, fix: 'timeline' })
  } else if (!timeline.voiceVersion && (Date.parse(project.stage('voice').updatedAt || '') || 0) > (Date.parse(project.stage('timeline').updatedAt || '') || 0)) {
    items.push({ id: 'timeline', label: '时间线', state: 'block', detail: '配音比时间线新：先按配音重建时间线', fix: 'timeline' })
  } else {
    items.push({ id: 'timeline', label: '时间线', state: 'ok', detail: `${Number(timeline.totalSeconds || 0).toFixed(2)}s，对得上当前配音` })
  }

  // 文案段落 vs 模板段落：不在这里查——逐镜引擎（template-v2 起的默认出片路径）不受段落键限制，按默认模板查会误拦 EP.947 这类项目

  const { picture, final } = producePlanOf(project)
  const timelineReady = !items.some((item) => item.id === 'timeline' && item.state === 'block')
  if (action === 'mix' || action === 'all') {
    if (!final?.exists) items.push({ id: 'picture', label: '画面', state: 'rerender', detail: '还没渲过画面，合成会先整片渲染（几分钟以上）', fix: 'render' })
    else if (picture && picture.done === false) items.push({ id: 'picture', label: '画面', state: 'rerender', detail: `${picture.reason || '画面过期'}，合成会先整片重渲（几分钟以上）`, fix: 'render' })
    else items.push({ id: 'picture', label: '画面', state: 'ok', detail: '画面对应当前时间线和配音，合成只跑质检' })
  }
  if (action === 'shot' && timelineReady) {
    const metaSeconds = Number(final?.durationSeconds)
    const tlSeconds = Number(timeline.totalSeconds)
    const same = final?.exists && Number.isFinite(metaSeconds) && Number.isFinite(tlSeconds) && Math.abs(metaSeconds - tlSeconds) <= 0.35
    items.push(same
      ? { id: 'picture', label: '单镜重渲', state: 'ok', detail: '只重渲这一镜，其余帧复用' }
      : { id: 'picture', label: '单镜重渲', state: 'fallback', detail: final?.exists ? `画面 ${metaSeconds.toFixed(2)}s 与时间线 ${tlSeconds.toFixed(2)}s 不一致，帧对不上，会退回整片重渲（几分钟以上）` : '还没有整片画面，会直接整片渲染（几分钟以上）', fix: 'render' })
  }
  const blocks = items.filter((item) => item.state === 'block')
  return {
    ok: blocks.length === 0,
    action,
    items,
    blockers: blocks.map((item) => `${item.label}：${item.detail}`),
    slow: items.filter((item) => item.state === 'rerender' || item.state === 'fallback').map((item) => item.detail),
  }
}

function assertPreflight(project, action) {
  const report = preflightOf(project, action)
  if (!report.ok) {
    const error = new Error(`开跑前自检没过，没有排任务：${report.blockers.join('；')}`)
    // @ts-ignore
    error.preflight = report
    throw error
  }
  return report
}

function producePlanOf(project, { force = false } = {}) {
  const full = core.planProduce(project, { force })
  const source = core.pickPictureSource(project)
  const final = core.readFinal(project)
  const timeline = core.readTimeline(project)
  const renderStep = full.find((step) => step.key === 'render') ?? null
  if (source.kind !== 'none') {
    return {
      full,
      plan: full,
      steps: null,
      source,
      final,
      picture: { done: renderStep?.action === 'skip', reason: renderStep?.reason ?? '' },
    }
  }
  const meta = final?.exists ? final : null
  // 模板渲染（template）与逐镜引擎（shots-engine，template-v2 后的默认出片路径）都自带混音+字幕，算「画面已渲」
  const templated = Boolean(meta) && /template|shots-engine/i.test(String(meta?.picture?.source ?? meta?.mode ?? ''))
  const metaTimeline = String(meta?.mix?.timelineVersion ?? '')
  // 只比版本号不够：开哥 22:22 EP.947 画面 59.73s、时间线 55.07s 仍被当成「对应当前时间线」。时长差超 QC 容差（0.35s）一律算过期
  const metaSeconds = Number(meta?.durationSeconds)
  const tlSeconds = Number(timeline?.totalSeconds)
  const lengthOk = !(Number.isFinite(metaSeconds) && metaSeconds > 0 && Number.isFinite(tlSeconds) && tlSeconds > 0) || Math.abs(metaSeconds - tlSeconds) <= 0.35
  // 配音换过（单句重配）也算过期：样片里的声音是旧配音（开哥 22:31）。旧成片没记 voiceVersion 的一律当过期
  const voiceNow = String(project.stage?.('voice')?.version ?? '')
  const voiceOk = !voiceNow || String(meta?.mix?.voiceVersion ?? '') === voiceNow
  const fresh = templated && metaTimeline !== '' && metaTimeline === String(timeline?.version ?? '') && lengthOk && voiceOk
  if (!templated) {
    return { full, plan: full, steps: null, source, final, picture: { done: false, reason: '还没有画面成片（会用默认模板渲染）' } }
  }
  const plan = core.limitPlan(full, ['qc']).map((step) =>
    step.key === 'qc' ? step : { ...step, reason: '画面已由模板渲染（含混音），复用' },
  )
  return {
    full,
    plan,
    steps: ['qc'],
    source,
    final,
    picture: fresh
      ? { done: true, reason: '模板渲染的画面对应当前时间线' }
      : { done: false, reason: !voiceOk && lengthOk ? '配音换过了，样片里还是旧配音，要重渲' : lengthOk ? '时间线变了，画面要重渲' : `画面 ${metaSeconds.toFixed(2)}s 与时间线 ${tlSeconds.toFixed(2)}s 对不上，画面要重渲` },
  }
}

/** 按当前 settings 拿队列实例（同一个队列根）。 */
function queueOf(roots) {
  return new core.Queue({ dir: join(roots.projectsRoot, '.queue'), roots })
}

/** core CLI 的绝对路径（配音/渲染这类活由 CLI 子进程跑）。 */
function cliPath() {
  return fileURLToPath(new URL('../../core/bin/vwb.js', import.meta.url))
}

/** 读 QC 报告（out/check/<base>-qc.json）。 */
function readQcReport(project, final) {
  if (!final?.name) return { exists: false }
  const base = String(final.name).replace(/\.[^.]+$/, '')
  const file = join(project.dir, 'out', 'check', `${base}-qc.json`)
  if (!existsSync(file)) return { exists: false }
  const report = core.readJson(file, null)
  if (!report) return { exists: false }
  return {
    exists: true,
    ok: report.ok,
    passed: report.passed,
    total: report.total,
    errors: report.errors ?? [],
    warnings: report.warnings ?? [],
    checks: report.checks ?? [],
    createdAt: report.createdAt,
    url: `/video-workbench/media?project=${encodeURIComponent(project.slug)}&rel=${encodeURIComponent(`out/check/${base}-qc.md`)}`,
  }
}

/** EP 号建议：现有最大 +1。 */
function suggestEpisode(projects) {
  let max = 0
  for (const project of projects) {
    const match = /^EP\.(\d+)$/.exec(project.episode ?? '')
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `EP.${String(max + 1).padStart(2, '0')}`
}

/** 从标题生成 slug；中文标题退化为可读的 ep-号（无期号用 ep-日期），撞目录由调用方加后缀。 */
const DRAFT_TITLE = '待定题'

/** 一键新建的项目：定题后把选题卡 title 回填成项目标题（只回填一次，之后不覆盖）。 */
function syncDraftTitle(project) {
  if (project.data?.titlePending !== true) return
  const version = project.stage('brief')?.version
  if (!version) return
  let brief = null
  try {
    brief = JSON.parse(readFileSync(join(project.dir, 'stages', 'brief', version, 'brief.json'), 'utf8'))
  } catch {
    return
  }
  const next = typeof brief?.title === 'string' ? brief.title.trim() : ''
  if (next === '') return
  project.data.title = next
  delete project.data.titlePending
  project.save()
}

function makeSlug(title, episode) {
  const fromTitle = core.slugify(title)
  if (fromTitle !== 'ep') return fromTitle
  const number = /^EP\.(\d+)$/.exec(episode)?.[1]
  if (number) return `ep-${String(Number(number)).padStart(2, '0')}`
  return 'ep'
}

function firstLine(text) {
  if (!text) return null
  const line = String(text).split(/\r?\n/)[0].trim()
  return line.length > 70 ? `${line.slice(0, 70)}…` : line
}
