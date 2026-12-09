/**
 * 持久化重任务队列。
 *
 * 为什么不用 ctx.jobs：它在进程内、崩溃不恢复、没有超时（第 0 阶段实测：并发 10/owner、
 * 无自动超时、进程内执行）。工作台的重任务必须**跨进程、跨崩溃**可续，所以自己做：
 *
 *  - 队列落盘：`<queueRoot>/jobs/<id>.json` + 一份 `queue.json` 索引；
 *  - 全局**同时只跑一个**重任务（runner.lock 独占）；
 *  - 每个任务有**心跳**（默认 1s）与**超时**（按任务类型配置）；
 *  - 进程被杀：下一次运行 `recover()` 会把心跳过期的 running 标成 `interrupted`，
 *    UI/CLI 可以 `resume` 继续（渲染阶段用 render_full.py 的分块续跑）；
 *  - 取消：写 `cancelRequested`，runner 在心跳里发现后 SIGTERM → 宽限 → SIGKILL。
 *
 * ctx.jobs 只用来把这里的进度镜像到 DSH 的 jobs 面板（W5 接）。
 */
import { closeSync, openSync, readdirSync, unlinkSync, writeSync } from 'node:fs'
import { join } from 'node:path'
import { ensureDir, nowIso, readJson, shortId, writeJson } from './atomic.js'
import { runProcess } from './exec.js'

export const JOB_STATUS = Object.freeze({
  QUEUED: 'queued',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  INTERRUPTED: 'interrupted',
})

const TERMINAL = new Set([JOB_STATUS.COMPLETED, JOB_STATUS.FAILED, JOB_STATUS.CANCELLED, JOB_STATUS.INTERRUPTED])

/** 默认超时（毫秒）：重活给足，检查类短一点。 */
export const DEFAULT_TIMEOUTS = Object.freeze({
  check: 5 * 60 * 1000,
  stage: 60 * 60 * 1000,
  command: 30 * 60 * 1000,
})

/**
 * @typedef {object} EnqueueInput
 * @property {string} label       人看的一句话
 * @property {'check'|'stage'|'command'} [kind]
 * @property {string} [stage]     关联阶段 id
 * @property {string} [check]     关联检查 id
 * @property {string} [projectSlug]
 * @property {string} [projectDir]
 * @property {{file: string, args?: string[], cwd?: string, env?: Record<string,string>}} command
 * @property {number} [timeoutMs]
 * @property {number} [maxAttempts]
 */

export class Queue {
  /**
   * @param {object} options
   * @param {string} options.dir         队列根目录（建议 <projectsRoot>/.queue）
   * @param {number} [options.heartbeatMs]
   * @param {number} [options.staleMs]   心跳超过这个时长没更新，视为进程已死
   * @param {ReturnType<import('./env.js').resolveRoots>|null} [options.roots]
   * @param {Pick<Console,'log'|'error'>} [options.logger]
   */
  constructor(options) {
    this.dir = options.dir
    this.jobsDir = join(this.dir, 'jobs')
    this.logsDir = join(this.dir, 'logs')
    this.indexFile = join(this.dir, 'queue.json')
    this.lockFile = join(this.dir, 'runner.lock')
    this.heartbeatMs = options.heartbeatMs ?? 1000
    this.staleMs = options.staleMs ?? 8000
    this.roots = options.roots ?? null
    this.logger = options.logger ?? console
    /** @type {Map<string, {percent: number|null, line: string}>} */
    this.live = new Map()
    ensureDir(this.jobsDir)
    ensureDir(this.logsDir)
  }

  // ── 读 ────────────────────────────────────────────────────────────────

