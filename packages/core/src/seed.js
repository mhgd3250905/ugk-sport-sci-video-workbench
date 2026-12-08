/**
 * 从 TEMPLATE 起一期项目。
 *
 * 目的：让 `vwb new --from-template` 一条命令就能得到一个能立刻跑自检、能看懂
 * 阶段链路的项目，而不是空目录。对应 HANDBOOK 阶段 5「工程搭建」的第一步。
 *
 * W1 审核第 5 条：EP.05 播种要**带上 brief**（选题三件套），否则新项目的第一个
 * 阶段永远是空的。
 */
import { cpSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { writeJson } from './atomic.js'
import { deriveBriefFromTemplate, writeBrief } from './brief.js'
import { loadJsonLines } from './stages/copy-check.js'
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
 *  - brief（由 episode.json + 文案首句自动起草）→ stage brief v001
 *  - TEMPLATE/src/lines/*.json        → stage copy       v001/lines/*.json
 *  - TEMPLATE/src/storyboard.md       → stage storyboard v001/storyboard.md
 *  工程骨架（index.html/episode.json/scripts）留到阶段 5 的 scaffold 再复制，
 *  避免一个新项目一上来就背着 56 KB 的 index.html。
 *
 * @param {import('./project.js').Project} project
 * @param {{templateDir?: string, brief?: boolean}} [options] brief=false 时跳过模板 brief（向导已自带）
 */
export async function seedFromTemplate(project, options = {}) {
  const templateDir = resolve(options.templateDir ?? defaultTemplateDir())
  const seedBrief = options.brief !== false
  const srcDir = join(templateDir, 'src')
  if (!existsSync(srcDir)) {
    throw new Error(`模板目录不存在：${srcDir}`)
  }

  // 按模板新建（Hark 2026-12-08）：生成「段落键 + 中文段名、正文为空」的空骨架文案
  if (options.skeleton) {
    const { readTemplateScenes } = await import('./template-scenes.js')
    const meta = readTemplateScenes(join(templateDir, 'src'))
    const lines = meta.scenes.map((scene) => ({
      key: scene.key,
      text: '',
      silent: scene.key === 'tag' ? 2.6 : null,
      sceneName: scene.name,
    }))
    const result = await createVersion(project, 'copy', (dir) => {
      writeJson(join(dir, 'lines', 'zh.json'), lines)
    }, { note: '按模板新建：段落骨架（正文待填）' })
    project.setStage('copy', { state: 'todo', version: null, lastError: null })
    project.recordHistory({ action: 'seed', stage: 'copy', version: result.id, note: `按模板新建骨架 ${lines.length} 段` })
    project.save()
    return { seeded: [{ stage: 'copy', version: result.id, files: 1, note: 'skeleton' }], skeleton: { version: result.id, scenes: meta.scenes } }
  }

  // 空项目（界面/向导新建，Hark 2026-12-08 #2）：不播模板文案与选题，等用户自己写；
  // CLI `vwb new --from-template` 仍是内容播种（options.content !== false）
  if (options.content === false) return { seeded: [] }

  /** @type {{stage: string, version: string, files: number, note?: string}[]} */
  const seeded = []

  const linesDir = join(srcDir, 'lines')
  /** @type {{key: string, text: string, silent: number|null}[]} */
  let lines = []
  if (existsSync(linesDir)) {
    const jsonFiles = readdirSync(linesDir).filter((name) => name.endsWith('.json')).sort()
    if (jsonFiles.length > 0) {
      try {
        lines = loadJsonLines(join(linesDir, jsonFiles[0]))
      } catch {
        lines = []
      }
    }
    const result = await createVersion(
      project,
      'copy',
      (dir) => {
        cpSync(linesDir, join(dir, 'lines'), { recursive: true })
      },
      { note: `seeded from ${linesDir}` },
    )
    const files = listFiles(join(result.dir, 'lines')).length
    // 播种出来的是"内容已存在"：确认点阶段等开哥点头，非确认点直接已定
    project.completeStage('copy', { note: '从模板播种（EP 示例文案）' })
    project.save()
    seeded.push({ stage: 'copy', version: result.id, files })
  }

  // brief 放在 copy 之后播种：它的钩子从文案首句来
  if (seedBrief) {
    const briefFields = deriveBriefFromTemplate({ templateDir, lines })
    if (briefFields.episode || briefFields.title || briefFields.hook) {
      const brief = await writeBrief(project, briefFields, {
        note: '从模板自动起草选题三件套',
        generator: briefFields.generator,
      })
      project.recordHistory({ action: 'seed', stage: 'brief', version: brief.version, note: '自动起草' })
      project.save()
      seeded.push({
        stage: 'brief',
        version: brief.version,
        files: 1,
        note: brief.checks.all ? '字段齐全' : '自动草稿：受众/资料出处待补',
      })
    }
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
    project.completeStage('storyboard', { note: '从模板播种（示例分镜）' })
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
