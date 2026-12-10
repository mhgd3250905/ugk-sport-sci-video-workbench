/**
 * UI v2 · 对话坞后端（P1）：阶段 refs 生成 + vwb-card / vwb-patch 服务端校验与应用。
 *
 * 约定见 docs/UI-V2.md §8 与 docs/UI-V2-P0.md：
 *  - refs 的 id 一律用原 key（口播句用 S02 的 key，镜用 S03 的 key），界面序号只是展示；
 *  - 补丁 `{patches:[{id,before,after,why}]}`：id 必须存在、before 必须全文匹配当前文本、
 *    只允许改「选中 id」、应用后生成新版本；
 *  - 关卡（通过/退回/切阶段）不在本模块，只认界面按钮与 /vwb 命令。
 */
import { appendFileSync as fsAppendFileSync, existsSync, mkdirSync as fsMkdirSync, readFileSync as fsReadFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { readCopy, saveCopy } from './copy.js'
import { readStoryboard, saveStoryboard } from './storyboard.js'
import { readDirector, directorNote } from './director.js'
import { checkCopy } from './stages/copy-check.js'
import { readStationsState, listStations, stationTree } from './stations/index.js'

const SKILLS_DIR = new URL('../prompts/skills/', import.meta.url)

/** 读阶段技能原文（packages/core/prompts/skills/<stage>.md）。 */
export function readStageSkill(stage) {
  const value = assertStageImport(stage)
  const file = new URL(`${value}.md`, SKILLS_DIR)
  return existsSync(file) ? fsReadFileSync(file, 'utf8') : ''
}

/** 组装「对话坞 AI」的 system/user 提示：阶段技能 + 选中 refs + 输出格式。 */
export function buildChatPrompt(project, input = {}) {
  const stage = assertStage(input.stage ?? readChatState(project).stage)
  const requirement = String(input.requirement ?? '').trim()
  const refs = buildStageRefs(project, stage)
  const selected = Array.isArray(input.selected) ? input.selected.map(String) : refs.selection ?? []
  const chosenAll = (refs.items ?? []).filter((item) => selected.length === 0 || selected.includes(item.id))
  // Hark 2026-12-09：选题卡空字段不再塞给模型（否则它开口就说「七个字段全是空的」）
  const chosen = stage === 'topic' ? chosenAll.filter((item) => String(item.text ?? '').trim() !== '') : chosenAll
  const skill = readStageSkill(stage)
  // Hark 2026-12-09：开哥「我分明是@修改受众但是直接当做是改选题了」——带上一张卡，@ 哪项只改哪项
  const currentCard = stage === 'topic' && input.currentCard && typeof input.currentCard === 'object' ? input.currentCard : null
  const focusFields = stage === 'topic' && Array.isArray(input.focusFields)
    ? input.focusFields.map(String).filter((f) => ['title', 'audience', 'hook', 'claim', 'style', 'app', 'assets'].includes(f))
    : []
  const editedFields = stage === 'topic' && Array.isArray(input.editedFields)
    ? input.editedFields.map(String).filter((f) => ['title', 'audience', 'hook', 'claim', 'style', 'app'].includes(f))
    : []
  const editedNote = currentCard && editedFields.length
    ? `开哥刚在卡片上亲手改过：${editedFields.join('、')}。「当前选题卡」里这几项是他的最新版，以它为准；对话里更早的卡、你之前写的旧内容都作废。`
    : ''
  const topicFormat = currentCard && focusFields.length
    ? `开哥这次只 @ 了：${focusFields.join('、')}。输出一张完整的 \`\`\`vwb-card，${focusFields.join('、')} 按他的话改，内容必须和「当前选题卡」其余字段（最新的钩子、论点、受众）对得上：他说「根据其他字段/节点整理」时，就照当前卡的钩子和论点把这一项的内容重写，不能只改格式、断句或拆段；其余字段（title/audience/hook/claim/style/app/assets 里没被 @ 的）必须与「当前选题卡」逐字相同，一个字都不许动；questions 只留和被改字段有关的。卡外只说 1 句：改了哪项、怎么改的。不要说「重出一张」，不要替人点「定题」。`
    : currentCard
      ? '在「当前选题卡」的基础上改：只改开哥这句话要求改的地方，其余字段逐字保留，输出一张完整 ```vwb-card。卡外最多 2 句说改了什么。不要替人点「定题」。'
      : '只要开哥给过任何方向（哪怕一个词），这一轮就直接输出一张选题卡：```vwb-card {JSON: title,audience,hook,claim,style,app,assets,questions}（没有结构字段；每项只写方向，不写成句台词）；拿不准的字段先按你的推荐填上，疑问写进 questions，不要先追问再出卡。卡外最多 3 句话。不要替人点「定题」。'
  const format =
    stage === 'topic'
      ? topicFormat
      : stage === 'script' || stage === 'storyboard'
        ? '只改选中 id，输出```vwb-patch {"patches":[{"id","before","after","why"}]}；before 必须与当前文本逐字一致（保留 | ^），id 用原 key。' + (stage === 'script' ? '要在某段前/后加一整段新口播时，用新 id（字母数字，如 intro）、before 写空串、加 "insertBefore":"选中段 key"（或 "insertAfter"），after 写新段全文；开哥要它单独成一段时再加 "section":"段名"（如 过渡）。' : '') + '不要改未选中的项，不要替人通过关卡。'
        : '输出建议文本，不改文件。'
  // 从无到有（Hark 2026-12-09 开哥）：画布还空时要的是第一版整版，before 一律空串，服务端按第一版整版新建。
  const emptyCanvas = (stage === 'script' || stage === 'storyboard') && (refs.items ?? []).every((item) => String(item.text ?? '').trim() === '')
  const copyLines = stage === 'storyboard' ? storyboardSourceLines(project) : []
  const firstDraftFormat = !emptyCanvas
    ? ''
    : stage === 'script'
      ? '【第一版】口播稿现在是空的：直接写出完整第一版，输出一个 ```vwb-patch，每段一个 patch（不是每句一个）：id 用段落 key（hook/cause/ex1…），一个 key 只出现一次；before 一律写空串 ""，after 是这一段的整段口播，段内几句用 | 隔开（^ 标记照写）。最后一段固定 tag（after 空串）。不要追问，拿不准按你的推荐写。卡外最多 2 句。'
      : copyLines.length === 0
        ? '【第一版】分镜和口播稿都是空的：说一句「先定口播稿再拆分镜」，不要输出补丁。'
        : '【第一版】分镜现在是空的：按下面「定稿口播」一段一镜，直接输出一个 ```vwb-patch，每段口播一个 patch：id 必须就是那段口播的 key（hook/cause/ex1…，与下面列表逐个对应、顺序相同、不多不少，tag 不用写），不要写 S01/S02，不要把一段拆成多镜；before 一律空串 ""，after 必须是一个字符串（不要写成对象），每镜不超过 100 字：按 | 拍点顺序说每拍画面怎么变（动作/机位/叠加）；用到动作库素材就另加字段 "asset":"标准名"。缺的信息按你的推荐补，不要列缺件、不要追问。卡外最多 2 句。'
  // Hark 12-10 开哥：「他不知道我选题里面涉及好的那些草稿吗」——口播/分镜阶段原来只带当前稿 refs，没带已定的选题卡
  const topicLines = stage === 'topic' ? [] : topicRefs(project).items.filter((item) => String(item.text ?? '').trim() !== '').map((item) => `- ${TOPIC_FIELD_CN[item.id] ?? item.id}（${item.id}）：${item.text}`)
  const topicRule = stage === 'script' && topicLines.length
    ? '「已定的选题卡」只定方向（Hark 12-10 开哥）：讲什么、讲给谁、结论、语言风格、片尾 App 照卡走；卡上所有措辞（包括钩子）都不照搬，用嘴里的话重新说；段落怎么排由你和开哥在对话里定。语言风格是硬要求。'
    : ''
  const system = [skill, format, editedNote, topicRule, firstDraftFormat].filter(Boolean).join('\n\n---\n\n')
  const context = [
    `项目：${project.slug}（${project.data.episode ?? ''}）${project.data.title ?? ''}`,
    `阶段：${stage}`,
    `选中 id：${[...selected, ...focusFields.filter((f) => !selected.includes(f))].join('、') || '无'}`,
    topicLines.length ? `已定的选题卡：\n${topicLines.join('\n').slice(0, 4000)}` : '',
    currentCard ? `当前选题卡（上一张，还没定题）：\n${JSON.stringify(currentCard).slice(0, 6000)}` : '',
    stage === 'topic' && chosen.length === 0 ? (currentCard ? '' : '当前选题卡：还是空的（新项目，正常，不用提）。') : '当前 refs（只含选中项）：',
    stage === 'topic' && chosen.length === 0 ? '' : JSON.stringify(chosen, null, 1).slice(0, 12000),
    copyLines.length > 0 && emptyCanvas ? `定稿口播（key：文本）：\n${copyLines.map((line) => `${line.key}：${line.text}`).join('\n').slice(0, 8000)}` : '',
    input.catalogSummary ? `动作库摘要（PoseHub，id 标准名）：\n${String(input.catalogSummary).slice(0, 9000)}` : '',
  ].filter((line) => line !== '').join('\n')
  const rules = [format, editedNote, topicRule, firstDraftFormat].filter(Boolean).join('\n\n')
  return { stage, system, skill, rules, context, requirement, user: `${context}\n\n要求：${requirement}`, selected, refs: chosen }
}

function assertStageImport(stage) {
  const value = String(stage ?? '').trim()
  if (!CHAT_STAGES.includes(value)) throw new Error(`未知阶段：${stage}`)
  return value
}
export const CHAT_STAGES = Object.freeze(['topic', 'script', 'storyboard', 'preview', 'produce'])

export const STAGE_STATION = Object.freeze({
  topic: 'S01-brief',
  script: 'S02-script',
  storyboard: 'S03-storyboard',
  preview: 'S09-review',
  produce: 'S12-qc',
})

const STATE_FILE = 'chat-state.json'

/** 聊天态（每个项目一份）：当前阶段 + 选中 id + 最近补丁结果。 */
export function readChatState(project) {
  const loaded = readJson(join(project.dir, STATE_FILE), null)
  if (loaded && typeof loaded === 'object') return { stage: 'script', selected: [], ...loaded }
  return { stage: 'script', selected: [], updatedAt: null }
}

export function writeChatState(project, patch) {
  const next = { ...readChatState(project), ...patch, updatedAt: new Date().toISOString() }
  writeJson(join(project.dir, STATE_FILE), next)
  return next
}

function assertStage(stage) {
  const value = String(stage ?? '').trim()
  if (!CHAT_STAGES.includes(value)) throw new Error(`未知阶段：${stage}（可用：${CHAT_STAGES.join('、')}）`)
  return value
}

/** 阶段状态（给 systemPrompt.context / 界面显示）。 */
/** 界面阶段 → 项目阶段（开哥在界面点关卡写的是项目阶段，这里是关卡的真相）。 */
const STAGE_PROJECT = Object.freeze({ topic: 'brief', script: 'copy', storyboard: 'storyboard', produce: 'qc' })
const PROJECT_TO_STATION_STATUS = Object.freeze({
  done: 'passed',
  needs_review: 'awaiting_confirm',
  running: 'active',
  failed: 'rejected',
})

function projectStageRecord(project, stageId) {
  if (!stageId) return null
  try {
    return project.stage(stageId) ?? null
  } catch {
    return null
  }
}

const PRODUCE_PROJECT_STAGES = ['voice', 'timeline', 'compose', 'contact-sheet', 'render', 'mux']

/** 没有项目阶段记录的步骤（④预览、⑤出片未到 qc）按实际进度推状态，避免关卡已过步骤条还「待定」。 */
function derivedStatus(project, stage) {
  if (stage === 'preview') {
    const progress = previewProgress(project)
    if (progress.allPassed && readChatState(project).previewConfirmed === true) return 'passed'
    if (progress.allPassed) return 'awaiting_confirm'
    if (progress.passed > 0) return 'active'
    return undefined
  }
  if (stage === 'produce') {
    const records = PRODUCE_PROJECT_STAGES.map((id) => projectStageRecord(project, id)).filter(Boolean)
    if (records.some((r) => r.state === 'failed')) return 'rejected'
    if (records.some((r) => r.state === 'running' || r.state === 'done' || r.state === 'needs_review')) return 'active'
    return undefined
  }
  return undefined
}

export function stageStates(project) {
  const state = readStationsState(project)
  const out = {}
  for (const [stage, stationId] of Object.entries(STAGE_STATION)) {
    const record = state.stations?.[stationId] ?? null
    // 项目阶段已有进展（界面关卡写这里）就以它为准；没有才退回工位记录（CLI 跑的老项目）
    const projectRecord = projectStageRecord(project, STAGE_PROJECT[stage])
    const fromProject = projectRecord ? PROJECT_TO_STATION_STATUS[projectRecord.state] : undefined
    out[stage] = {
      station: stationId,
      status: fromProject ?? derivedStatus(project, stage) ?? record?.status ?? 'open',
      version: record?.version ?? projectRecord?.version ?? null,
      flagged: Boolean(record?.flagged),
      reason: record?.reason ?? '',
    }
  }
  return out
}

/** 关卡（4 个确认点）状态。 */
export function gates(project) {
  const states = stageStates(project)
  const preview = previewProgress(project)
  return {
    topic: states.topic.status === 'passed',
    script: states.script.status === 'passed',
    storyboard: states.storyboard.status === 'passed',
    preview: preview.allPassed && readChatState(project).previewConfirmed === true,
    film: states.produce.status === 'passed',
  }
}

/** 口播改句 → 引用该 key 的镜；分镜改镜 → 该镜自身。 */
export function affectedShotIds(project, stage, ids) {
  const board = readStoryboard(project)
  const rows = board?.rows ?? []
  const wanted = new Set(ids)
  if (stage === 'script') {
    return rows.map((row) => row.scene ?? row.key).filter((key) => wanted.has(key))
  }
  return rows.map((row) => row.scene ?? row.key).filter((key) => wanted.has(key))
}

const PREVIEW_FILE = 'chat/preview-state.json'

/** 预览逐镜状态（④ 的独立关卡：逐镜通过 + 全过才算预览通过）。 */
export function readPreviewState(project) {
  const loaded = readJson(join(project.dir, PREVIEW_FILE), null)
  if (loaded && typeof loaded === 'object' && loaded.shots) return loaded
  return { shots: {}, updatedAt: null }
}

export function writePreviewState(project, state) {
  state.updatedAt = new Date().toISOString()
  writeJson(join(project.dir, PREVIEW_FILE), state)
  return state
}

/** ④ 需要过检的镜：storyboard 里全部非空 scene（片尾 Tag 也是真实镜，参与预览）。 */
export function previewShots(project) {
  const board = readStoryboard(project)
  return (board?.rows ?? [])
    .map((row) => row.scene ?? row.key)
    .filter((key) => Boolean(key))
}

/** 逐镜通过/不过（开哥在④页面点；服务端记录）。 */
export function markPreviewShot(project, shotKey, ok, note = '') {
  const key = String(shotKey ?? '').trim()
  if (!key) throw new Error('要指定镜 key')
  if (!previewShots(project).includes(key)) throw new Error(`镜 ${key} 不在本期分镜里`)
  const state = readPreviewState(project)
  state.shots[key] = { ok: Boolean(ok), note: String(note ?? ''), at: new Date().toISOString() }
  writePreviewState(project, state)
  // 有镜被退回：之前点过的「预览通过」作废，要开哥重新点
  if (!ok && readChatState(project).previewConfirmed === true) writeChatState(project, { previewConfirmed: false })
  project.save()
  return previewProgress(project)
}

/** 预览进度与是否全过。 */
export function previewProgress(project) {
  const shots = previewShots(project)
  const state = readPreviewState(project)
  const passed = shots.filter((key) => state.shots?.[key]?.ok === true)
  return {
    total: shots.length,
    passed: passed.length,
    allPassed: shots.length > 0 && passed.length === shots.length,
    shots: state.shots ?? {},
  }
}

/** 已通过卡「撤回」：删掉该镜状态回到待看；不再全过，已点的「预览通过」同样作废。 */
export function withdrawPreviewShot(project, shotKey) {
  const key = String(shotKey ?? '').trim()
  if (!key) throw new Error('要指定镜 key')
  if (!previewShots(project).includes(key)) throw new Error(`镜 ${key} 不在本期分镜里`)
  const state = readPreviewState(project)
  if (state.shots && Object.prototype.hasOwnProperty.call(state.shots, key)) {
    delete state.shots[key]
    writePreviewState(project, state)
  }
  if (readChatState(project).previewConfirmed === true) writeChatState(project, { previewConfirmed: false })
  project.save()
  return previewProgress(project)
}

/** ⑤出片前置：④没全过就拒绝（接口层用）。 */
export function requirePreviewPassed(project) {
  const progress = previewProgress(project)
  if (!progress.allPassed) throw new Error(`分镜预览未全部通过（${progress.passed}/${progress.total}）：先在④逐镜通过再出片`)
  if (readChatState(project).previewConfirmed !== true) throw new Error('「预览通过」关卡还没由开哥在界面点：逐镜全过后点「预览通过」才能出片')
  return progress
}

/** 「预览通过」关卡：逐镜全过 + 开哥在界面点过（previewConfirmed）。两者缺一都不算过。 */
export function previewGatePassed(project) {
  return previewProgress(project).allPassed && readChatState(project).previewConfirmed === true
}

/** 是否是 UI v2 项目（有 chat-state.json）：老项目不受 ④ 关卡拦截。 */
export function isChatProject(project) {
  return existsSync(join(project.dir, STATE_FILE))
}

/** 选题卡（阶段 topic 的 refs）。 */
/** 选题字段转可读文字（片尾 App 等可能是对象/数组）：对象取名称，数组用顿号拼。 */
export function briefFieldText(value) {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) return value.map(briefFieldText).filter(Boolean).join('、')
  if (typeof value === 'object') {
    const name = value.name ?? value.title ?? value.label ?? value.id ?? ''
    const extra = [value.store, value.platform, value.note].map(briefFieldText).filter(Boolean)
    if (name) return extra.length ? `${briefFieldText(name)}（${extra.join(' · ')}）` : briefFieldText(name)
    return Object.values(value).map(briefFieldText).filter(Boolean).join(' · ')
  }
  return String(value)
}

