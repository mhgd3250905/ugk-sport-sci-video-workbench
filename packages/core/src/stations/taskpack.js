/**
 * 任务包生成（`stations-run/<项目>/<站>/task.md`），拼法见 stations/README.md §6 + IMPLEMENT 附1：
 *  1 通用规则 → 2 风格块（需要时）→ 3 STATION.md 全文 → 4 附加资料（output.example.json + examples/ 点名文件）
 *  → 5 输入文件（上游产物）→ 6 交件方式
 *
 * 模型只看任务包，不看 HANDBOOK 全文、不看别的工位卡、不看 USER-GUIDE。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { readJson } from '../atomic.js'
import { stationsDir } from './loader.js'
import { expandRef, parseRef } from './refs.js'
import { upstreamDir, upstreamFile } from './checks/_shared.js'

/** 通用规则：运行时读 stations/README.md 的 §4 与 §5（不再抄一份死文本）。 */
export function readGeneralRules() {
  const readme = join(stationsDir(), 'README.md')
  if (!existsSync(readme)) return FALLBACK_RULES
  const content = readFileSync(readme, 'utf8')
  const pick = (title) => {
    const start = content.search(new RegExp('^## ' + title, 'm'))
    if (start < 0) return ''
    const rest = content.slice(start)
    const next = rest.slice(1).search(/^## /m)
    return (next < 0 ? rest : rest.slice(0, next + 1)).trim()
  }
  const section4 = pick('4\\. ')
  const section5 = pick('5\\. ')
  const blocks = [section4, section5].filter(Boolean)
  if (blocks.length === 0) return FALLBACK_RULES
  return '## 0. 通用规则（来自 stations/README.md §4/§5）\n\n' + blocks.join('\n\n')
}

const FALLBACK_RULES = `## 0. 通用规则（每个工位都适用）

1. **只写自己的输出文件**（路径见第 5 节），不改上游文件、不改别的工位文件。上游有错 → 交件时写进 handoff.notes。
2. **键名（key）在 S02 定，全程不变**：英文小写短横线、表意（hook、why-serratus、ex-1）。后面所有工位用同一组 key。没有「模板键」这回事。
3. 版本：每次交件自动存 vNNN，不覆盖；退回重做是新版本。
4. 不对外发布、不花钱、不上传。
5. 拿不准就在 handoff.questions 里问（最多 3 条），**照最可能的选项先做完**，不要停下空等。
6. 节拍约定：\`|\` 是字幕切点+画面拍，\`^\` 只画面拍；**相邻的 \`|^\` / \`^|\` 只算一拍且禁止写**。
7. \`timelineVersion\` = sha256(按键排序、紧凑 JSON 的 duration/scenes/voice/subs/beats) 前 16 位（S07 算，S10/S11/S12 用它判断能否复用）。
8. \`brief.style\`：\`常规\` 或 \`甩卖腔\`；只有甩卖腔允许连续感叹号与逐句语速。
9. 已废弃做法（examples 里旧片可能还看得到，别学）：文字卡/静图切换、浅色主题、手绘示意图。
10. 素材 sections 名：index.json 的首静/下/停/回 ↔ SHOTS 的 start/down/hold/up。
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
    if (stat.isDirectory()) return null
    return readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

/** 从 STATION.md 里找点名的 examples/ 文件（`examples/xxx/yyy.md`）。 */
function namedExampleFiles(station) {
  if (!station.stationMd || !existsSync(station.stationMd)) return []
  const text = readFileSync(station.stationMd, 'utf8')
  const matches = text.match(/examples\/[A-Za-z0-9._\-\/]+/g) ?? []
  const unique = [...new Set(matches.map((item) => item.replace(/[.,，。]$/, '')))]
  // 去掉目录（无扩展名的、以 / 结尾的）
  return unique.filter((rel) => {
    const full = join(station.dir, rel)
    return existsSync(full) && statSync(full).isFile()
  })
}

function jsonSummary(value, limit = 5000) {
  return JSON.stringify(value, null, 1).slice(0, limit)
}

/** 附加资料：output.example.json + examples/ 点名文件 + examples/ 清单。 */
function attachmentsSection(station) {
  const lines = ['## 3. 附加资料（示例 / 正反例）', '']
  let any = false
  const example = jsonSummary(station.example)
  if (station.example) {
    lines.push('### output.example.json（输出完整示例，结构以此为准）')
    lines.push('')
    lines.push('```json')
    lines.push(example)
    lines.push('```')
    lines.push('')
    any = true
  }
  const named = namedExampleFiles(station)
  for (const rel of named.slice(0, 8)) {
    const text = readTextIfExists(join(station.dir, rel))
    if (text === null) continue
    lines.push(`### ${rel}`)
    lines.push('')
    lines.push(text.length > 6000 ? `${text.slice(0, 6000)}\n…（截断，完整文件：${join(station.dir, rel)}）` : text.trimEnd())
    lines.push('')
    any = true
  }
  const examplesDir = join(station.dir, 'examples')
  if (existsSync(examplesDir)) {
    const files = []
    const walk = (base, prefix = '') => {
      for (const entry of readdirSync(base, { withFileTypes: true })) {
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name
        if (entry.isDirectory()) walk(join(base, entry.name), rel)
        else files.push(rel)
      }
    }
    walk(examplesDir)
    lines.push('### examples/ 目录（真实 EP 产物，需要时自己打开）')
    lines.push('')
    lines.push(`共 ${files.length} 个文件：`)
    lines.push(files.slice(0, 40).map((rel) => `- \`${join('stations', station.id, 'examples', rel)}\``).join('\n'))
    if (files.length > 40) lines.push(`- …还有 ${files.length - 40} 个`)
    lines.push('')
    any = true
  }
  if (!any) lines.push('（无）')
  return lines.join('\n')
}

