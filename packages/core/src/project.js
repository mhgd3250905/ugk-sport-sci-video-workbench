/**
 * 项目模型与阶段状态机。
 *
 * 状态严格照 PLAN：todo / running / needs_review / done / failed。
 * 与 HANDBOOK 的四种中文状态的对应关系：
 *   待定 = todo，进行中 = running，待开哥确认 = needs_review，已定 = done，
 *   failed 是"跑挂了"，重试后回到 todo/running，不单独算一种人工状态。
 *
 * 铁律：project.json 是唯一事实来源；任何状态变更立刻原子落盘。
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { ensureDir, nowIso, readJson, writeJson } from './atomic.js'
import { STAGES, completionState, stageById } from './stages/index.js'

/** @typedef {'todo'|'running'|'needs_review'|'done'|'failed'} StageState */

/**
 * 确认点通过的额外前置条件。
 *
 * 目前只有一条（Hark 2026-12-08 定）：**素材单 approve 前必须有「样帧被看过」的记录**。
 * 记录由 `vwb review-samples <项目> --by 开哥` 写在当前素材单版本目录的 `sample-review.json`。
 *
 * @param {Project} project
 * @param {string} stageId
 * @param {string|null} version
 */
function checkApprovePrecondition(project, stageId, version) {
  if (stageId !== 'asset-spec') return
  if (!version) throw new Error('素材单还没有版本：先跑 `vwb asset-spec <项目>` 生成素材单')
  const file = join(project.dir, 'stages', 'asset-spec', version, 'sample-review.json')
  if (!existsSync(file)) {
    throw new Error(
      '素材单还没看过样帧：先跑 `vwb review-samples <项目> --by 开哥 [--note …]` 记录「样帧已看」，再 approve。',
    )
  }
  const review = readJson(file, null)
  if (!review || review.by === undefined || review.by === null || String(review.by).trim() === '') {
    throw new Error('sample-review.json 里没有查看人，无法证明样帧被看过；请用 `vwb review-samples --by <谁>` 重新记录')
  }
}

export const STAGE_STATES = Object.freeze(['todo', 'running', 'needs_review', 'done', 'failed'])

/** 中文标签，CLI 与 UI 共用一份，避免两边不一致。 */
export const STATE_LABEL = Object.freeze({
  todo: '待定',
  running: '进行中',
  needs_review: '待开哥确认',
  done: '已定',
  failed: '失败',
})

export const PROJECT_SCHEMA = 1

/**
 * 把标题/中文名转成 slug：英文小写短横线，2–3 个词（HANDBOOK 阶段 1）。
 * 中文标题转不出英文，就退化成保留 ASCII，全空则用 ep 号。
 * @param {string} input
 */