const TOPIC_FIELD_CN = { title: '标题', audience: '受众', hook: '钩子', claim: '论点', structure: '结构', app: '片尾 App', style: '语言风格' }

function topicRefs(project) {
  const version = project.stage('brief')?.version
  const brief = version
    ? readJson(join(project.dir, 'stages', 'brief', version, 'brief.json'), null)
    : null
  // Hark 12-10 开哥：取消「结构」卡
  const fields = ['title', 'audience', 'hook', 'claim', 'app', 'style']
  const items = fields.map((id) => {
    const value = brief?.[id] ?? ''
    return { id, label: id, text: briefFieldText(value), kind: 'field' }
  })
  return { stage: 'topic', items, source: version ?? null }
}

/** 口播句 refs（阶段 script）：id = key；秒数/问题用 core S02 唯一口径 checkCopy。 */
function scriptRefs(project) {
  const copy = readCopy(project)
  const lines = copy?.lines ?? []
  const checked = checkCopy(lines)
  const rows = new Map(checked.rows.map((row) => [row.key, row]))
  const items = lines.map((line) => {
    const row = rows.get(line.key)
    return {
      id: line.key,
      label: line.key,
      text: String(line.text ?? ''),
      silent: line.silent ?? null,
      seconds: row ? Math.round(row.seconds * 10) / 10 : 0,
      chars: row ? row.chars : 0,
      problems: row ? row.problems : [],
      section: '',
      kind: 'line',
    }
  })
  const breaks = readCopySections(project)
  const sectionNames = sectionNamesFor(items, breaks)
  items.forEach((item, index) => {
    item.section = sectionNames[index]
  })
  const sections = buildSections(items, breaks)
  const metrics = {
    chars: checked.totals.chars,
    lines: checked.totals.spokenLines,
    estimatedSeconds: Math.round(checked.totals.estimatedSeconds * 10) / 10,
    spokenSeconds: Math.round(checked.totals.spokenSeconds * 10) / 10,
    demoActions: checked.totals.demoActions,
    maxSec: checked.options.maxSec,
    maxChars: checked.options.maxChars,
    overChars: checked.totals.overChars,
    overSeconds: checked.totals.overSeconds,
    cps: checked.options.cps,
    pause: checked.options.pause,
    demoSec: checked.options.demoSec,
  }
  return { stage: 'script', items, sections, metrics, source: copy?.version ?? null }
}

