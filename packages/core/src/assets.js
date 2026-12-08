/**
 * 素材（阶段 4/5 的产物）：扫描项目里的媒体文件，并与分镜表对账。
 *
 * 素材有三个可能的位置（都扫，去重）：
 *  - `stages/asset-spec/<当前版本>/media/`   ← 3D 机器人交付的原始包
 *  - `media/`                                ← 项目根的媒体目录（人工放）
 *  - `assets/`                                ← 工程里的最终素材
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { currentVersionDir } from './versions.js'
import { readStoryboard } from './storyboard.js'
import { formatShanghaiShort } from './time.js'

const VIDEO_EXT = new Set(['.mp4', '.mov', '.webm', '.mkv'])
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])
const AUDIO_EXT = new Set(['.wav', '.mp3', '.m4a', '.aac'])

const MAX_SCAN = 2000

/**
 * 扫项目里的素材。
 * @param {import('./project.js').Project} project
 */
export function scanAssets(project) {
  /** @type {Map<string, any>} */
  const found = new Map()
  for (const dir of candidateDirs(project)) {
    if (!existsSync(dir)) continue
    walk(dir, (file) => {
      if (found.size >= MAX_SCAN) return
      const ext = extname(file).toLowerCase()
      const kind = VIDEO_EXT.has(ext)
        ? 'video'
        : IMAGE_EXT.has(ext)
          ? 'image'
          : AUDIO_EXT.has(ext)
            ? 'audio'
            : null
      if (!kind) return
      const info = statSync(file)
      // id 优先用文件名（不含扩展名），与分镜里的素材 id 对齐
      const base = file.split(/[\\/]/).pop() ?? file
      const id = base.slice(0, base.length - ext.length)
      const key = `${id}|${info.size}`
      if (found.has(key)) return
      found.set(key, {
        id,
        file: base,
        rel: relative(project.dir, file).replace(/\\/g, '/'),
        kind,
        bytes: info.size,
        modifiedAt: info.mtime.toISOString(),
        modifiedAtLabel: formatShanghaiShort(info.mtime),
      })
    })
  }
  const items = [...found.values()].sort((a, b) => a.rel.localeCompare(b.rel))
  const byId = new Map()
  for (const item of items) if (!byId.has(item.id)) byId.set(item.id, item)
  return { items, byId }
}

/**
 * 素材对账：分镜里要求的素材，哪些已经在盘上、哪些还缺。
 * @param {import('./project.js').Project} project
 */
export function assetsReport(project) {
  const { items, byId } = scanAssets(project)
  const storyboard = readStoryboard(project)
  const rows = storyboard.rows ?? []

  /** @type {{key: string, asset: string, found: boolean}[]} */
  const checks = rows
    .filter((row) => String(row.asset ?? '').trim() !== '')
    .map((row) => {
      const wanted = String(row.asset).trim()
      return {
        key: row.scene,
        wanted,
        found: byId.has(wanted) || items.some((item) => item.id.includes(wanted) || wanted.includes(item.id)),
      }
    })

  const missingRaw = checks.filter((check) => !check.found).map((check) => check.wanted)
  const missing = [...new Set(missingRaw.filter((item) => item && item !== '现成素材'))]
  const counts = { video: 0, image: 0, audio: 0 }
  for (const item of items) counts[item.kind] += 1

  return {
    items,
    counts,
    total: items.length,
    checks,
    missing,
    storyboardRows: rows.length,
    manifest: currentVersionDir(project, 'asset-spec'),
    ok: missing.length === 0,
  }
}

function candidateDirs(project) {
  const dirs = [
    join(project.dir, 'media'),
    join(project.dir, 'assets'),
  ]
  const assetSpec = currentVersionDir(project, 'asset-spec')
  if (assetSpec) dirs.unshift(join(assetSpec, 'media'))
  return dirs
}

function walk(dir, visit) {
  /** @type {string[]} */
  const stack = [dir]
  while (stack.length) {
    const current = stack.pop()
    let names = []
    try {
      names = readdirSync(current)
    } catch {
      continue
    }
    for (const name of names) {
      const full = join(current, name)
      let info
      try {
        info = statSync(full)
      } catch {
        continue
      }
      if (info.isDirectory()) stack.push(full)
      else visit(full)
    }
  }
}
