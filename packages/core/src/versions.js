/**
 * 版本留档。
 *
 * 铁律（HANDBOOK 0.4 / PLAN 数据面）：**永远不覆盖、不删除旧版**。
 * 每次产出都是一次新版本目录 `v001 / v002 / …`；`current` 只是指针。
 */
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { ensureDir, nowIso, writeText } from './atomic.js'

/**
 * 计算下一个版本号：扫描磁盘上已有的 vNNN，取最大 +1。
 * 不依赖 project.json，因此即使在别的机器上拷进一个 v005 也能正确续号。
 * @param {import('./project.js').Project} project
 * @param {string} stageId
 * @returns {string} 例如 v001
 */
export function nextVersionId(project, stageId) {
  const existing = listVersionIds(project, stageId)
  const max = existing.reduce((acc, id) => Math.max(acc, Number(id.slice(1))), 0)
  return `v${String(max + 1).padStart(3, '0')}`
}

/**
 * 列出版本 id（升序）。
 * @param {import('./project.js').Project} project
 * @param {string} stageId
 */
export function listVersionIds(project, stageId) {
  const dir = join(project.dir, 'stages', stageId)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => /^v\d{3}$/.test(name) && statSync(join(dir, name)).isDirectory())
    .sort()
}

/**
 * 建一个新版本目录并写入内容。
 *
 * @param {import('./project.js').Project} project
 * @param {string} stageId
 * @param {(versionDir: string, versionId: string) => void | Promise<void>} write
 * @param {{runId?: string|null, note?: string, setCurrent?: boolean}} [options]
 * @returns {Promise<{id: string, dir: string}>}
 */
export async function createVersion(project, stageId, write, options = {}) {
  const { runId = null, note = '', setCurrent = true } = options
  const id = nextVersionId(project, stageId)
  const dir = join(project.dir, 'stages', stageId, id)
  ensureDir(dir)
  await write(dir, id)

  const record = project.stage(stageId)
  /** @type {{id: string, createdAt: string, runId: string|null, note: string}[]} */
  const versions = Array.isArray(record.versions) ? record.versions : []
  versions.push({ id, createdAt: nowIso(), runId, note })
  project.setStage(stageId, {
    versions,
    version: setCurrent ? id : record.version,
  })
  if (setCurrent) {
    project.data.currentVersion = { ...project.data.currentVersion, [stageId]: id }
  }
  project.save()
  return { id, dir }
}

/**
 * 把指针指到某个已有版本（不复制、不移动文件）。
 * @param {import('./project.js').Project} project
 * @param {string} stageId
 * @param {string} versionId
 */
export function setCurrent(project, stageId, versionId) {
  const ids = listVersionIds(project, stageId)
  if (!ids.includes(versionId)) {
    throw new Error(`版本不存在：${stageId}/${versionId}（现有：${ids.join(', ') || '无'}）`)
  }
  project.setStage(stageId, { version: versionId })
  project.data.currentVersion = { ...project.data.currentVersion, [stageId]: versionId }
  project.save()
  return versionId
}

/**
 * 取某阶段当前版本目录，没有就返回 null。
 * @param {import('./project.js').Project} project
 * @param {string} stageId
 */
export function currentVersionDir(project, stageId) {
  const record = project.data.stages?.[stageId]
  if (!record?.version) return null
  const dir = join(project.dir, 'stages', stageId, record.version)
  return existsSync(dir) ? dir : null
}

/**
 * 从外部目录导入成一个新版本（用于「把上一期当模板」与手工塞素材）。
 * @param {import('./project.js').Project} project
 * @param {string} stageId
 * @param {string} sourceDir
 * @param {{include?: (rel: string) => boolean, note?: string}} [options]
 */
export async function importVersion(project, stageId, sourceDir, options = {}) {
  const { cpSync, statSync } = await import('node:fs')
  return createVersion(
    project,
    stageId,
    (dir) => {
      cpSync(sourceDir, dir, {
        recursive: true,
        filter: (src) => {
          // 目录一律放行：否则被过滤的父目录会连带跳过里面本应保留的文件。
          try {
            if (statSync(src).isDirectory()) return true
          } catch {
            return false
          }
          if (!options.include) return true
          const rel = src.slice(sourceDir.length).replace(/^[\\/]+/, '').replace(/\\/g, '/')
          return options.include(rel)
        },
      })
    },
    { note: options.note ?? `imported from ${sourceDir}` },
  )
}

