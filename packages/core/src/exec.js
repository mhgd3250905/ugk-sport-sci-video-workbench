/**
 * 统一子进程执行器。
 *
 * 承担四件事，这也是 PLAN 要求 exec 存在的理由：
 *  1. 注入 E 盘缓存环境（不在系统里改任何变量）；
 *  2. 把 stdout / stderr 实时落到日志文件（长任务崩溃后可查）；
 *  3. 超时与取消（SIGTERM → 宽限 → SIGKILL）；
 *  4. 返回结构化结果，而不是让人猜退出码。
 */
import { spawn, spawnSync } from 'node:child_process'
import { closeSync, openSync, writeSync } from 'node:fs'
import { dirname } from 'node:path'
import { ensureDir } from './atomic.js'
import { childEnv } from './env.js'

/**
 * @typedef {object} RunProcessOptions
 * @property {string} file                可执行文件（python / ffmpeg / node …）
 * @property {string[]} [args]
 * @property {string} [cwd]
 * @property {Record<string,string>} [env]  覆盖用的额外环境变量
 * @property {ReturnType<import('./env.js').resolveRoots> | null} [roots]  不传则不注入 E 盘变量
 * @property {number} [timeoutMs]          0 / 省略 = 不限时
 * @property {AbortSignal} [signal]        取消信号
 * @property {string} [logFile]            日志文件路径；省略则只在内存里留输出
 * @property {(chunk: string, stream: 'stdout'|'stderr') => void} [onOutput]
 * @property {number} [killGraceMs]        SIGTERM 之后多久强杀（默认 3000）
 */

/**
 * @typedef {object} RunProcessResult
 * @property {number|null} code
 * @property {string|null} signal
 * @property {string} stdout
 * @property {string} stderr
 * @property {number} durationMs
 * @property {boolean} timedOut
 * @property {boolean} aborted
 * @property {string} [logFile]
 */

/**
 * 跑一个子进程并等它结束。
 * @param {RunProcessOptions} options
 * @returns {Promise<RunProcessResult>}
 */
export async function runProcess(options) {
  const {
    file,
    args = [],
    cwd = process.cwd(),
    env: extraEnv = {},
    roots = null,
    timeoutMs = 0,
    signal,
    logFile,
    onOutput,
    killGraceMs = 3000,
  } = options

  if (signal?.aborted) {
    return {
      code: null,
      signal: 'SIGTERM',
      stdout: '',
      stderr: 'aborted before start',
      durationMs: 0,
      timedOut: false,
      aborted: true,
      logFile,
    }
  }

  const startedAt = Date.now()
  const env = roots
    ? { ...childEnv(process.env, roots), ...extraEnv }
    : { ...process.env, ...extraEnv }

  let logFd
  if (logFile) {
    ensureDir(dirname(logFile))
    logFd = openSync(logFile, 'a')
  }
  const writeLog = (stream, text) => {
    if (logFd === undefined) return
    const stamp = new Date().toISOString()
    try {
      for (const line of text.split(/\r?\n/)) {
        if (line) writeSync(logFd, `[${stamp}] [${stream}] ${line}\n`)
      }
    } catch {
      /* 日志写失败不影响主流程 */
    }
  }

  const child = spawn(file, args, {
    cwd,
    env,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  /** @type {string[]} */
  const outChunks = []
  /** @type {string[]} */
  const errChunks = []
  let timedOut = false
  let aborted = false
  /** @type {NodeJS.Timeout | undefined} */
  let killTimer
  /** @type {NodeJS.Timeout | undefined} */
  let hardKillTimer

  const requestStop = (reason) => {
    if (reason === 'timeout') timedOut = true
    if (reason === 'abort') aborted = true
    try {
      child.kill('SIGTERM')
    } catch {
      /* 已退出 */
    }
    hardKillTimer = setTimeout(() => {
      try {
        child.kill('SIGKILL')
      } catch {
        /* 已退出 */
      }
    }, killGraceMs)
    hardKillTimer.unref?.()
  }

  if (timeoutMs > 0) {
    killTimer = setTimeout(() => requestStop('timeout'), timeoutMs)
    killTimer.unref?.()
  }
  const onAbort = () => requestStop('abort')
  signal?.addEventListener('abort', onAbort, { once: true })

  child.stdout?.setEncoding('utf8')
  child.stderr?.setEncoding('utf8')
  child.stdout?.on('data', (chunk) => {
    const text = String(chunk)
    outChunks.push(text)
    writeLog('out', text)
    onOutput?.(text, 'stdout')
  })
  child.stderr?.on('data', (chunk) => {
    const text = String(chunk)
    errChunks.push(text)
    writeLog('err', text)
    onOutput?.(text, 'stderr')
  })

  const outcome = await new Promise((resolvePromise) => {
    child.on('error', (error) => {
      errChunks.push(String(error?.message ?? error))
      resolvePromise({ code: -1, signal: null })
    })
    child.on('close', (code, sig) => resolvePromise({ code, signal: sig }))
  })

  if (killTimer) clearTimeout(killTimer)
  if (hardKillTimer) clearTimeout(hardKillTimer)
  signal?.removeEventListener('abort', onAbort)
  if (logFd !== undefined) {
    try {
      closeSync(logFd)
    } catch {
      /* ignore */
    }
  }

  return {
    code: outcome.code,
    signal: outcome.signal,
    stdout: outChunks.join(''),
    stderr: errChunks.join(''),
    durationMs: Date.now() - startedAt,
    timedOut,
    aborted: aborted || Boolean(signal?.aborted),
    logFile,
  }
}

/**
 * 同步判断一个可执行文件是否在 PATH 里（Windows 用 where，其他用 which）。
 * 纯查询、无副作用，用于 `vwb doctor` 自检。
 * @param {string} command
 * @returns {string[]} 命中路径（空数组 = 不存在）
 */
export function whichSync(command) {
  const probe = process.platform === 'win32' ? 'where' : 'which'
  const result = spawnSync(probe, [command], { encoding: 'utf8', windowsHide: true })
  if (result.status !== 0 || !result.stdout) return []
  return result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/**
 * 跑一条命令并只取 stdout（用于版本自检），失败返回 null。
 * @param {string} file
 * @param {string[]} args
 */
export function probeVersion(file, args) {
  const result = spawnSync(file, args, { encoding: 'utf8', timeout: 20000, windowsHide: true })
  if (result.error || result.status !== 0) return null
  return `${result.stdout ?? ''}${result.stderr ?? ''}`.split(/\r?\n/)[0].trim() || null
}
