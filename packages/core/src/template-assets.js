/**
 * 模板素材硬校验（Hark 2026-12-08 第 0 步）：
 *
 * 「键不匹配或缺素材时必须报错停下，不许出字幕-only 成片。」
 *
 * 做法：从工作区 `episode.json` 的 `clips` 里，按段落键收集该段要用到的素材 id
 * （`ex1` / `ex1A` / `ex1B` / `hookSlots` 这类命名都按前缀/等值匹配），逐个到
 * `assets/pose.json`（带 frames）与 `assets/slots.json`（带文件）里核对；
 * 缺任何一个 → 在渲染前抛错，并列出缺什么、怎么补。
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { readJson } from './atomic.js'

/** 递归收集 json 值里的字符串 id（只认短 id：字母数字与 -_，排除目录路径/文件名）。 */
function collectIds(value, out = [], depth = 0) {
  if (depth > 4) return out
  if (typeof value === 'string') {
    const text = value.trim()
    if (text && /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(text) && !/\.(png|jpg|webp|svg|json|mp4|woff2?)$/i.test(text)) {
      out.push(text)
    }
    return out
  }
  if (Array.isArray(value)) {
    for (const item of value) collectIds(item, out, depth + 1)
    return out
  }
  if (value && typeof value === 'object') {
    // 跳过明显是配置而非素材 id 的字段（方向/名字/文案/标签/颜色等）
    const skip = new Set(['dir', 'name', 'label', 'text', 'title', 'step', 'cta', 'color', 'note', 'id', 'type', 'speed', 'place'])
    for (const [key, item] of Object.entries(value)) {
      if (skip.has(key)) continue
      collectIds(item, out, depth + 1)
    }
  }
  return out
}

/** `episode.json` 里与某段落键相关的 clips 条目名。 */
export function clipEntryNamesFor(clips, key) {
  const names = []
  const k = String(key).toLowerCase()
  for (const name of Object.keys(clips ?? {})) {
    const lower = name.toLowerCase()
    if (lower === k || lower.startsWith(k) || lower.startsWith(`${k}-`) || lower.startsWith(`${k}_`)) {
      names.push(name)
    }
  }
  return names
}

/**
 * 检查一批段落键的素材是否齐。
 *
 * @param {string} workspace 已合成工作区（有 episode.json 与 assets/）
 * @param {string[]} usedKeys 真正会画出来的段落键（时间线里出现的）
 * @returns {{ok: boolean, missing: {key: string, asset: string, kind: string}[], checked: number}}
 */
export function checkTemplateAssets(workspace, usedKeys) {
  const episode = readJson(join(workspace, 'episode.json'), {})
  const pose = readJson(join(workspace, 'assets', 'pose.json'), { actions: {} })
  const slots = readJson(join(workspace, 'assets', 'slots.json'), { slots: {} })
  const app = readJson(join(workspace, 'assets', 'app.json'), {})
  const actions = pose?.actions ?? {}
  const slotMap = slots?.slots ?? slots ?? {}
  const poseDir = join(workspace, 'assets', 'pose')
  const hasFrames = (id) => {
    const entry = actions[id]
    if (!entry) return false
    if (Number(entry.frames) > 0) return true
    return existsSync(join(poseDir, id)) && readdirSync(join(poseDir, id)).some((file) => /\.(webp|png|jpg)$/i.test(file))
  }
  const hasSlot = (name) => {
    const entry = slotMap[name]
    if (!entry) return false
    const files = entry.files ?? (Array.isArray(entry) ? entry : null)
    if (Array.isArray(files) && files.length > 0) return true
    return existsSync(join(workspace, 'assets', 'slots', name))
  }

  /** @type {{key: string, asset: string, kind: string}[]} */
  const missing = []
  let checked = 0
  for (const key of usedKeys) {
    const entries = clipEntryNamesFor(episode.clips, key)
    // app 段：要 app 手部动画
    if (key === 'app') {
      const hasAppFrames = Number(app?.frames) > 0 || (Array.isArray(app?.clips) && app.clips.length > 0)
      checked += 1
      if (!hasAppFrames) missing.push({ key, asset: 'app 手部动画（assets/app.json）', kind: 'app' })
      continue
    }
    for (const name of entries) {
      const value = episode.clips[name]
      // hookSlots 这类名字数组：按槽位检查
      if (/(slots?)$/i.test(name) || (Array.isArray(value) && value.every((item) => typeof item === 'string' && item.includes('-')))) {
        for (const slot of collectIds(value)) {
          checked += 1
          if (!hasSlot(slot) && !hasFrames(slot)) missing.push({ key, asset: slot, kind: 'slot' })
        }
        continue
      }
      for (const id of collectIds(value)) {
        checked += 1
        if (!hasFrames(id) && !hasSlot(id)) missing.push({ key, asset: id, kind: 'pose' })
      }
    }
  }
  return { ok: missing.length === 0, missing, checked }
}

/**
 * 固定层资源兜底：app 图标/徽章/字体等模板固定资源，合成工作区没拷到就从模板 src 补。
 * 返回补了哪些文件。
 *
 * @param {string} workspace
 * @param {string} srcDir
 */
export function ensureTemplateFixedAssets(workspace, srcDir) {
  const episode = readJson(join(workspace, 'episode.json'), {})
  const wanted = []
  const app = episode?.app ?? {}
  if (typeof app.icon === 'string' && app.icon.trim()) wanted.push(app.icon.trim())
  for (const badge of app.badges ?? []) {
    if (badge && typeof badge.file === 'string' && badge.file.trim()) wanted.push(badge.file.trim())
  }
  wanted.push('font.woff2', 'anton.woff2')
  const copied = []
  for (const rel of wanted) {
    const target = join(workspace, 'assets', rel)
    if (existsSync(target)) continue
    const candidates = [join(srcDir, 'assets', rel), join(srcDir, rel)]
    const source = candidates.find((file) => existsSync(file))
    if (!source) continue
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(source, target)
    copied.push(rel)
  }
  return copied
}

/** 把缺失清单拼成一眼能改的报错。 */
export function describeMissing(missing) {
  const lines = ['模板渲染缺素材，已停止（不允许出没有 3D 的成片）：']
  for (const item of missing) {
    lines.push(`  - 段落「${item.key}」要用 ${item.asset}（${item.kind}），但 assets/ 里找不到`)
  }
  lines.push('怎么补：在「素材」页导入对应动作/槽位，或把该段落从文案里去掉；补完再重跑模板渲染。')
  return lines.join('\n')
}