/** 一个输入路径 → 任务包里的一段（上游快照优先；目录/占位展开成文件清单）。 */
function inputFileBlock(ctx, station, rel, optional) {
  const { project } = ctx
  const out = []
  const clean = rel.replace(/\/+$/, '')
  let source = null
  for (const dep of station.deps ?? []) {
    const dir = upstreamDir(ctx, dep)
    if (!dir) continue
    const direct = join(dir, clean)
    const file = existsSync(direct) ? direct : upstreamFile(ctx, dep, clean.split('/').pop())
    if (file) {
      source = file
      break
    }
  }
  if (!source) {
    const matches = expandRef(project.dir, clean)
    if (matches.length === 1) source = join(project.dir, matches[0])
    else if (matches.length > 1) {
      out.push(`\`${clean}\` 共 ${matches.length} 个：`)
      out.push(matches.slice(0, 40).map((item) => `- \`${join(project.dir, item)}\``).join('\n'))
      out.push('')
      return out
    }
  }
  if (!source) {
    out.push(optional ? `（可选：\`${clean}\` 还没有，可以不用。）` : `（缺：\`${clean}\`，如属上游产物请向前追溯；交件时写进 handoff.notes。）`)
    out.push('')
    return out
  }
  if (statSync(source).isDirectory()) {
    const files = []
    const walk = (base, prefix = '') => {
      for (const entry of readdirSync(base, { withFileTypes: true })) {
        const sub = prefix ? `${prefix}/${entry.name}` : entry.name
        if (entry.isDirectory()) walk(join(base, entry.name), sub)
        else files.push(sub)
      }
    }
    walk(source)
    out.push(`目录 \`${displayPath(project, source)}\`（${files.length} 个文件）：`)
    out.push(files.slice(0, 40).map((item) => `- \`${item}\``).join('\n'))
    if (files.length > 40) out.push(`- …还有 ${files.length - 40} 个`)
    out.push('')
    return out
  }
  const text = readTextIfExists(source)
  if (text === null) {
    out.push(`（读不了：\`${displayPath(project, source)}\`）`, '')
    return out
  }
  const isJson = clean.endsWith('.json') || text.trimStart().startsWith('{') || text.trimStart().startsWith('[')
  if (isJson) {
    const parsed = readJson(source, null)
    if (parsed !== null) {
      out.push('```json', jsonSummary(parsed, 7000), '```', '', `完整文件：\`${displayPath(project, source)}\``, '')
      return out
    }
  }
  out.push(text.length > 7000 ? `${text.slice(0, 7000)}\n…（截断，完整文件：${displayPath(project, source)}）` : text.trimEnd())
  out.push('')
  return out
}