/**
 * 段落名：**按原顺序连续切段**——第一句归开场；exN 开「动作N」并延续到下一个段头；tag/最后一句归结尾。
 * 开哥手动加的段头（copy-sections.json 的 breaks：{key: 段名}）优先：从那句起换段名，延续到下一个段头（开哥 EP.947 21:42：开场与动作一之间加「过渡」）。
 */
const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
function sectionNamesFor(items, breaks = {}) {
  const list = Array.isArray(items) ? items : []
  let current = '开场钩子'
  return list.map((item, index) => {
    const rawKey = String(item?.id ?? '')
    if (Object.prototype.hasOwnProperty.call(breaks, rawKey) && String(breaks[rawKey]).trim() !== '') return (current = String(breaks[rawKey]).trim())
    const key = rawKey.toLowerCase()
    if (index === 0) return (current = '开场钩子')
    if (index === list.length - 1 || /^(tag|end|outro|close|ending|app)/.test(key)) return (current = '结尾')
    const action = /^ex(\d+)/.exec(key)
    if (action) {
      current = '动作' + (CN_NUM[Number(action[1]) - 1] || action[1])
    }
    return current
  })
}

/** 连续同名段合并；只有一段时返回空数组（界面按“全稿”展示）。每段带 start（首句 key）与 custom（段头是开哥手动加的）。 */
function buildSections(items, breaks = {}) {
  const list = Array.isArray(items) ? items : []
  const names = sectionNamesFor(list, breaks)
  const out = []
  for (let index = 0; index < list.length; index += 1) {
    const name = names[index]
    const last = out[out.length - 1]
    const id = list[index].id
    if (last && last.name === name && !Object.prototype.hasOwnProperty.call(breaks, String(id))) {
      last.ids.push(id)
      last.seconds = Math.round((last.seconds + Number(list[index].seconds || 0)) * 10) / 10
    } else {
      out.push({ name, ids: [id], start: id, custom: Object.prototype.hasOwnProperty.call(breaks, String(id)), seconds: Math.round(Number(list[index].seconds || 0) * 10) / 10 })
    }
  }
  return out.length > 1 || out.some((segment) => segment.custom) ? out : []
}

