/**
 * 路径与环境注入。
 *
 * 铁律（PLAN 第 0 节）：C 盘一字节都不写。工作台每次 spawn 子进程时，把
 * TEMP / TMP / PIP_CACHE_DIR / PLAYWRIGHT_BROWSERS_PATH / npm_config_cache
 * 全部指向 E 盘，而不是去改系统或用户环境变量。
 */
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

/** 本机默认根目录。全部落在 E 盘。 */
export const DEFAULT_ROOTS = Object.freeze({
  projectsRoot: 'E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/projects',
  cacheRoot: 'E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/.cache',
  playwrightBrowsersPath: 'E:/DevCaches/playwright',
})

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
 * @param {Partial<typeof DEFAULT_ROOTS>} [overrides]
 * @returns {{projectsRoot: string, cacheRoot: string, playwrightBrowsersPath: string, cacheDirs: Record<string,string>}}
 */
export function resolveRoots(overrides = {}) {
  const merged = { ...DEFAULT_ROOTS, ...stripUndefined(overrides) }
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
    systemTemp: join(cacheRoot, 'tmp'),
    YARN_CACHE_FOLDER: join(cacheRoot, 'yarn'),
    XDG_CACHE_HOME: join(cacheRoot, 'xdg'),
    HF_HOME: join(cacheRoot, 'huggingface'),
    TORCH_HOME: join(cacheRoot, 'torch'),
    UV_CACHE_DIR: join(cacheRoot, 'uv'),
  }

  return { projectsRoot, cacheRoot, playwrightBrowsersPath, cacheDirs }
}

/**
 * 确保根目录与所有缓存目录存在。全部在 E 盘，不动 C 盘。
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
 * 构造子进程环境变量：保留父进程环境，但把所有缓存类变量改写进 E 盘。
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
  // 禁止 npm/pip 在 C 盘留东西：把 home 下的缓存也挤到 E 盘
  env.PYTHONPYCACHEPREFIX = join(roots.cacheRoot, 'pycache')
  return env
}

/**
 * 判断某个绝对路径是否落在允许写盘的盘符上（默认只允许 E:）。
 * @param {string} target
 * @param {string[]} [allowedDrives]
 */
export function isAllowedTarget(target, allowedDrives = ['E:']) {
  const normalized = resolve(target).replace(/\\/g, '/')
  const match = /^([A-Za-z]):/.exec(normalized)
  if (!match) return true // POSIX 或相对路径：不拦
  return allowedDrives.some((drive) => drive.toUpperCase().startsWith(match[1].toUpperCase()))
}

function stripUndefined(object) {
  /** @type {Record<string, unknown>} */
  const out = {}
  for (const [key, value] of Object.entries(object ?? {})) {
    if (value !== undefined && value !== null && value !== '') out[key] = value
  }
  return out
}