  /**
   * 所有任务，按**创建顺序**（单调 seq）升序。
   *
   * 为什么不用 createdAt：同一毫秒内创建的两个任务，ISO 时间戳完全相同，
   * 排序会退化成文件系统返回顺序，队列就不是先进先出了。seq 是入队时分配的
   * 单调递增整数，跨重启也能续（取磁盘上最大值 +1）。
   * @returns {any[]}
   */
  list() {
    const names = readdirSafe(this.jobsDir)
    /** @type {any[]} */
    const jobs = []
    for (const name of names) {
      if (!name.endsWith('.json')) continue
      const job = readJson(join(this.jobsDir, name), null)
      if (job?.id) jobs.push(job)
    }
    return jobs.sort((a, b) => {
      const left = Number.isFinite(a.seq) ? a.seq : Number.MAX_SAFE_INTEGER
      const right = Number.isFinite(b.seq) ? b.seq : Number.MAX_SAFE_INTEGER
      if (left !== right) return left - right
      return String(a.createdAt).localeCompare(String(b.createdAt))
    })
  }

  /** 下一个 seq：以磁盘上最大值为准（旧任务没有 seq 就忽略）。 */
  nextSeq() {
    let max = 0
    for (const job of this.list()) {
      const seq = Number(job.seq)
      if (Number.isFinite(seq) && seq > max) max = seq
    }
    return max + 1
  }

  /** @param {string} id */
  get(id) {
    return readJson(join(this.jobsDir, `${id}.json`), null)
  }

  /** 只列未终结的任务。 */
  pending() {
    return this.list().filter((job) => !TERMINAL.has(job.status))
  }

  /** 统计。 */
  summary() {
    /** @type {Record<string, number>} */
    const counts = {}
    for (const job of this.list()) counts[job.status] = (counts[job.status] ?? 0) + 1
    return { counts, total: Object.values(counts).reduce((a, b) => a + b, 0) }
  }

  // ── 写 ────────────────────────────────────────────────────────────────

  /**
   * 入队。
   * @param {EnqueueInput} input
   */
  enqueue(input) {
    const kind = input.kind ?? 'stage'
    const id = `j-${shortId()}`
    const createdAt = nowIso()
    const job = {
      id,
      seq: this.nextSeq(),
      kind,
      label: input.label,
      stage: input.stage ?? null,
      check: input.check ?? null,
      projectSlug: input.projectSlug ?? null,
      projectDir: input.projectDir ?? null,
      command: {
        file: input.command.file,
        args: input.command.args ?? [],
        cwd: input.command.cwd ?? process.cwd(),
        env: input.command.env ?? {},
      },
      timeoutMs: input.timeoutMs ?? DEFAULT_TIMEOUTS[kind] ?? DEFAULT_TIMEOUTS.command,
      maxAttempts: input.maxAttempts ?? 3,
      attempts: 0,
      status: JOB_STATUS.QUEUED,
      createdAt,
      startedAt: null,
      finishedAt: null,
      heartbeatAt: null,
      exitCode: null,
      error: null,
      cancelRequested: false,
      progress: { percent: null, line: '' },
      logFile: join(this.logsDir, `${id}.log`),
      exitSummary: null,
    }
    writeJson(join(this.jobsDir, `${id}.json`), job)
    this.refreshIndex()
    return job
  }

  /**
   * 合并更新一个任务。
   * @param {string} id
   * @param {Record<string, unknown>} patch
   */
  update(id, patch) {
    const job = this.get(id)
    if (!job) throw new Error(`任务不存在：${id}`)
    const next = { ...job, ...patch }
    writeJson(join(this.jobsDir, `${id}.json`), next)
    return next
  }

  /** 任务终结后收尾：清掉 driver 状态、刷新索引。 */
  private_finish(id, patch) {
    const next = this.update(id, { ...patch, finishedAt: nowIso(), heartbeatAt: nowIso() })
    this.live.delete(id)
    this.refreshIndex()
    return next
  }

  /** 重建 queue.json 索引（列表页读这个，避免每次都扫目录）。 */
  refreshIndex() {
    const jobs = this.list().map((job) => ({
      id: job.id,
      seq: job.seq ?? null,
      status: job.status,
      kind: job.kind,
      label: job.label,
      stage: job.stage,
      check: job.check,
      projectSlug: job.projectSlug,
      createdAt: job.createdAt,
      attempts: job.attempts,
      progress: job.progress ?? null,
      error: job.error ?? null,
    }))
    writeJson(this.indexFile, {
      schema: 1,
      updatedAt: nowIso(),
      total: jobs.length,
      pending: jobs.filter((job) => !TERMINAL.has(job.status)).length,
      jobs,
    })
    return this.indexFile
  }