// ── 口播段落头（只管分组显示，不改台词、不出新版、不让配音过期）──────────────
function copySectionsPath(project) {
  return join(project.dir, 'copy-sections.json')
}

/** 读段头：{key: 段名}。 */
export function readCopySections(project) {
  const doc = readJson(copySectionsPath(project), null)
  const breaks = doc && typeof doc.breaks === 'object' && doc.breaks ? doc.breaks : {}
  const out = {}
  for (const [key, name] of Object.entries(breaks)) if (String(name ?? '').trim() !== '') out[String(key)] = String(name).trim().slice(0, 16)
  return out
}

/**
 * 设/改/删一个段头：{key, name}（name 空 = 删掉这个手动段头）。
 * 也可一次给 {breaks:{...}} 整体替换。key 必须是当前口播里的句子。
 */
export function setCopySection(project, input = {}) {
  const keys = new Set((readCopy(project)?.lines ?? []).map((line) => line.key))
  let breaks = readCopySections(project)
  if (input.breaks && typeof input.breaks === 'object') breaks = {}
  const entries = input.breaks && typeof input.breaks === 'object' ? Object.entries(input.breaks) : [[input.key, input.name]]
  for (const [rawKey, rawName] of entries) {
    const key = String(rawKey ?? '').trim()
    if (!keys.has(key)) throw new Error(`段头位置 ${key || '空'} 不在当前口播里`)
    const name = String(rawName ?? '').trim()
    if (name === '') delete breaks[key]
    else breaks[key] = name.slice(0, 16)
  }
  // 清掉已不存在的句子上的段头
  for (const key of Object.keys(breaks)) if (!keys.has(key)) delete breaks[key]
  writeJson(copySectionsPath(project), { breaks, updatedAt: new Date().toISOString() })
  return { breaks, sections: scriptRefs(project).sections }
}