/**
 * 版本的元信息（供 UI 列表用）。
 * @param {import('./project.js').Project} project
 * @param {string} stageId
 */
export function versionReport(project, stageId) {
  const record = project.stage(stageId)
  const metas = Array.isArray(record.versions) ? record.versions : []
  return listVersionIds(project, stageId).map((id) => {
    const meta = metas.find((item) => item.id === id) ?? null
    const dir = join(project.dir, 'stages', stageId, id)
    let bytes = 0
    let files = 0
    for (const entry of walkFiles(dir)) {
      files += 1
      bytes += entry.size
    }
    return { id, current: record.version === id, createdAt: meta?.createdAt ?? null, note: meta?.note ?? '', files, bytes }
  })
}

/**
 * 写一份版本说明（便于开哥/别的模型看懂这次改了什么）。
 * @param {string} versionDir
 * @param {string[]} lines
 */
export function writeVersionNote(versionDir, lines) {
  writeText(join(versionDir, 'VERSION.md'), `${lines.join('\n')}\n`)
}

/** @param {string} dir */
function* walkFiles(dir) {
  if (!existsSync(dir)) return
  /** @type {string[]} */
  const stack = [dir]
  while (stack.length) {
    const current = stack.pop()
    for (const name of readdirSync(current)) {
      const full = join(current, name)
      const info = statSync(full)
      if (info.isDirectory()) stack.push(full)
      else yield { path: full, size: info.size }
    }
  }
}

/**
 * 清理旧版本：**永远保留 current + 最近 keep 个**，其余目录删除。
 *
 * 铁律：绝不删 current 指向的版本；dryRun 时只返回将要删的清单。
 *
 * @param {import('./project.js').Project} project
 * @param {string} stageId
 * @param {{keep?: number, dryRun?: boolean}} [options]
 */
export function pruneVersions(project, stageId, options = {}) {
  const keep = Math.max(1, Math.trunc(Number(options.keep ?? 3)) || 3)
  const dryRun = Boolean(options.dryRun)
  const ids = listVersionIds(project, stageId)
  const record = project.stage(stageId)
  const current = record.version

  const keepSet = new Set(ids.slice(-keep))
  if (current) keepSet.add(current)
  const removable = ids.filter((id) => !keepSet.has(id))

  if (dryRun || removable.length === 0) {
    return { stage: stageId, dryRun, keep, current, kept: ids.filter((id) => keepSet.has(id)), removed: dryRun ? removable : [] }
  }

  for (const id of removable) {
    rmSync(join(project.dir, 'stages', stageId, id), { recursive: true, force: true })
  }

  const versions = (Array.isArray(record.versions) ? record.versions : []).filter(
    (item) => !removable.includes(item.id),
  )
  project.setStage(stageId, { versions })
  project.recordHistory({
    action: 'prune',
    stage: stageId,
    note: `清理 ${removable.length} 个旧版本（保留 current + 最近 ${keep}）`,
  })
  project.save()

  return { stage: stageId, dryRun: false, keep, current, kept: listVersionIds(project, stageId), removed: removable }
}

/**
 * 整个项目一起清理：对每个有版本的阶段跑一遍 prune。
 * @param {import('./project.js').Project} project
 * @param {{keep?: number, dryRun?: boolean, stages?: string[]}} [options]
 */
export function pruneProject(project, options = {}) {
  const stages = options.stages?.length
    ? options.stages
    : Object.keys(project.data.stages).filter((id) => listVersionIds(project, id).length > 0)
  const results = stages.map((stageId) =>
    pruneVersions(project, stageId, { keep: options.keep, dryRun: options.dryRun }),
  )
  return {
    dryRun: Boolean(options.dryRun),
    stages: results,
    removedTotal: results.reduce((sum, item) => sum + item.removed.length, 0),
  }
}

/** 延迟拿 fs（保持本文件顶部导入最小）。 */
// 保留给未来 diff 用的占位（W3 版本对比）：这里不做任何 IO。