  // ── 控制 ──────────────────────────────────────────────────────────────

  /**
   * 取消。排队中的直接取消；正在跑的写标记，由 runner 心跳发现。
   * @param {string} id
   */
  cancel(id) {
    const job = this.get(id)
    if (!job) throw new Error(`任务不存在：${id}`)
    if (TERMINAL.has(job.status)) return { changed: false, status: job.status }
    if (job.status === JOB_STATUS.QUEUED) {
      this.update(id, {
        status: JOB_STATUS.CANCELLED,
        cancelRequested: true,
        finishedAt: nowIso(),
        error: 'cancelled before start',
      })
      this.refreshIndex()
      return { changed: true, status: JOB_STATUS.CANCELLED }
    }
    this.update(id, { cancelRequested: true })
    return { changed: true, status: job.status, note: '取消信号已写入，等待 runner 收尾' }
  }

  /**
   * 续跑：interrupted / failed / cancelled → queued。
   * @param {string} id
   */
  resume(id) {
    const job = this.get(id)
    if (!job) throw new Error(`任务不存在：${id}`)
    if (!TERMINAL.has(job.status)) throw new Error(`任务还没结束，不能续跑：${job.status}`)
    if (job.attempts >= job.maxAttempts) {
      throw new Error(`已重试 ${job.attempts} 次（上限 ${job.maxAttempts}），请先排查失败原因`)
    }
    this.update(id, {
      status: JOB_STATUS.QUEUED,
      cancelRequested: false,
      startedAt: null,
      finishedAt: null,
      heartbeatAt: null,
      exitCode: null,
      error: null,
      exitSummary: null,
      progress: { percent: null, line: '' },
    })
    this.refreshIndex()
    return this.get(id)
  }

  /**
   * 恢复：把心跳过期的 running 任务标成 interrupted；默认**顺手自动续跑**。
   *
   * 为什么默认自动续跑：进程被杀/重启后，任务是 `running` 但没人跑了，如果只标 interrupted，
   * 用户得手动点"续跑"，界面上就是"永远在跑"的僵尸任务（W7 真机中断测试踩到的正是这个）。
   * 失败重试上限由 `maxAttempts`（默认 3）兜住，反复崩溃不会无限重跑。
   *
   * @param {{staleMs?: number, autoResume?: boolean}} [options]
   */
  recover(options = {}) {
    const staleMs = options.staleMs ?? this.staleMs
    const autoResume = options.autoResume !== false
    const now = Date.now()
    /** @type {string[]} */
    const recovered = []
    /** @type {string[]} */
    const resumed = []
    for (const job of this.list()) {
      if (job.status !== JOB_STATUS.RUNNING) continue
      const beat = job.heartbeatAt ? Date.parse(job.heartbeatAt) : Date.parse(job.startedAt ?? job.createdAt)
      if (!Number.isFinite(beat) || now - beat <= staleMs) continue
      this.update(job.id, {
        status: JOB_STATUS.INTERRUPTED,
        finishedAt: nowIso(),
        error: `心跳中断 ${Math.round((now - beat) / 1000)}s，任务被中断（可续跑）`,
      })
      recovered.push(job.id)
      if (!autoResume) continue
      if (job.attempts >= (job.maxAttempts ?? 3)) continue
      try {
        this.resume(job.id)
        resumed.push(job.id)
      } catch {
        /* 已达重试上限：保持 interrupted，等人工处理 */
      }
    }
    if (recovered.length) this.refreshIndex()
    return { recovered, resumed }
  }

  // ── 执行 ──────────────────────────────────────────────────────────────