function storyboardRefs(project, stage) {
  const board = readStoryboard(project)
  const copy = readCopy(project)
  const copyByKey = new Map((copy?.lines ?? []).map((line) => [line.key, String(line.text ?? '')]))
  // 样片回填（开哥 EP.947 21:40：草稿粗、出了样片才知道要什么）：每镜带上样片里 AI 导演实际做的画面，草稿不动。
  let director = null
  try {
    director = readDirector(project)
  } catch {
    director = null
  }
  const directed = new Map((director?.shots ?? []).map((shot) => [String(shot.key), shot]))
  const actualOf = (id) => {
    const shot = directed.get(String(id))
    if (!shot) return null
    let note = ''
    try {
      note = String(shot.note ?? '').trim() || directorNote(shot)
    } catch {
      note = String(shot.note ?? '')
    }
    const point = String(shot.point ?? '').trim()
    return { version: director.version ?? '', note, point, text: point ? `${point}。${note}` : note }
  }
  const items = (board?.rows ?? []).map((row) => {
    const id = row.scene ?? row.key
    const rowSay = String(row.copy ?? row.say ?? row.text ?? '')
    const latestSay = copyByKey.get(id)
    const sayChanged = typeof latestSay === 'string' && latestSay !== '' && latestSay !== rowSay
    return {
      id,
      label: id,
      text: String(row.picture ?? row.text ?? ''),
      say: sayChanged ? latestSay : rowSay,
      sayOld: sayChanged ? rowSay : '',
      sayChanged,
      asset: String(row.asset ?? ''),
      seconds: Number(row.seconds) || 0,
      notes: String(row.notes ?? ''),
      intent: String(row.intent ?? ''),
      actual: actualOf(id),
      kind: 'shot',
    }
  })
  return { stage, items, source: board?.version ?? null }
}

/** 出片 refs（阶段 produce）：成片与 QC。 */
function produceRefs(project) {
  const meta = readJson(join(project.dir, 'out', 'final.meta.json'), null)
  const qc = readJson(join(project.dir, 'out', 'check', 'qc.json'), null)
  const items = []
  if (meta?.file) items.push({ id: 'final', label: '成片', text: meta.file, kind: 'film', meta })
  if (qc) items.push({ id: 'qc', label: 'QC', text: `${qc.passed ?? '?'}/${qc.total ?? '?'}`, kind: 'qc', checks: qc.checks ?? [] })
  return { stage: 'produce', items, source: meta?.createdAt ?? null }
}

/**
 * 阶段 refs：给对话坞 / `vwb_refs` 工具用。
 *
 * @param {import('./project.js').Project} project
 * @param {string} stage
 */
export function buildStageRefs(project, stage) {
  const value = assertStage(stage)
  const base = {
    project: { slug: project.slug, episode: project.data.episode ?? '', title: project.data.title ?? '' },
    gates: gates(project),
    stages: stageStates(project),
  }
  const refs =
    value === 'topic'
      ? topicRefs(project)
      : value === 'script'
        ? scriptRefs(project)
        : value === 'storyboard' || value === 'preview'
          ? storyboardRefs(project, value)
          : produceRefs(project)
  return { ...base, ...refs, selection: readChatState(project).selected ?? [] }
}

/** 当前阶段某 id 的可编辑文本（补丁 before 用它比对）。 */
function currentTextOf(project, stage, id) {
  if (stage === 'script') {
    const line = (readCopy(project)?.lines ?? []).find((item) => item.key === id)
    return line ? String(line.text ?? '') : null
  }
  if (stage === 'storyboard' || stage === 'preview') {
    const row = (readStoryboard(project)?.rows ?? []).find((item) => (item.scene ?? item.key) === id)
    return row ? String(row.picture ?? row.text ?? '') : null
  }
  return null
}

/** 只提出可编辑阶段（topic/produce 走各自确认点，不接补丁）。 */
function assertPatchable(stage) {
  if (!['script', 'storyboard', 'preview'].includes(stage)) {
    throw new Error(`阶段 ${stage} 不支持 vwb-patch（只有 script / storyboard / preview）`)
  }
}

/**
 * 校验补丁（不落盘）：id 存在、before 全文匹配、只改选中 id。
 *
 * @param {import('./project.js').Project} project
 * @param {{stage: string, patches: {id: string, before: string, after: string, why?: string}[], selected?: string[]}} input
 */
