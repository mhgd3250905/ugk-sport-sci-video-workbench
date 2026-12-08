/**
 * 模板段落（scene）元数据的**自动提取**与校验。
 *
 * Hark 2026-12-08 口径：模板在自身元数据里声明 requiredScenes（以模板实际 inS 用到的为准），
 * **不许手写**。做法：解析 `TEMPLATE/src/index.html` 里 `renderAt()` 的场景调用顺序：
 *   `sceneHook(t); sceneLoad(t); ... sceneEx(t, 'ex1'); ... sceneTag(t);`
 * → [{key:'hook'}, ...{key:'ex1'}, ...{key:'tag'}]，顺序即模板段落顺序。
 *
 * 中文段名优先读模板里的 `scene-names.json`（可选），否则用内置兜底映射。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson } from './atomic.js'

/** 兜底中文段名（模板里没有 scene-names.json 时用）。 */
const FALLBACK_NAMES = Object.freeze({
  hook: '开头钩子',
  load: '为什么重要',
  gap: '问题缺口',
  kit: '场地与器械',
  setup: '准备姿势',
  ex1: '动作一',
  ex2: '动作二',
  ex3: '动作三',
  dose: '节奏与剂量',
  broom: '替代器械',
  app: 'App 演示',
  outro: '收尾',
  tag: '片尾',
})

/**
 * 从 index.html 抽模板段落（有序）。
 *
 * @param {string} html
 * @returns {{key: string, name: string, fn: string}[]}
 */
export function extractTemplateScenes(html) {
  const source = String(html ?? '')
  const renderAt = /function\s+renderAt\s*\([^)]*\)\s*\{([\s\S]*?)\n\}/.exec(source)
  const body = renderAt ? renderAt[1] : source
  /** @type {{key: string, name: string, fn: string}[]} */
  const scenes = []
  const seen = new Set()
  // 匹配 sceneHook(t) / sceneEx(t, 'ex1') / sceneTag(t)
  const pattern = /scene([A-Z][A-Za-z0-9_]*)\(\s*t\s*(?:,\s*'([^']+)'\s*)?\)/g
  for (const match of body.matchAll(pattern)) {
    const fn = `scene${match[1]}`
    const explicit = match[2]
    const key = explicit || match[1].charAt(0).toLowerCase() + match[1].slice(1)
    if (seen.has(key)) continue
    seen.add(key)
    scenes.push({ key, name: FALLBACK_NAMES[key] ?? key, fn })
  }
  return scenes
}

/**
 * 读一个 TEMPLATE `src` 的段落元数据（含自定义段名）。
 *
 * @param {string} srcDir
 */
export function readTemplateScenes(srcDir) {
  const htmlFile = join(srcDir, 'index.html')
  if (!existsSync(htmlFile)) throw new Error(`模板缺少 index.html：${srcDir}`)
  const html = readFileSync(htmlFile, 'utf8')
  const scenes = extractTemplateScenes(html)
  if (scenes.length === 0) throw new Error(`没能从模板里提取出段落（index.html 里找不到 sceneXxx 调用）：${srcDir}`)
  const namesFile = join(srcDir, 'scene-names.json')
  const names = existsSync(namesFile) ? readJson(namesFile, {}) ?? {} : {}
  for (const scene of scenes) {
    const custom = names[scene.key]
    if (typeof custom === 'string' && custom.trim() !== '') scene.name = custom.trim()
  }
  return { src: srcDir, scenes, keys: scenes.map((scene) => scene.key) }
}

/**
 * 校验文案 key 与模板段落是否对得上。
 *
 * 规则（Hark 2026-12-08）：
 *  - 文案里有模板认不出的 key（例如手动新建的 L1/L2/L3）→ 报错（不然模板画不出 3D 还静默成功）；
 *  - 一条都对不上 → 报错；
 *  - 只用了模板的一部分段落 → 允许（片段/部分段），返回 used/missing 供提示。
 *
 * @param {{key: string}[]} copyLines
 * @param {{key: string, name: string}[]} scenes
 */
export function validateCopyScenes(copyLines, scenes) {
  const templateKeys = new Set(scenes.map((scene) => scene.key))
  const nameOf = new Map(scenes.map((scene) => [scene.key, scene.name]))
  const copyKeys = copyLines.map((line) => String(line.key ?? '')).filter(Boolean)
  const unknown = copyKeys.filter((key) => !templateKeys.has(key))
  const used = copyKeys.filter((key) => templateKeys.has(key))
  const missing = scenes.map((scene) => scene.key).filter((key) => !used.includes(key))
  const describe = (key) => `${key}${nameOf.get(key) ? `（${nameOf.get(key)}）` : ''}`
  const ok = unknown.length === 0 && used.length > 0
  let message = ''
  if (!ok) {
    const parts = []
    parts.push('文案段落和模板对不上，模板渲染会出不了 3D 画面。')
    parts.push(`模板需要这些段落键：${scenes.map((scene) => describe(scene.key)).join('、')}`)
    if (copyKeys.length) parts.push(`你现在的文案键：${copyKeys.join('、')}`)
    if (unknown.length) parts.push(`模板不认识的键：${unknown.join('、')}（请到「文案」页把它们改成模板段落键，或按模板新建项目）`)
    if (used.length === 0) parts.push('至少要有 1 个段落键与模板一致才能渲 3D。')
    message = parts.join('\n')
  }
  return { ok, unknown, used, missing, message, templateScenes: scenes }
}