  /**
   * 抢全局锁。同一个队列同时只允许一个 runner。
   * @returns {boolean}
   */
  acquireLock() {
    try {
      const fd = openSync(this.lockFile, 'wx')
      writeSync(fd, JSON.stringify({ pid: process.pid, at: nowIso() }))
      closeSync(fd)
      return true
    } catch (error) {
      if (/** @type {NodeJS.ErrnoException} */ (error).code !== 'EEXIST') throw error
      const info = readJson(this.lockFile, null)
      if (!info || !isProcessAlive(info.pid)) {
        try {
          unlinkSync(this.lockFile)
        } catch {
          /* 别人刚清掉 */
        }
        return this.acquireLock()
      }
      return false
    }
  }

  releaseLock() {
    try {
      unlinkSync(this.lockFile)
    } catch {
      /* 已被清 */
    }
  }

  /**
   * 跑一个任务（若队列空则立即返回 null）。
   * @param {{signal?: AbortSignal}} [options]
   */
  async runOnce(options = {}) {
    if (!this.acquireLock()) return { skipped: true, reason: '另一个 runner 正在跑' }
    try {
      // 每次跑之前先自愈：崩溃留下的 running 任务会被标 interrupted 并（默认）自动续跑，
      // 否则它会永远是"运行中"，队列看着忙但其实没人干活。
      this.recover()
      const picked = this.claimNext()
      if (!picked) return { skipped: true, reason: '队列为空' }
      const result = await this.execute(picked, options.signal)
      return { skipped: false, job: result }
    } finally {
      this.releaseLock()
    }
  }

  /**
   * 连续跑直到队列空或达到上限。
   * @param {{max?: number, signal?: AbortSignal, onJob?: (job: any) => void}} [options]
   */
  async drain(options = {}) {
    const max = options.max ?? Number.POSITIVE_INFINITY
    /** @type {any[]} */
    const done = []
    for (let index = 0; index < max; index += 1) {
      const outcome = await this.runOnce({ signal: options.signal })
      if (outcome.skipped) {
        if (outcome.reason !== '队列为空') done.push({ skipped: outcome.reason })
        break
      }
      done.push(outcome.job)
      options.onJob?.(outcome.job)
      if (options.signal?.aborted) break
    }
    return done
  }

  /** 认领下一个 queued。 */
  claimNext() {
    const next = this.list().find((job) => job.status === JOB_STATUS.QUEUED)
    if (!next) return null
    return this.update(next.id, {
      status: JOB_STATUS.RUNNING,
      startedAt: nowIso(),
      heartbeatAt: nowIso(),
      attempts: next.attempts + 1,
      cancelRequested: false,
      error: null,
    })
  }

  /**
   * 真正执行一个任务。
   * @param {any} job
   * @param {AbortSignal} [outerSignal]
   */
  async execute(job, outerSignal) {
    const controller = new AbortController()
    const abortOuter = () => controller.abort()
    outerSignal?.addEventListener('abort', abortOuter, { once: true })

    let cancelRequested = false
    const heartbeat = setInterval(() => {
      const current = this.get(job.id)
      if (!current) return
      if (current.cancelRequested && !cancelRequested) {
        cancelRequested = true
        controller.abort()
      }
      const live = this.live.get(job.id)
      /** @type {Record<string, unknown>} */
      const patch = { heartbeatAt: nowIso() }
      if (live) patch.progress = { percent: live.percent, line: live.line }
      try {
        this.update(job.id, patch)
      } catch {
        /* 任务文件被外部删了，忽略 */
      }
    }, this.heartbeatMs)
    heartbeat.unref?.()

    let result
    try {
      result = await runProcess({
        file: job.command.file,
        args: job.command.args,
        cwd: job.command.cwd,
        env: job.command.env,
        roots: this.roots,
        timeoutMs: job.timeoutMs,
        signal: controller.signal,
        logFile: job.logFile,
        onOutput: (chunk, stream) => this.trackOutput(job.id, chunk, stream),
      })
    } catch (error) {
      result = {
        code: -1,
        signal: null,
        stdout: '',
        stderr: String(/** @type {Error} */ (error)?.message ?? error),
        durationMs: 0,
        timedOut: false,
        aborted: false,
        logFile: job.logFile,
      }
    } finally {
      clearInterval(heartbeat)
      outerSignal?.removeEventListener('abort', abortOuter)
    }

    const exitSummary = {
      code: result.code,
      signal: result.signal,
      durationMs: result.durationMs,
      timedOut: result.timedOut,
      aborted: result.aborted,
      logFile: result.logFile ?? null,
      stdoutTail: tail(result.stdout, 4000),
      stderrTail: tail(result.stderr, 4000),
    }

    if (cancelRequested) {
      return this.private_finish(job.id, {
        status: JOB_STATUS.CANCELLED,
        exitCode: result.code,
        error: 'cancelled',
        exitSummary,
      })
    }
    if (result.timedOut) {
      return this.private_finish(job.id, {
        status: JOB_STATUS.FAILED,
        exitCode: result.code,
        error: `超时（${Math.round(job.timeoutMs / 1000)}s）`,
        exitSummary,
      })
    }
    if (result.aborted) {
      return this.private_finish(job.id, {
        status: JOB_STATUS.INTERRUPTED,
        exitCode: result.code,
        error: 'runner 被中止',
        exitSummary,
      })
    }
    if (result.code === 0) {
      return this.private_finish(job.id, { status: JOB_STATUS.COMPLETED, exitCode: 0, exitSummary })
    }
    return this.private_finish(job.id, {
      status: JOB_STATUS.FAILED,
      exitCode: result.code,
      error: `退出码 ${result.code}${result.stderr ? `：${tail(result.stderr, 300)}` : result.stdout ? `：${tail(String(result.stdout).trim().split(/\r?\n/).filter((line) => !line.trim().startsWith('{')).slice(-3).join(' '), 300)}` : ''}`,
      exitSummary,
    })
  }