export function previewPatches(project, input) {
  const stage = assertStage(input.stage)
  assertPatchable(stage)
  const patches = Array.isArray(input.patches) ? input.patches : []
  if (patches.length === 0) throw new Error('patches 为空')
  const selected = Array.isArray(input.selected) ? input.selected.map(String) : readChatState(project).selected ?? []
  const items = buildStageRefs(project, stage).items
  const ids = new Set(items.map((item) => item.id))
  // 空口播稿「生成第一版」：稿里还没有句子，补丁 before 全是空 → 整版新建（id 不必已存在）。
  const firstDraft = isFirstDraft(project, stage, patches)
  // 分镜第一版：一段口播一镜，id 必须是口播 key（S03 coverage 口径），不认 S01/S02 之类自造编号。
  const scriptKeys = firstDraft && stage === 'storyboard' ? new Set(storyboardSourceLines(project).map((line) => line.key)) : null
  const seen = new Set()
  const results = []
  // 口播第一版：AI 常把一段拆成几句、同 key 出几个补丁（开哥 EP.946 实测 26 条全报「重复」落不了画布）→ 同 key 按出现顺序合并成一段，句间用 | 连。
  const draftPatches = !firstDraft ? patches : stage === 'script' ? mergeSameKey(patches) : normalizeBoardDraft(patches, scriptKeys)
  for (const patch of draftPatches) {
    if (firstDraft) {
      const id = String(patch?.id ?? '').trim()
      const after = String(patch?.after ?? '')
      const problems = []
      if (id === '') problems.push('id 为空')
      else if (scriptKeys && !scriptKeys.has(id)) problems.push(`id 应为口播段 key（${[...scriptKeys].join('/')}），不认 ${id}`)
      else if (seen.has(id)) problems.push(`${id} 重复`)
      seen.add(id)
      results.push({ id, ok: problems.length === 0, problems, before: '', after, why: patch?.why ?? '', create: true, asset: String(patch?.asset ?? ''), seconds: Number(patch?.seconds) || 0 })
      continue
    }
    const id = String(patch?.id ?? '')
    const before = String(patch?.before ?? '')
    const after = flattenAfter(patch?.after).text
    // 口播「插入新段」（开哥 EP.947 21:28：在 @ex1 前面加一段介绍）：新 id + before 空 + insertBefore/insertAfter 锚点。
    // AI 没写锚点但只选中一段时，按「插在选中段前面」处理。
    const insert = stage === 'script' ? insertAnchorOf(patch, { ids, selected, before }) : null
    if (insert) {
      const problems = []
      // 新段 id 撞了已有句（开哥 EP.947 21:52：拆段时 AI 起名 cause2，稿里已有 cause2）→ 自动换成 cause2b/cause2c…，不报错
      let newId = id
      let renamedFrom = ''
      if (/^[a-z][a-z0-9_-]{0,23}$/i.test(id) && (ids.has(id) || seen.has(id))) {
        const base = id.slice(0, 22)
        for (const suffix of 'bcdefghijklmnopqrstuvwxyz') {
          if (!ids.has(base + suffix) && !seen.has(base + suffix)) {
            newId = base + suffix
            break
          }
        }
        if (newId !== id) renamedFrom = id
      }
      if (!/^[a-z][a-z0-9_-]{0,23}$/i.test(id)) problems.push(`新段 id 只能用字母数字（如 intro、bridge），不认 ${id || '空'}`)
      else if (ids.has(newId) || seen.has(newId)) problems.push(`新段 id ${id} 已存在，换一个`)
      if (!ids.has(insert.anchor)) problems.push(`插入位置 ${insert.anchor} 不存在`)
      if (selected.length > 0 && !selected.includes(insert.anchor)) problems.push(`插入位置不在选中范围（选中：${selected.join('、')}）`)
      if (after.trim() === '') problems.push('新段 after 为空')
      seen.add(newId)
      results.push({ id: newId, ...(renamedFrom ? { renamedFrom } : {}), ok: problems.length === 0, problems, before: '', after, why: patch?.why ?? '', insert, section: String(patch?.section ?? '').trim().slice(0, 16) })
      continue
    }
    const current = currentTextOf(project, stage, id)
    const problems = []
    if (!ids.has(id)) problems.push(`id 不存在：${id}`)
    if (selected.length > 0 && !selected.includes(id)) problems.push(`不在选中范围（选中：${selected.join('、')}）`)
    if (current === null) problems.push(`当前取不到 ${id} 的文本`)
    else if (before !== current) problems.push('before 与当前文本不一致（可能已改过；请重新取 refs）')
    if (after.trim() === '' && stage !== 'script') problems.push('after 为空')
    results.push({ id, ok: problems.length === 0, problems, before, after, why: patch?.why ?? '' })
  }
  return { stage, selected, results, firstDraft, ok: results.every((item) => item.ok) }
}

/** 口播插段锚点：显式 insertBefore / insertAfter；否则新 id + before 空 + 恰好选中一段 → 插在它前面。 */
function insertAnchorOf(patch, { ids, selected, before }) {
  const id = String(patch?.id ?? '').trim()
  const beforeKey = String(patch?.insertBefore ?? '').trim()
  const afterKey = String(patch?.insertAfter ?? '').trim()
  if (beforeKey) return { anchor: beforeKey, position: 'before' }
  if (afterKey) return { anchor: afterKey, position: 'after' }
  // AI 常把锚点段原文塞进 before（EP.947 21:35 实测 intro 仍报「id 不存在」）→ 新 id + 只选中一段，不论 before 写了什么都按插段处理。
  if (id && !ids.has(id) && selected.length === 1) return { anchor: selected[0], position: 'before', inferred: true }
  return null
}

/**
 * AI 有时按分镜技能把 after 写成对象（{camera,a,b,overlay,dur,asset,note}，EP.947 实测）→ 拍成一段画面文字，
 * asset/dur 单独带出；字符串原样返回。
 */
export function flattenAfter(after) {
  if (after && typeof after === 'object' && !Array.isArray(after)) {
    const o = /** @type {Record<string, any>} */ (after)
    const pick = ['picture', 'camera', 'a', 'b', 'overlay', 'text'].map((k) => (typeof o[k] === 'string' ? o[k].trim() : '')).filter(Boolean)
    const rest = pick.length > 0 ? [] : Object.entries(o).filter(([k, v]) => !['asset', 'dur', 'seconds', 'note'].includes(k) && typeof v === 'string' && v.trim()).map(([, v]) => v.trim())
    const seconds = Number(String(o.seconds ?? o.dur ?? '').match(/\d+(\.\d+)?/)?.[0]) || 0
    return { text: [...pick, ...rest].join('；'), asset: typeof o.asset === 'string' ? o.asset.trim() : '', seconds }
  }
  return { text: String(after ?? ''), asset: '', seconds: 0 }
}