/** 输入文件：优先读上游工位产出的当前版本；没有就按路径从项目目录读。 */
/** 显示用路径：项目内给相对路径 + 正斜杠（Windows 反斜杠会让任务包/测试断言不一致）。 */
function displayPath(project, file) {
  const rel = relative(project.dir, file).split(sep).join('/')
  return rel.startsWith('..') ? file.split(sep).join('/') : rel
}

function inputSection(ctx, station) {
  const { project } = ctx
  const lines = ['## 4. 输入文件', '']
  if (station.inputs.length === 0) {
    lines.push('（无文件输入；输入见工位卡。）', '')
    return lines.join('\n')
  }
  for (const input of station.inputs) {
    const spec = String(input ?? '').trim()
    if (!spec) continue
    lines.push(`### ${spec}`)
    lines.push('')
    // Hark 审：卡里的 inputs 是描述（「script.json（已定稿）」「PoseHub 动作目录」「voice + 时间线」），
    // 原来整串当文件名找，带括号注释的真文件被报成缺；现在拆成路径与非文件输入两类。
    const { paths, nonFile, optional } = parseRef(spec)
    if (paths.length === 0) {
      lines.push(`（输入：${spec} —— 不是文件（来自任务上下文/对话或外部目录），按工位卡要求直接使用。）`)
      lines.push('')
      continue
    }
    if (nonFile.length > 0) {
      lines.push(`（另有非文件输入：${nonFile.join('、')} —— 按工位卡要求直接使用。）`)
      lines.push('')
    }
    for (const rel of paths) lines.push(...inputFileBlock(ctx, station, rel, optional))
  }
  return lines.join('\n')
}

/**
 * 生成任务包文本。
 *
 * @param {{project: import('../project.js').Project, station: any, state?: any}} ctx
 */
export function buildTaskPackage(ctx) {
  const { project, station, state } = ctx
  const parts = []
  parts.push(`# 任务包 · ${station.id} ${station.name ?? ''}`.trim())
  parts.push('')
  parts.push(`> 项目：\`${project.dir}\`　工位：\`${station.id}\`　类型：${station.kind ?? 'model'}`)
  parts.push(`> 你只需要看这一份任务包；不要读 HANDBOOK 全文、不要读别的工位卡、不要用别的项目的产物。`)
  parts.push('')
  parts.push(readGeneralRules())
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
  parts.push(attachmentsSection(station))
  parts.push('')
  parts.push(inputSection({ project, station, state }, station))
  parts.push('## 5. 输出（写到项目目录对应路径）')
  parts.push('')
  for (const output of station.outputs) parts.push(`- \`${output}\``)
  parts.push('')
  if (station.example) {
    parts.push('（输出结构以第 3 节的 output.example.json 为准。）')
    parts.push('')
  }
  parts.push('## 6. 交件方式')
  parts.push('')
  parts.push('1. 把输出写到项目目录下的上面路径（只写自己的输出）。')
  parts.push(`2. 跑 \`vwb station submit ${project.slug} ${station.id} --note "<一句话说明>"\`（或界面「交件」）。`)
  parts.push('3. 自动检查不通过会退回；按退回原因（checker 的 fix）改，再交新版本。')
  parts.push('4. 交件时如果上游有问题，写进 handoff.notes；有拿不准的写 handoff.questions（≤3 条）。')
  parts.push('')
  parts.push('---')
  parts.push('')
  parts.push(`> 任务包由 \`vwb station claim\` 生成（${new Date().toISOString()}）。`)
  parts.push('')
  return parts.join('\n')
}

void upstreamDir
