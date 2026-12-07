/**
 * 从 TEMPLATE 起一期项目。
 *
 * 目的：让 `vwb new --from-template` 一条命令就能得到一个能立刻跑自检的项目，
 * 而不是空目录。对应 HANDBOOK 阶段 5「工程搭建」的第一步。
 */
import { cpSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createVersion } from './versions.js'

/**
 * 模板目录默认位置：仓库根的 TEMPLATE/（packages/core/src → ../../..）
 * @param {string} [coreDir]
 */
export function defaultTemplateDir(coreDir = new URL('.', import.meta.url).pathname) {
  const here = coreDir.replace(/^\/([A-Za-z]:)/, '$1')
  return resolve(here, '../../..', 'TEMPLATE')
}

/**
 * 把模板里的内容播种成项目的初始版本。
 *
 * 只搬「内容类」文件：
 *  - TEMPLATE/src/lines/*.json        → stage copy       v001/lines/*.json
 *  - TEMPLATE/src/storyboard.md       → stage storyboard v001/storyboard.md
 *  工程骨架（index.html/episode.json/scripts）留到阶段 5 的 scaffold 再复制，
 *  避免一个新项目一上来就背着 56 KB 的 index.html。
 *
 * @param {import('./project.js').Project} project
 * @param {{templateDir?: string}} [options]
 */
export async function seedFromTemplate(project, options = {}) {
  const templateDir = resolve(options.templateDir ?? defaultTemplateDir())
  const srcDir = join(templateDir, 'src')
  if (!existsSync(srcDir)) {
    throw new Error(`模板目录不存在：${srcDir}`)
  }

  /** @type {{stage: string, version: string, files: number}[]} */
  const seeded = []

  const linesDir = join(srcDir, 'lines')
  if (existsSync(linesDir)) {
    const result = await createVersion(
      project,
      'copy',
      (dir) => {
        cpSync(linesDir, join(dir, 'lines'), { recursive: true })
      },
      { note: `seeded from ${linesDir}` },
    )
    const files = listFiles(join(result.dir, 'lines')).length
    project.setStage('copy', { note: '从模板播种（EP 示例文案）' })
    project.save()
    seeded.push({ stage: 'copy', version: result.id, files })
  }

  const storyboard = join(srcDir, 'storyboard.md')
  if (existsSync(storyboard)) {
    const result = await createVersion(
      project,
      'storyboard',
      (dir) => {
        cpSync(storyboard, join(dir, 'storyboard.md'))
      },
      { note: `seeded from ${storyboard}` },
    )
    project.setStage('storyboard', { note: '从模板播种（示例分镜）' })
    project.save()
    seeded.push({ stage: 'storyboard', version: result.id, files: 1 })
  }

  if (seeded.length === 0) {
    throw new Error(`模板里没有可播种的内容：${srcDir}`)
  }
  return { templateDir, seeded }
}

/** @param {string} dir */
function listFiles(dir) {
  if (!existsSync(dir)) return []
  /** @type {string[]} */
  const out = []
  const stack = [dir]
  while (stack.length) {
    const current = stack.pop()
    for (const name of readdirSync(current)) {
      const full = join(current, name)
      if (statSync(full).isDirectory()) stack.push(full)
      else out.push(full)
    }
  }
  return out
}
