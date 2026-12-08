/**
 * 任务包生成（`stations-run/<项目>/<站>/task.md`），拼法见 stations/README.md §6：
 *  1 通用规则 → 2 风格块（需要时）→ 3 STATION.md 全文 → 4 输入文件 → 5 output.example.json → 6 交件方式
 *
 * 模型只看任务包，不看 HANDBOOK 全文、不看别的工位卡、不看 USER-GUIDE。
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { readJson } from '../atomic.js'
import { stationsDir } from './loader.js'

/** 通用规则（README §4 原文）。 */
export const GENERAL_RULES = `## 0. 通用规则（每个工位都适用）

1. **只写自己的输出文件**（路径见第 4 节），不改上游文件、不改别的工位文件。上游有错 → 交件时写进 handoff.notes。
2. **键名（key）在 S02 定，全程不变**：英文小写短横线、表意（hook、why-serratus、ex-1）。后面所有工位用同一组 key。没有「模板键」这回事。
3. 版本：每次交件自动存 vNNN，不覆盖；退回重做是新版本。
4. 不对外发布、不花钱、不上传。
5. 拿不准就在 handoff.questions 里问（最多 3 条），**照最可能的选项先做完**，不要停下空等。
6. 内容规范：禁词与风格见下面的「风格块」；口播、画面文字都算。
`

/** 抽 PROMPTS.md 的「0. 风格块」一节（到下一个 `## ` 为止）。 */
export function readStyleBlock(home = resolve(stationsDir(), '..')) {
  const file = join(home, 'PROMPTS.md')
  if (!existsSync(file)) return null
  const text = readFileSync(file, 'utf8')
  const start = text.search(/^##\s*0\.\s*风格块/m)
  if (start < 0) return null
  const rest = text.slice(start)
  const next = rest.slice(1).search(/^##\s/m)
  return (next < 0 ? rest : rest.slice(0, next + 1)).trim()
}

function readTextIfExists(file) {
  try {
    if (!existsSync(file)) return null
    const stat = statSync(file)
    if (stat.isDirectory()) return `[目录] ${file}（${stat.size} 字节）`
    return readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

/** 输入文件：全文；太长（> 12KB）或 json 很大时给路径 + 摘要。 */
function inputSection(project, station) {
  const lines = ['## 3. 输入文件', '']
  if (station.inputs.length === 0) {
    lines.push('（无文件输入；输入见工位卡。）', '')
    return lines.join('\n')
  }
  for (const input of station.inputs) {
    const rel = String(input ?? '').trim()
    if (!rel) continue
    const file = join(project.dir, rel)
    const text = readTextIfExists(file)
    lines.push(`### ${rel}`)
    lines.push('')
    if (text === null) {
      lines.push(`（缺：\`${rel}\`，如属上游产物请向前追溯；交件时写进 handoff.notes。）`)
      lines.push('')
      continue
    }
    if (text.length > 12000 || rel.endsWith('.json')) {
      const parsed = rel.endsWith('.json') ? readJson(file, null) : null
      if (parsed === null) {
        lines.push(`（文件较大，${text.length} 字符）路径：\`${file}\``)
        lines.push('')
        continue
      }
      const summary = summarizeJson(parsed)
      lines.push('```json')
      lines.push(JSON.stringify(summary, null, 1).slice(0, 8000))
      lines.push('```')
      lines.push('')
      lines.push(`完整文件：\`${file}\``)
      lines.push('')
      continue
    }
    lines.push('```text')
    lines.push(text.trimEnd())
    lines.push('```')
    lines.push('')
  }
  return lines.join('\n')
}

function summarizeJson(value) {
  if (Array.isArray(value)) {
    return { type: 'array', length: value.length, first: value.slice(0, 3), note: '仅列前 3 条 + 总数，完整内容见路径' }
  }
  if (value && typeof value === 'object') {
    const keys = Object.keys(value)
    const out = {}
    for (const key of keys.slice(0, 40)) {
      const item = value[key]
      if (Array.isArray(item)) out[key] = `[array ${item.length}]`
      else if (item && typeof item === 'object') out[key] = `{${Object.keys(item).slice(0, 8).join(', ')}}`
      else out[key] = item
    }
    if (keys.length > 40) out.__moreKeys = keys.length - 40
    return out
  }
  return value
}

/**
 * 生成任务包文本。
 *
 * @param {{project: import('../project.js').Project, station: any, state?: any}} ctx
 */
export function buildTaskPackage(ctx) {
  const { project, station } = ctx
  const parts = []
  parts.push(`# 任务包 · ${station.id} ${station.name ?? ''}`.trim())
  parts.push('')
  parts.push(`> 项目：\`${project.dir}\`　工位：\`${station.id}\`　类型：${station.kind ?? 'model'}`)
  parts.push(`> 你只需要看这一份任务包；不要读 HANDBOOK 全文、不要读别的工位卡、不要用别的项目的产物。`)
  parts.push('')
  parts.push(GENERAL_RULES)
  parts.push('')
  if (station.needsStyleBlock) {
    const style = readStyleBlock()
    if (style) {
      parts.push('## 0.5 风格块（写文案/文字/画面文字时必须遵守）')
      parts.push('')
      parts.push(style)
      parts.push('')
    }
  }
  parts.push('## 1. 工位卡（STATION.md 全文）')
  parts.push('')
  const stationMd = station.stationMd && existsSync(station.stationMd) ? readFileSync(station.stationMd, 'utf8') : null
  parts.push(stationMd ? stationMd.trimEnd() : '（缺 STATION.md）')
  parts.push('')
  parts.push('## 2. 附加资料')
  parts.push('')
  const extraFiles = []
  if (station.attach?.length) {
    for (const rel of station.attach) {
      const file = resolve(stationsDir(), '..', rel)
      if (existsSync(file)) {
        extraFiles.push({ rel, text: readFileSync(file, 'utf8') })
      }
    }
  }
  if (extraFiles.length === 0) {
    parts.push('（无）')
  } else {
    for (const extra of extraFiles) {
      parts.push(`### ${extra.rel}`)
      parts.push('')
      parts.push(extra.text.trimEnd())
      parts.push('')
    }
  }
  parts.push('')
  parts.push(inputSection(project, station))
  parts.push('## 4. 输出（写到项目目录对应路径）')
  parts.push('')
  for (const output of station.outputs) {
    parts.push(`- \`${output}\``)
  }
  parts.push('')
  if (station.example) {
    parts.push('### 输出完整示例（output.example.json）')
    parts.push('')
    parts.push('```json')
    parts.push(JSON.stringify(station.example, null, 2))
    parts.push('```')
    parts.push('')
  }
  parts.push('## 5. 交件方式')
  parts.push('')
  parts.push('1. 把输出写到项目目录下的上面路径（只写自己的输出）。')
  parts.push(`2. 跑 \`vwb station submit ${project.slug} ${station.id} --note "<一句话说明>"\`（或界面「交件」）。`)
  parts.push('3. 自动检查不通过会退回；按退回原因改，再交新版本。')
  parts.push('4. 交件时如果上游有问题，写进 handoff.notes；有拿不准的写 handoff.questions（≤3 条）。')
  parts.push('')
  parts.push('---')
  parts.push('')
  parts.push(`> 任务包由 \`vwb station claim\` 生成（${new Date().toISOString()}）。`)
  parts.push('')
  return parts.join('\n')
}
