/**
 * 路径与环境注入。
 *
 * 铁律（PLAN 第 0 节）：C 盘一字节都不写。工作台每次 spawn 子进程时，把
 * TEMP / TMP / PIP_CACHE_DIR / PLAYWRIGHT_BROWSERS_PATH / npm_config_cache
 * 全部指向 E 盘，而不是去改系统或用户环境变量。
 *
 * 跨平台（W1 审核第 1 条）：Windows 上默认落 E 盘并拦 C 盘；非 Windows 上用
 * os.homedir() 下的目录，且**不做盘符拦截**（Linux 上没有盘符概念）。
 */
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { join, resolve } from 'node:path'

export const IS_WINDOWS = process.platform === 'win32'

/**
 * 本机默认根目录。
 * - Windows：全部落在 E 盘（本机 C 盘余量紧张）
 * - 其他平台：`~/.vwb/{projects,cache}`
 */
export function defaultRoots(env = process.env) {
  if (IS_WINDOWS) {
    return {
      projectsRoot: 'E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/projects',
      cacheRoot: 'E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/.cache',
      playwrightBrowsersPath: 'E:/DevCaches/playwright',
    }
  }
  const home = env.HOME ?? homedir()
  return {
    projectsRoot: join(home, '.vwb', 'projects'),
    cacheRoot: join(home, '.vwb', 'cache'),
    playwrightBrowsersPath: env.PLAYWRIGHT_BROWSERS_PATH ?? join(home, '.cache', 'ms-playwright'),
  }
}

export const DEFAULT_ROOTS = Object.freeze(defaultRoots())

/** 子进程环境里必须被改写的键（大小写都写，Windows 不区分但 Node 依赖精确键名）。 */
const CACHE_DIR_SLOTS = Object.freeze([
  'TEMP',
  'TMP',
  'TMPDIR',
  'PIP_CACHE_DIR',
  'PLAYWRIGHT_BROWSERS_PATH',
  'npm_config_cache',
  'NPM_CONFIG_CACHE',
  'YARN_CACHE_FOLDER',
  'XDG_CACHE_HOME',
  'HF_HOME',
  'TORCH_HOME',
  'UV_CACHE_DIR',
])

/**
 * 归一化根目录配置。
 * @param {Partial<ReturnType<typeof defaultRoots>>} [overrides]
 */
export function resolveRoots(overrides = {}) {
  const merged = { ...defaultRoots(), ...stripUndefined(overrides) }
  const projectsRoot = resolve(merged.projectsRoot)
  const cacheRoot = resolve(merged.cacheRoot)
  const playwrightBrowsersPath = resolve(merged.playwrightBrowsersPath)

  const cacheDirs = {
    TEMP: join(cacheRoot, 'tmp'),
    TMP: join(cacheRoot, 'tmp'),
    TMPDIR: join(cacheRoot, 'tmp'),
    PIP_CACHE_DIR: join(cacheRoot, 'pip'),
    PLAYWRIGHT_BROWSERS_PATH: playwrightBrowsersPath,
    npm_config_cache: join(cacheRoot, 'npm'),
    NPM_CONFIG_CACHE: join(cacheRoot, 'npm'),
    YARN_CACHE_FOLDER: join(cacheRoot, 'yarn'),
    XDG_CACHE_HOME: join(cacheRoot, 'xdg'),
    HF_HOME: join(cacheRoot, 'huggingface'),
    TORCH_HOME: join(cacheRoot, 'torch'),
    UV_CACHE_DIR: join(cacheRoot, 'uv'),
  }

  return { projectsRoot, cacheRoot, playwrightBrowsersPath, cacheDirs }
}

/**
 * 确保根目录与所有缓存目录存在。
 * @param {{projectsRoot: string, cacheDirs: Record<string,string>}} roots
 */
export function ensureRoots(roots) {
  const dirs = new Set([roots.projectsRoot, roots.cacheRoot])
  for (const name of CACHE_DIR_SLOTS) {
    const dir = roots.cacheDirs[name]
    if (dir) dirs.add(dir)
  }
  for (const dir of dirs) mkdirSync(dir, { recursive: true })
  return [...dirs]
}

/**
 * 构造子进程环境变量：保留父进程环境，但把所有缓存类变量改写进 cacheRoot。
 * 另外注入 VWB_* 变量，方便脚本自检自己是不是在工作台里跑。
 *
 * @param {Record<string,string|undefined>} [baseEnv]
 * @param {ReturnType<typeof resolveRoots>} roots
 * @returns {Record<string,string>}
 */
export function childEnv(baseEnv = process.env, roots) {
  /** @type {Record<string,string>} */
  const env = {}
  for (const [key, value] of Object.entries(baseEnv)) {
    if (value !== undefined) env[key] = value
  }
  for (const key of CACHE_DIR_SLOTS) {
    const dir = roots.cacheDirs[key]
    if (dir) env[key] = dir
  }
  env.VWB_PROJECTS_ROOT = roots.projectsRoot
  env.VWB_CACHE_ROOT = roots.cacheRoot
  env.VWB_PLAYWRIGHT_BROWSERS_PATH = roots.playwrightBrowsersPath
  env.PYTHONPYCACHEPREFIX = join(roots.cacheRoot, 'pycache')
  // 中文 Windows 上 python 默认用 GBK 读文件：TEMPLATE 里的 10 个脚本、约 20 处
  // open() 没写 encoding，不设这两个变量会直接 UnicodeDecodeError（实测见
  // docs/_research/scripts-run.md 第 1 条）。设成 UTF-8 一条全解。
  env.PYTHONUTF8 = '1'
  env.PYTHONIOENCODING = 'utf-8'
  return env
}

/**
 * 判断某个绝对路径是否落在允许写盘的盘符上。
 *
 * 只在 Windows 上做盘符拦截；其他平台一律放行（Linux 没有盘符，
 * 用 `path.win32.isAbsolute` 判断也能避免把 `/home/x` 误判成盘符路径）。
 *
 * @param {string} target
 * @param {string[]} [allowedDrives]
 */
export function isAllowedTarget(target, allowedDrives = ['E:']) {
  const raw = String(target ?? '')
  if (!IS_WINDOWS) return true
  if (!path.win32.isAbsolute(raw)) return true
  const root = path.win32.parse(raw).root // 'C:\\' 或 '\\\\server\\share\\'
  // UNC（\\\\server\\share\\）不是盘符，不参与 C 盘拦截
  if (root.startsWith('\\\\')) return true
  const drive = root.slice(0, 2).toUpperCase()
  return allowedDrives.some((allowed) => String(allowed).toUpperCase().startsWith(drive))
}

function stripUndefined(object) {
  /** @type {Record<string, unknown>} */
  const out = {}
  for (const [key, value] of Object.entries(object ?? {})) {
    if (value !== undefined && value !== null && value !== '') out[key] = value
  }
  return out
}
