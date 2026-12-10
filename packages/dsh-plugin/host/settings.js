/**
 * 工作台设置：落盘在 `<projectsRoot>/.workbench/settings.json`。
 *
 * 为什么不用 DSH_HOME：第 0 阶段实测过——Host 插件进程里**没有** DSH_HOME
 * 环境变量（zz-hello-test 的 profile 字段读出来是 null）。所以插件不能靠环境变量
 * 找路径，宁可把设置放在项目根旁边，跟着项目一起搬走。
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { core } from './core.js'

/** 可写字段白名单：只认这些，避免前端塞进奇怪的东西。 */
const EDITABLE = new Set([
  'projectsRoot',
  'cacheRoot',
  'pythonPath',
  'ffmpegPath',
  'nodePath',
  'chromiumPath',
  'voiceZh',
  'voiceEn',
  'encoder',
  'width',
  'height',
  'fps',
  'stageModels',
  'poseHubDir',
])

/**
 * 读取设置（缺失字段用默认值补齐）。
 * @param {{projectsRoot?: string, cacheRoot?: string}} [config]
 */
export function loadSettings(config = {}) {
  const baseRoots = core.resolveRoots({
    projectsRoot: config.projectsRoot,
    cacheRoot: config.cacheRoot,
  })
  const file = settingsFile(baseRoots.projectsRoot)
  /** @type {Record<string, any>} */
  const stored = existsSync(file) ? (core.readJson(file, {}) ?? {}) : {}
  return normalize({ ...defaults(baseRoots), ...stored }, baseRoots)
}

/**
 * 合并并保存设置，返回保存后的完整设置。
 * @param {Record<string, unknown>} patch
 * @param {{projectsRoot?: string, cacheRoot?: string}} [config]
 */
export function saveSettings(patch, config = {}) {
  const current = loadSettings(config)
  /** @type {Record<string, any>} */
  const next = { ...current }
  for (const [key, value] of Object.entries(patch ?? {})) {
    if (!EDITABLE.has(key)) continue
    if (value === undefined || value === null) continue
    next[key] = value
  }
  const normalized = normalize(next, {
    projectsRoot: next.projectsRoot,
    cacheRoot: next.cacheRoot,
    playwrightBrowsersPath: next.chromiumPath,
  })
  const file = settingsFile(normalized.projectsRoot)
  core.writeJson(file, normalized)
  return normalized
}

/**
 * 由设置算出 core 需要的 roots。
 * @param {Record<string, any>} settings
 */
export function rootsOf(settings) {
  return core.resolveRoots({
    projectsRoot: settings.projectsRoot,
    cacheRoot: settings.cacheRoot,
    playwrightBrowsersPath: settings.chromiumPath,
  })
}

function settingsFile(projectsRoot) {
  return join(projectsRoot, '.workbench', 'settings.json')
}

function defaults(baseRoots) {
  return {
    projectsRoot: baseRoots.projectsRoot,
    cacheRoot: baseRoots.cacheRoot,
    pythonPath: 'python',
    ffmpegPath: 'ffmpeg',
    nodePath: 'node',
    chromiumPath: baseRoots.playwrightBrowsersPath,
    voiceZh: 'zh-CN-YunjianNeural',
    voiceEn: 'en-US-AndrewNeural',
    encoder: 'x264',
    width: 1080,
    height: 1920,
    fps: 30,
    stageModels: {},
    // 派给 PoseHub 做素材时会话开在这个目录（开哥本机 PoseHub 主目录）
    poseHubDir: 'E:/AII-3D/3D-Pose-Hub',
  }
}

/** 类型收敛：数字字段转数字，编码器只允许 x264/nvenc。 */
function normalize(settings, baseRoots) {
  const fallback = defaults(core.resolveRoots({
    projectsRoot: baseRoots?.projectsRoot,
    cacheRoot: baseRoots?.cacheRoot,
    playwrightBrowsersPath: baseRoots?.playwrightBrowsersPath,
  }))
  const str = (key) => {
    const value = settings[key]
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback[key]
  }
  const num = (key, min, max) => {
    const value = Number(settings[key])
    if (!Number.isFinite(value)) return fallback[key]
    return Math.min(max, Math.max(min, Math.round(value)))
  }
  return {
    projectsRoot: str('projectsRoot'),
    cacheRoot: str('cacheRoot'),
    pythonPath: str('pythonPath'),
    ffmpegPath: str('ffmpegPath'),
    nodePath: str('nodePath'),
    chromiumPath: str('chromiumPath'),
    voiceZh: str('voiceZh'),
    voiceEn: str('voiceEn'),
    encoder: settings.encoder === 'nvenc' ? 'nvenc' : 'x264',
    width: num('width', 320, 4096),
    height: num('height', 320, 4096),
    fps: num('fps', 1, 120),
    stageModels: normalizeStageModels(settings.stageModels),
    poseHubDir: str('poseHubDir'),
  }
}

/**
 * 各环节用哪个 AI：{ [stage]: {provider, model, effort|null} }；空/不合法的环节 = 跟随 DSH 默认。
 * @param {unknown} value
 */
export function normalizeStageModels(value) {
  /** @type {Record<string, {provider: string, model: string, effort: string|null}>} */
  const out = {}
  if (!value || typeof value !== 'object') return out
  for (const [stage, sel] of Object.entries(value)) {
    if (!/^[a-z][a-z0-9-]{0,31}$/.test(stage)) continue
    const s = /** @type {any} */ (sel)
    const provider = typeof s?.provider === 'string' ? s.provider.trim() : ''
    const model = typeof s?.model === 'string' ? s.model.trim() : ''
    if (!provider || !model) continue
    const effort = typeof s?.effort === 'string' && s.effort.trim() !== '' ? s.effort.trim() : null
    out[stage] = { provider, model, effort }
  }
  return out
}