  /**
   * 从输出里粗略抓进度（`45%` / `123/456`），给 UI 的进度条用。
   * 抓不到就只更新最后一行。
   * @param {string} id
   * @param {string} chunk
   * @param {'stdout'|'stderr'} stream
   */
  trackOutput(id, chunk, stream) {
    const state = this.live.get(id) ?? { percent: null, line: '' }
    const lines = chunk.split(/\r?\n/).filter(Boolean)
    for (const line of lines) {
      // P4-B：产线进度用 JSON 行 {"step":"render","status":"running","percent":67}，不解析中文文本
      if (line.trim().startsWith('{')) {
        try {
          const info = JSON.parse(line)
          if (info && typeof info === 'object' && ('step' in info || 'percent' in info)) {
            if (info.percent !== undefined && info.percent !== null) state.percent = Math.min(100, Math.max(0, Number(info.percent)))
            state.line = [info.step, info.status].filter(Boolean).join(' ') || line.slice(0, 200)
            state.json = info
            continue
          }
        } catch {
          /* 非 JSON 行，退回文本解析 */
        }
      }
      state.line = line.slice(0, 200)
    }
    const percentMatch = [...chunk.matchAll(/(\d{1,3})\s*%/g)].pop()
    if (percentMatch && state.percent === null) {
      state.percent = Math.min(100, Math.max(0, Number(percentMatch[1])))
    }
    this.live.set(id, state)
    void stream
  }

  /**
   * 等一个任务结束（CLI 用）。
   * @param {string} id
   * @param {number} [timeoutMs]
   * @param {number} [pollMs]
   */
  async wait(id, timeoutMs = 0, pollMs = 500) {
    const startedAt = Date.now()
    for (;;) {
      const job = this.get(id)
      if (!job) throw new Error(`任务不存在：${id}`)
      if (TERMINAL.has(job.status)) return job
      if (timeoutMs > 0 && Date.now() - startedAt > timeoutMs) return job
      await new Promise((resolveWait) => setTimeout(resolveWait, pollMs))
    }
  }
}

/** @param {number|undefined} pid */
function isProcessAlive(pid) {
  if (!pid) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return /** @type {NodeJS.ErrnoException} */ (error).code === 'EPERM'
  }
}

/** @param {string} dir */
function readdirSafe(dir) {
  try {
    return readdirSync(dir)
  } catch {
    return []
  }
}

function tail(text, length) {
  const value = String(text ?? '')
  return value.length <= length ? value : value.slice(value.length - length)
}