/** 同 key 的第一版口播补丁合成一段：顺序取首次出现，正文用 | 连（去掉两头多余的 |）。 */
function mergeSameKey(patches) {
  const order = []
  const byKey = new Map()
  for (const patch of patches) {
    const id = String(patch?.id ?? '').trim()
    const text = String(patch?.after ?? '').trim().replace(/^\|+|\|+$/g, '').trim()
    if (!byKey.has(id)) {
      byKey.set(id, { ...patch, id, before: '', after: text, parts: text ? [text] : [] })
      order.push(id)
    } else if (text) byKey.get(id).parts.push(text)
  }
  return order.map((id) => {
    const { parts, ...rest } = byKey.get(id)
    return { ...rest, after: parts.join('|') }
  })
}

/**
 * 分镜第一版宽容落盘：同 key 合并；全不认得但条数=口播段数（S01/S02…）就按顺序对上；
 * 认不得的多余条（tag 等）丢掉；至少对上一条才算数，否则原样交校验报错。
 */
function normalizeBoardDraft(patches, scriptKeys) {
  const keys = [...(scriptKeys ?? [])]
  let list = patches.map((patch) => {
    const flat = flattenAfter(patch?.after)
    return { ...patch, id: String(patch?.id ?? '').trim(), before: '', after: flat.text, asset: patch?.asset ?? flat.asset, seconds: patch?.seconds ?? flat.seconds }
  })
  const known = list.filter((patch) => scriptKeys?.has(patch.id))
  if (known.length === 0 && list.length === keys.length) list = list.map((patch, index) => ({ ...patch, id: keys[index] }))
  else if (known.length > 0) list = known
  else return list
  return mergeSameKey(list)
}

/** 分镜拆镜的口播来源：有字的口播段，片尾 tag 不单独成镜（与 S03 coverage 一致）。 */
function storyboardSourceLines(project) {
  return (readCopy(project)?.lines ?? [])
    .filter((line) => line.key && line.key !== 'tag' && String(line.text ?? '').trim() !== '')
    .map((line) => ({ key: String(line.key), text: String(line.text) }))
}

/** 口播稿/分镜为空且补丁 before 全空 → 第一版整版新建（Hark 2026-12-09：从无到有直接落画布）。 */
export function isFirstDraft(project, stage, patches) {
  if (!Array.isArray(patches) || patches.length === 0) return false
  // 分镜画布空着时，AI 常把口播句或「（空）」填进 before（EP.947 实测落不了画布）→ 画布空就按第一版，不看 before。
  if (stage === 'storyboard') {
    const rows = readStoryboard(project)?.rows ?? []
    return !rows.some((row) => String(row.picture ?? row.text ?? '').trim() !== '')
  }
  if (!patches.every((patch) => String(patch?.before ?? '').trim() === '')) return false
  if (stage === 'script') {
    const lines = readCopy(project)?.lines ?? []
    return !lines.some((line) => String(line.text ?? '').trim() !== '')
  }
  if (stage === 'storyboard') {
    const rows = readStoryboard(project)?.rows ?? []
    return !rows.some((row) => String(row.picture ?? row.text ?? '').trim() !== '')
  }
  return false
}

/** 受影响下游（站级，精确表；Hark 2026-12-09：口播只改文字不重做分镜/素材/预览）。 */
const STAGE_DOWNSTREAM = Object.freeze({
  // 口播改字 → 重配音、重算时间线、重渲（字幕在渲染里）、重混、重 QC、归档
  script: ['S06-voice', 'S07-timeline', 'S10-render', 'S11-mix', 'S12-qc', 'S14-archive'],
  // 分镜改画面 → 重出镜、重看预览、重渲、重混、重 QC、归档
  storyboard: ['S08-shots', 'S09-review', 'S10-render', 'S11-mix', 'S12-qc', 'S14-archive'],
  // 预览备注类改动 → 只重渲之后
  preview: ['S10-render', 'S11-mix', 'S12-qc', 'S14-archive'],
})

/** 受影响下游（站级）：只列真正要重做的，不整棵依赖树全列。 */
export function affectedDownstream(stage) {
  return [...(STAGE_DOWNSTREAM[stage] ?? [])]
}