export function slugify(input) {
  const ascii = String(input ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return ascii || 'ep'
}

/**
 * 项目对象。
 */
export class Project {
  /**
   * @param {object} data project.json 的内容
   * @param {string} dir 项目根目录
   */
  constructor(data, dir) {
    this.data = data
    this.dir = resolve(dir)
  }

  get slug() {
    return this.data.slug
  }

  get file() {
    return join(this.dir, 'project.json')
  }

  /** 项目内任意路径。 */
  path(...parts) {
    return join(this.dir, ...parts)
  }

  /** 某阶段的记录。 */
  stage(stageId) {
    const record = this.data.stages[stageId]
    if (!record) throw new Error(`项目里没有阶段 ${stageId}`)
    return record
  }

  /** 是否有该阶段。 */
  hasStage(stageId) {
    return Boolean(this.data.stages[stageId])
  }

  /**
   * 改某阶段状态。
   * @param {string} stageId
   * @param {Partial<{state: StageState, note: string, version: string|null, attempt: number, lastRunId: string|null, lastError: string|null}>} patch
   */
  setStage(stageId, patch) {
    const record = this.stage(stageId)
    const next = { ...record, ...patch, updatedAt: nowIso() }
    if (patch.state && !STAGE_STATES.includes(patch.state)) {
      throw new Error(`非法状态 ${patch.state}`)
    }
    // 状态机不变量：非确认点阶段不能进入「待开哥确认」，否则界面上会出现
    // "待确认但没有任何按钮"的死角（Hark 2026-12-08 反馈）。
    if (patch.state === 'needs_review' && !stageById(stageId)?.gate) {
      throw new Error(
        `阶段「${stageById(stageId)?.title ?? stageId}」不是确认点，不能进入「待开哥确认」；` +
          `非确认点阶段做完请直接置为「已定」`,
      )
    }
    this.data.stages[stageId] = next
    this.data.updatedAt = nowIso()
    return next
  }

  /**
   * 阶段产出完成：按确认点规则落到 needs_review 或 done（唯一入口）。
   * @param {string} stageId
   * @param {{note?: string, lastError?: string|null}} [extra]
   */
  completeStage(stageId, extra = {}) {
    // 重跑一个阶段就清掉它的「过期」标记
    if (this.data.stale && Object.prototype.hasOwnProperty.call(this.data.stale, stageId)) {
      delete this.data.stale[stageId]
    }
    const state = completionState(stageId)
    return this.setStage(stageId, { state, lastError: null, ...extra })
  }

  /**
   * 给若干阶段标「过期」（上游改过，需要重跑）。
   *
   * @param {string[]} stageIds
   * @param {{reason?: string, since?: string}} [detail]
   */
  markStale(stageIds, detail = {}) {
    if (!this.data.stale || typeof this.data.stale !== 'object') this.data.stale = {}
    const at = nowIso()
    for (const stageId of stageIds) {
      if (!this.data.stages[stageId]) continue
      this.data.stale[stageId] = { reason: detail.reason ?? '', since: detail.since ?? '', at }
    }
    this.data.updatedAt = at
    return this.data.stale
  }

  /** 某阶段是否过期：{stale:boolean, reason?, since?, at?}。 */
  staleOf(stageId) {
    const info = this.data.stale?.[stageId]
    return info ? { stale: true, ...info } : { stale: false }
  }

  /** 阶段是否满足前置条件（所有依赖阶段 done）。 */
  stageReadiness(stageId) {
    const stage = stageById(stageId)
    if (!stage) return { ready: false, reason: `未知阶段 ${stageId}`, missing: [] }
    const missing = stage.dependsOn.filter((dep) => this.stage(dep)?.state !== 'done')
    if (missing.length === 0) return { ready: true, reason: '', missing }
    return {
      ready: false,
      reason: `前置阶段未定：${missing.map((id) => `${id}(${STATE_LABEL[this.stage(id).state]})`).join('、')}`,
      missing,
    }
  }

  /** 下一个建议推进的阶段（第一个不是 done 的）。 */
  nextStage() {
    return STAGES.find((stage) => this.stage(stage.id)?.state !== 'done') ?? null
  }

  /** 按阶段分组的进度统计。 */
  summary() {
    /** @type {Record<string, number>} */
    const counts = { todo: 0, running: 0, needs_review: 0, done: 0, failed: 0 }
    for (const stage of STAGES) {
      const state = this.data.stages[stage.id]?.state ?? 'todo'
      counts[state] = (counts[state] ?? 0) + 1
    }
    return { counts, total: STAGES.length, done: counts.done }
  }

  /**
   * 记一条历史。history 是开哥确认点的审计线索：
   * 谁在什么时候、把哪个阶段的哪个版本、通过还是退回、为什么。
   *
   * @param {{action: 'approve'|'reject'|'import'|'seed'|'run'|'note', stage: string, version?: string|null, note?: string, by?: string}} entry
   */
  recordHistory(entry) {
    const list = Array.isArray(this.data.history) ? this.data.history : []
    list.push({
      at: nowIso(),
      action: entry.action,
      stage: entry.stage,
      version: entry.version ?? null,
      note: entry.note ?? '',
      by: entry.by ?? 'hark',
    })
    // 只留最近 500 条，避免 project.json 无限膨胀
    this.data.history = list.slice(-500)
    this.data.updatedAt = nowIso()
    return this.data.history[this.data.history.length - 1]
  }

  /**
   * 开哥确认点「通过」：阶段 → 已定。
   * 允许从 needs_review / running / failed 通过；已定再通过是幂等。
   *
   * @param {string} stageId
   * @param {{note?: string, by?: string, version?: string|null}} [options]
   */
  approve(stageId, options = {}) {
    const record = this.stage(stageId)
    // 确认点的前置条件：素材单必须先有「样帧被看过」的记录（Hark 2026-12-08 要求）
    if (record.state !== 'done') {
      checkApprovePrecondition(this, stageId, options.version ?? record.version)
    }
    if (record.state === 'done') {
      const last = this.recordHistory({
        action: 'approve',
        stage: stageId,
        version: options.version ?? record.version,
        note: options.note ?? '重复通过（幂等）',
        by: options.by,
      })
      this.save()
      return { changed: false, state: 'done', history: last }
    }
    if (record.state === 'todo') {
      throw new Error(`阶段「${stageId}」还没开始，不能通过（先产出内容再确认）`)
    }
    const version = options.version ?? record.version
    this.setStage(stageId, { state: 'done', lastError: null })
    const last = this.recordHistory({
      action: 'approve',
      stage: stageId,
      version,
      note: options.note ?? '',
      by: options.by,
    })
    this.save()
    return { changed: true, state: 'done', history: last }
  }

  /**
   * 开哥确认点「退回」：阶段 → 进行中（HANDBOOK 0.3：提修改意见 = 回到进行中，版本号 +1）。
   * 下一次产出自然会拿到新版本号（版本永远不覆盖）。
   *
   * @param {string} stageId
   * @param {{note?: string, by?: string}} [options]
   */
  reject(stageId, options = {}) {
    const record = this.stage(stageId)
    if (record.state === 'todo') {
      throw new Error(`阶段「${stageId}」还没开始，没有可退回的内容`)
    }
    if (!options.note || String(options.note).trim() === '') {
      throw new Error('退回必须写原因（--note），否则下一轮不知道要改什么')
    }
    this.setStage(stageId, { state: 'running', lastError: null, note: String(options.note).trim() })
    const last = this.recordHistory({
      action: 'reject',
      stage: stageId,
      version: record.version,
      note: String(options.note).trim(),
      by: options.by,
    })
    this.save()
    return { changed: true, state: 'running', history: last }
  }

  /** 最近的历史（看板/CLI history 命令用）。 */
  recentHistory(limit = 20) {
    const list = Array.isArray(this.data.history) ? this.data.history : []
    return list.slice(-limit).reverse()
  }

  save() {
    this.data.updatedAt = nowIso()
    writeJson(this.file, this.data)
    return this
  }

  /** 列出某阶段的所有版本目录（v001…），升序。 */
  listVersions(stageId) {
    const dir = this.path('stages', stageId)
    if (!existsSync(dir)) return []
    return readdirSync(dir)
      .filter((name) => /^v\d{3}$/.test(name) && statSync(join(dir, name)).isDirectory())
      .sort()
  }

  /**
   * 新建项目。
   * @param {object} options
   * @param {string} options.projectsRoot
   * @param {string} options.slug
   * @param {string} [options.title]
   * @param {string} [options.episode]
   * @param {string} [options.series]
   * @param {string} [options.seriesEn]
   * @param {string} [options.roots] 记录到 project.json 供 UI 显示
   */
  static create(options) {
    const { projectsRoot, slug, title = '', episode = '', roots = '' } = options
    const dir = join(resolve(projectsRoot), slug)
    if (existsSync(join(dir, 'project.json'))) {
      throw new Error(`项目已存在：${dir}`)
    }
    ensureDir(dir)
    ensureDir(join(dir, 'stages'))
    ensureDir(join(dir, 'logs'))
    ensureDir(join(dir, 'queue'))

    const createdAt = nowIso()
    /** @type {Record<string, object>} */
    const stages = {}
    for (const stage of STAGES) {
      stages[stage.id] = {
        id: stage.id,
        state: 'todo',
        version: null,
        attempt: 0,
        lastRunId: null,
        lastError: null,
        note: '',
        createdAt,
        updatedAt: createdAt,
      }
    }

    const data = {
      schema: PROJECT_SCHEMA,
      slug,
      title: title || slug,
      episode,
      series: options.series ?? 'BREAKING 科普',
      seriesEn: options.seriesEn ?? 'BREAKING SCIENCE',
      createdAt,
      updatedAt: createdAt,
      roots: roots || '',
      spec: {
        width: 1080,
        height: 1920,
        fps: 30,
        maxSec: 90,
        encoder: 'libx264',
        crf: 18,
        audio: { codec: 'aac', bitrate: '192k', sampleRate: 48000, lufs: -14 },
      },
      currentVersion: {},
      history: [],
      stages,
    }

    const project = new Project(data, dir)
    project.save()
    return project
  }

  /**
   * 读取已有项目。
   * @param {string} dir 项目目录（含 project.json），或 projectsRoot 下的 slug
   * @param {string} [projectsRoot]
   */
  static load(dir, projectsRoot) {
    const candidates = [resolve(dir)]
    if (projectsRoot) candidates.push(join(resolve(projectsRoot), dir))
    for (const candidate of candidates) {
      const file = join(candidate, 'project.json')
      if (existsSync(file)) {
        const data = readJson(file)
        if (!data || data.schema !== PROJECT_SCHEMA) {
          throw new Error(`project.json 损坏或版本不支持：${file}`)
        }
        // 补齐未来新增的阶段，避免旧项目打不开
        for (const stage of STAGES) {
          if (!data.stages[stage.id]) {
            data.stages[stage.id] = {
              id: stage.id,
              state: 'todo',
              version: null,
              attempt: 0,
              lastRunId: null,
              lastError: null,
              note: '',
              createdAt: nowIso(),
              updatedAt: nowIso(),
            }
          }
        }
        // 旧项目没有 history：补一个空数组，不伪造历史
        if (!Array.isArray(data.history)) data.history = []
        return new Project(data, candidate)
      }
    }
    throw new Error(`找不到项目：${dir}`)
  }

  /** 列出 projectsRoot 下所有项目（按创建时间倒序）。 */
  static list(projectsRoot) {
    const root = resolve(projectsRoot)
    if (!existsSync(root)) return []
    /** @type {Project[]} */
    const projects = []
    for (const name of readdirSync(root)) {
      const dir = join(root, name)
      try {
        if (!statSync(dir).isDirectory()) continue
        if (!existsSync(join(dir, 'project.json'))) continue
        projects.push(Project.load(dir))
      } catch {
        /* 跳过坏项目，不阻塞列表 */
      }
    }
    return projects.sort((a, b) => String(b.data.createdAt).localeCompare(String(a.data.createdAt)))
  }
}

/** 便于测试与 UI 显示：项目目录名的合法字符。 */
export function isValidSlug(slug) {
  return /^[a-z0-9][a-z0-9-]{0,39}$/.test(slug)
}

/** 从路径反推 slug（给 CLI 少打字用）。 */
export function slugOf(dir) {
  return basename(resolve(dir))
}