export async function applyPatches(project, input) {
  const preview = previewPatches(project, input)
  if (!preview.ok) {
    const bad = preview.results.filter((item) => !item.ok)
    throw new Error(`补丁校验未通过：${bad.map((item) => `${item.id}(${item.problems.join('，')})`).join('；')}`)
  }
  const stage = preview.stage
  const byId = new Map(preview.results.map((item) => [item.id, item]))
  let version = null
  if (stage === 'script' && preview.firstDraft) {
    const lines = preview.results.map((item) => ({ key: item.id, text: item.after, silent: null }))
    const saved = await saveCopy(project, lines, { note: input.note ?? `AI 第一版口播稿（${lines.length} 句）`, review: true })
    version = saved.version
  } else if (stage === 'script') {
    const copy = readCopy(project)
    const inserts = preview.results.filter((item) => item.insert)
    const lines = []
    for (const line of copy?.lines ?? []) {
      const patch = byId.get(line.key)
      for (const item of inserts) if (item.insert.anchor === line.key && item.insert.position === 'before') lines.push({ key: item.id, text: item.after, silent: null })
      lines.push(patch && !patch.insert ? { ...line, text: patch.after } : line)
      for (const item of inserts) if (item.insert.anchor === line.key && item.insert.position === 'after') lines.push({ key: item.id, text: item.after, silent: null })
    }
    const saved = await saveCopy(project, lines, { note: input.note ?? `对话坞补丁（${byId.size} 处）`, review: true })
    version = saved.version
    const named = inserts.filter((item) => item.section)
    if (named.length > 0) {
      const breaks = readCopySections(project)
      for (const item of named) breaks[item.id] = item.section
      setCopySection(project, { breaks })
    }
  } else if (stage === 'storyboard' && preview.firstDraft) {
    // 一段口播一镜、按口播顺序；AI 漏写的段也建一行（画面留空，界面上点它 @ 我补），口播句直接带上
    const rows = storyboardSourceLines(project).map((line) => {
      const hit = byId.get(line.key)
      return { scene: line.key, copy: line.text, picture: hit?.after ?? '', ...(hit?.asset ? { asset: hit.asset } : {}), ...(hit?.seconds ? { seconds: hit.seconds } : {}) }
    })
    const saved = await saveStoryboard(project, rows, { note: input.note ?? `AI 第一版分镜（${rows.length} 镜）`, review: true })
    version = saved.version
  } else {
    const board = readStoryboard(project)
    const rows = (board?.rows ?? []).map((row) => {
      const id = row.scene ?? row.key
      const patch = byId.get(id)
      if (!patch) return row
      if (row.picture !== undefined) return { ...row, picture: patch.after }
      return { ...row, text: patch.after }
    })
    const saved = await saveStoryboard(project, rows, { note: input.note ?? `对话坞补丁（${byId.size} 处）`, review: true })
    version = saved.version
  }
  const downstream = affectedDownstream(stage)
  const affectedShots = affectedShotIds(project, stage, [...byId.keys()])
  const state = writeChatState(project, {
    selected: [],
    lastPatch: { stage, at: new Date().toISOString(), version, count: byId.size, downstream, affectedShots },
  })
  appendChatMessage(project, stage, {
    role: 'system',
    kind: 'patch-adopted',
    text: `已采用 ${byId.size} 处补丁（${version}）`,
    meta: { version, ids: [...byId.keys()], downstream, affectedShots },
  })
  project.recordHistory({ action: 'chat-patch', stage: STAGE_STATION[stage], version, note: `对话坞应用 ${byId.size} 处补丁` })
  project.save()
  const afterCopy = stage === 'script' ? readCopy(project) : null
  return {
    stage,
    version,
    applied: preview.results,
    downstream,
    affectedShots,
    state,
    copy: afterCopy ? { metrics: afterCopy.metrics, problems: afterCopy.problems } : null,
  }
}

const HISTORY_DIR = 'chat'

/** 追加一条对话消息（项目+阶段，chat/<stage>.jsonl，刷新/重启后仍在）。 */
export function appendChatMessage(project, stage, message) {
  const value = assertStage(stage)
  const dir = join(project.dir, HISTORY_DIR)
  if (!existsSync(dir)) fsMkdirSync(dir, { recursive: true })
  const line = JSON.stringify({ id: message.id ?? `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), ...message })
  fsAppendFileSync(join(dir, `${value}.jsonl`), line + '\n', 'utf8')
  return JSON.parse(line)
}

/** 读某阶段全部对话消息（按写入顺序）。 */
export function readChatHistory(project, stage) {
  const value = assertStage(stage)
  const file = join(project.dir, HISTORY_DIR, `${value}.jsonl`)
  if (!existsSync(file)) return []
  return fsReadFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line)
      } catch {
        return null
      }
    })
    .filter(Boolean)
}

/** 关卡说明：只给人看/给 context 用，不在后端动作里提供「通过」。 */
export function describeGates(project) {
  const state = stageStates(project)
  return CHAT_STAGES.map((stage) => ({
    stage,
    station: STAGE_STATION[stage],
    status: state[stage]?.status ?? 'open',
    passed: gates(project)[stage] === true,
  }))
}

void existsSync
void listStations

/**
 * 对话坞多轮记忆（开哥 12-10：「这个对话就不能复用做成一个就像是真实的 dsh 对话吗」）。
 * 把同一阶段最近几轮对话还原成 user/assistant 交替的消息，放在本轮请求之前；
 * 本轮的「当前稿 / 选题卡」仍由 buildChatPrompt 现取，旧稿以本轮为准。
 * - 本轮用户消息发送前已落盘：末尾那条与本轮要求相同的 user 消息去掉，避免重复。
 * - 「已采用」系统记录并到下一条 user 消息前，让模型知道哪版落到了画布。
 * - 被停止/没回的 user 消息与下一条 user 合并（保持严格交替）。
 */
export function buildChatHistoryMessages(project, stage, requirement = '', options = {}) {
  const maxTurns = options.maxTurns ?? 8
  const maxChars = options.maxChars ?? 16000
  const perMessage = options.perMessage ?? 4000
  const all = readChatHistory(project, stage)
  const items = []
  let pendingNote = []
  for (const message of all) {
    const text = String(message?.text ?? '').trim()
    if (message?.role === 'system') {
      if (message.kind === 'patch-adopted' && text) pendingNote.push(`（开哥已把上一版采用到画布：${text}）`)
      continue
    }
    if (message?.role !== 'user' && message?.role !== 'assistant') continue
    if (text === '') continue
    const body = text.length > perMessage ? text.slice(0, perMessage) + '…（已截断）' : text
    if (message.role === 'user' && pendingNote.length) {
      items.push({ role: 'user', content: [...pendingNote, body].join('\n') })
      pendingNote = []
    } else {
      items.push({ role: message.role, content: body })
    }
  }
  const req = String(requirement ?? '').trim()
  const last = items[items.length - 1]
  if (last && last.role === 'user' && req && last.content.endsWith(req)) items.pop()
  // 合并相邻同角色
  const merged = []
  for (const item of items) {
    const prev = merged[merged.length - 1]
    if (prev && prev.role === item.role) prev.content += '\n\n' + item.content
    else merged.push({ ...item })
  }
  // 只留最近 maxTurns 轮（一轮 = user+assistant），且总字数受限；必须以 user 开头、assistant 结尾
  let picked = merged.slice(-maxTurns * 2)
  while (picked.length && picked[0].role !== 'user') picked.shift()
  while (picked.length && picked[picked.length - 1].role !== 'assistant') picked.pop()
  let total = picked.reduce((sum, m) => sum + m.content.length, 0)
  while (picked.length > 2 && total > maxChars) {
    total -= picked[0].content.length + picked[1].content.length
    picked = picked.slice(2)
  }
  const note = pendingNote.length ? pendingNote.join('\n') : ''
  return { messages: picked, note }
}
