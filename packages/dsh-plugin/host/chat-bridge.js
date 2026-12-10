/**
 * UI v2 · DSH 对话集成（P1）：把工作台的阶段技能 / 项目上下文 / refs 工具接进 DSH 会话。
 *
 * 契约（已核 d.ts，见 docs/UI-V2-P0.md §6）：
 *  - `ctx.skills.register({name, description, content, invocation})`
 *  - `ctx.systemPrompt.context({name, order, text: () => string})`
 *  - `ctx.tools.register({name, description, parameters, output:{schema, render}, execute})`
 *
 * 原则：
 *  - 阶段技能原文来自 `packages/core/prompts/skills/*.md`，不改写；
 *  - systemPrompt 只注入「项目/阶段/关卡/选中 id」，不塞整份 refs；
 *  - 工具层**不提供「通过关卡」**，关卡只认界面按钮与 /vwb 命令；
 *  - 所有注册都容错（DSH 版本缺服务时安静降级，不影响插件其他功能）。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { copySessionDraft, registerScriptSessionTool, scriptSessionDraft } from './script-session.js'
import { installStageSessionSkills, readStageSessionSkill, stageSessionBinding, stageSessionContext } from './stage-session.js'

const STAGES = ['topic', 'script', 'storyboard', 'preview', 'produce']

const SKILL_LABEL = {
  topic: 'vwb-topic',
  script: 'vwb-script',
  storyboard: 'vwb-storyboard',
  preview: 'vwb-preview',
  produce: 'vwb-produce',
}

const SKILL_DESCRIPTION = {
  topic: '工作台·选题：把题目写成受众/论点/钩子/结构/App 的选题卡（人确认定题）',
  script: '工作台·口播稿：按选题卡写逐句口播（key 固定、| 字幕、^ 画面拍）',
  storyboard: '工作台·分镜：把口播逐句变成画面（素材/机位/事件），标新做素材',
  preview: '工作台·分镜预览：逐镜检查关键帧/样帧/字幕/口播，通过后进后段',
  produce: '工作台·出片：配音→时间线→画面→渲染→混音→QC→归档',
}

function skillsDir() {
  return resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..', 'core', 'prompts', 'skills')
}

function readSkillBody(stage) {
  const file = join(skillsDir(), `${stage}.md`)
  return existsSync(file) ? readFileSync(file, 'utf8') : ''
}

function safe(register, logger, label) {
  try {
    return register()
  } catch (error) {
    logger?.warn?.(`video-workbench: ${label} 注册失败（忽略）：${error instanceof Error ? error.message : error}`)
    return null
  }
}

/** 注入 systemPrompt 的项目上下文（只给状态，不给 refs 全文）。 */
export function buildStageContext(service) {
  let active = null
  try {
    active = service?.activeChat?.() ?? null
  } catch {
    active = null
  }
  if (!active) return ''
  const { slug, episode, title, stage, selection, gates } = active
  const lines = [
    '【工作台当前项目】',
    `- 项目：${slug}${episode ? `（${episode}）` : ''}${title ? ` ${title}` : ''}`,
    `- 当前阶段：${stage ?? 'script'}`,
    `- 选中 id：${Array.isArray(selection) && selection.length ? selection.join('、') : '无'}`,
    `- 关卡：定题=${gates?.topic ? '已过' : '未过'} 口播定稿=${gates?.script ? '已过' : '未过'} 分镜定稿=${gates?.storyboard ? '已过' : '未过'} 预览通过=${gates?.preview ? '已过' : '未过'} 成片通过=${gates?.film ? '已过' : '未过'}`,
    '- 规则：只改「选中 id」；改前/改后回 ```vwb-patch；关卡由人点按钮，AI 不要代为通过。',
  ]
  return lines.join('\n')
}

/** refs 工具返回：{ stage, project, items, selection }。 */
function refsValue(service, args) {
  const active = service?.activeChat?.() ?? null
  const slug = String(args?.project ?? active?.slug ?? '')
  const stage = String(args?.stage ?? active?.stage ?? 'script')
  if (!slug) throw new Error('没有活动项目：先在界面打开一期项目（或传 project slug）')
  const refs = service.chatRefs(slug, stage)
  return {
    stage,
    project: refs.refs?.project ?? null,
    items: refs.refs?.items ?? [],
    selection: refs.selection ?? [],
    gates: refs.gates ?? null,
  }
}

/** patch 工具返回：校验+应用结果（服务端唯一权威）。 */
async function patchValue(service, args) {
  const active = service?.activeChat?.() ?? null
  const slug = String(args?.project ?? active?.slug ?? '')
  if (!slug) throw new Error('没有活动项目：先在界面打开一期项目（或传 project slug）')
  return service.applyChatPatches(slug, {
    stage: args?.stage ?? active?.stage ?? 'script',
    patches: Array.isArray(args?.patches) ? args.patches : [],
    selected: Array.isArray(args?.selected) ? args.selected : undefined,
    note: args?.note,
  })
}

const TOOL_OUTPUT = {
  type: 'object',
  additionalProperties: true,
}

function textBlocks(value) {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
}

/** `/vwb` 命令（切阶段/看状态；**不通过关卡**——关卡只认界面按钮）。 */
export async function handleVwbCommand(service, rawInput) {
  const text = String(rawInput ?? '').trim()
  const [sub = '', ...rest] = text.split(/\s+/)
  try {
    if (sub === 'open') {
      const slug = rest[0]
      if (!slug) return { kind: 'error', text: '用法：/vwb open <项目 slug>' }
      const chat = service.getChat(slug, {})
      return { kind: 'success', text: `已打开 ${slug}（阶段 ${chat.stage}；关卡 ${JSON.stringify(chat.gates)}）` }
    }
    if (sub === 'stage') {
      const stage = rest[0]
      const active = service.activeChat?.()
      if (!active) return { kind: 'error', text: '还没有活动项目：先 /vwb open <slug>' }
      const chat = service.setChatState(active.slug, { stage })
      return { kind: 'success', text: `已切到阶段 ${chat.state.stage}（项目 ${active.slug}）` }
    }
    if (sub === 'refs') {
      const active = service.activeChat?.()
      if (!active) return { kind: 'error', text: '还没有活动项目：先 /vwb open <slug>' }
      const refs = service.chatRefs(active.slug, active.stage)
      return { kind: 'success', text: `阶段 ${active.stage}：${refs.refs.items.length} 项（${refs.refs.items.map((item) => item.id).slice(0, 12).join('、')}）` }
    }
    if (sub === 'gates') {
      const active = service.activeChat?.()
      if (!active) return { kind: 'error', text: '还没有活动项目：先 /vwb open <slug>' }
      return { kind: 'success', text: `关卡：${JSON.stringify(active.gates)}（只能由开哥在界面点按钮）` }
    }
    if (['pass', 'approve', '通过'].includes(sub)) {
      return { kind: 'error', text: '关卡不能由命令/AI 通过：只能在界面点「通过」（Hark 约定）' }
    }
    return { kind: 'success', text: '用法：/vwb open <slug> | stage <topic|script|storyboard|preview|produce> | refs | gates（关卡只认界面按钮）' }
  } catch (error) {
    return { kind: 'error', text: `vwb 命令失败：${error instanceof Error ? error.message : error}` }
  }
}

/**
 * 安装 DSH 对话集成。返回 disposer 列表（由 ctx.effect 调用方收集）。
 *
 * @param {object} ctx cordis Context
 * @param {{service: any, logger?: Console}} deps
 */
export function installDshChat(ctx, { service, logger = console } = {}) {
  const disposers = []

  // 1) 阶段技能（原文）
  const skills = ctx.get?.('skills')
  if (skills?.register) {
    for (const stage of STAGES) {
      const content = readSkillBody(stage)
      if (!content) continue
      const disposer = safe(
        () =>
          skills.register({
            name: SKILL_LABEL[stage],
            description: SKILL_DESCRIPTION[stage],
            source: 'runtime',
            content,
            invocation: { modelInvocable: true, userInvocable: true },
          }),
        logger,
        `skill ${SKILL_LABEL[stage]}`,
      )
      if (disposer) disposers.push(disposer)
    }
  } else {
    logger?.info?.('video-workbench: 宿主没有 skills 服务，阶段技能不注册。')
  }

  // 2) 阶段会话技能和口播存稿，不使用界面当前项目。
  const nativeStageSkills = safe(() => installStageSessionSkills(ctx, service, logger), logger, '阶段会话技能')
  if (nativeStageSkills) disposers.push(() => nativeStageSkills.dispose())
  const tools = ctx.get?.('tools')
  const saveTool = tools?.register && safe(() => registerScriptSessionTool(ctx, tools, service), logger, 'tool vwb_save_copy')
  if (saveTool) disposers.push(saveTool)
  const draftOf = (agent) => saveTool ? copySessionDraft(ctx, service, agent) : null
  const boundOf = (agent) => saveTool ? scriptSessionDraft(ctx, service, agent) : null
  const systemPrompt = ctx.get?.('systemPrompt')
  if (systemPrompt?.context) {
    const disposer = safe(
      () =>
        systemPrompt.context({
          name: 'vwb-active-stage',
          order: 950,
          text: ({ agent } = {}) => {
            const binding = stageSessionBinding(ctx, service, agent)
            if (!binding) return buildStageContext(service)
            const fallback = nativeStageSkills?.available(agent) ? '' : readStageSessionSkill(binding.stageId)
            return stageSessionContext(binding, fallback)
          },
        }),
      logger,
      'systemPrompt.context',
    )
    if (disposer) disposers.push(disposer)
  } else {
    logger?.info?.('video-workbench: 宿主没有 systemPrompt 服务，项目上下文不注入。')
  }

  // 3) refs / patch（不给「通过关卡」）
  if (tools?.register) {
    const refsTool = safe(
      () =>
        tools.register({
          name: 'vwb_refs',
          description: '读取工作台当前阶段的可编辑 refs（口播句/分镜镜；id 是原 key），用于按 @id 生成补丁。',
          parameters: {
            type: 'object',
            properties: {
              project: { type: 'string', description: '项目 slug（省略用界面当前项目）' },
              stage: { type: 'string', enum: STAGES },
            },
            additionalProperties: false,
          },
          output: { schema: TOOL_OUTPUT, render: (_args, value) => textBlocks(value) },
          execute: (args) => Promise.resolve(refsValue(service, args)),
        }),
      logger,
      'tool vwb_refs',
    )
    if (refsTool) disposers.push(refsTool)

    const patchTool = safe(
      () =>
        tools.register({
          name: 'vwb_patch_apply',
          description: '应用 ```vwb-patch 补丁：服务端校验 id/before/选中范围后生成新版本，返回受影响下游。关卡不在此工具。',
          parameters: {
            type: 'object',
            properties: {
              project: { type: 'string', description: '项目 slug（省略用界面当前项目）' },
              stage: { type: 'string', enum: ['script', 'storyboard', 'preview'] },
              selected: { type: 'array', items: { type: 'string' }, description: '允许修改的 id 列表' },
              note: { type: 'string' },
              patches: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    before: { type: 'string' },
                    after: { type: 'string' },
                    why: { type: 'string' },
                  },
                  required: ['id', 'before', 'after'],
                  additionalProperties: false,
                },
              },
            },
            required: ['patches'],
            additionalProperties: false,
          },
          output: { schema: TOOL_OUTPUT, render: (_args, value) => textBlocks(value) },
          execute: (args, exec) => {
            if (draftOf(exec?.agent)) throw new Error('口播会话按技能用 vwb_save_copy 保存；可将补丁作为文字建议。')
            if (boundOf(exec?.agent) && (args?.stage ?? 'script') === 'script') throw new Error('口播改稿用 vwb_save_copy 存整份稿，不走补丁。')
            return patchValue(service, args)
          },
        }, { when: ({ agent }) => !draftOf(agent) }),
      logger,
      'tool vwb_patch_apply',
    )
    if (patchTool) disposers.push(patchTool)
  } else {
    logger?.info?.('video-workbench: 宿主没有 tools 服务，vwb_refs/vwb_patch_apply 不注册。')
  }

  // 4) /vwb 命令（切阶段/看状态；不通过关卡）
  // 插件 index.js 已 export inject=['commands']，apply 时 commands 必然就绪；真机实测 ctx.inject 在插件里不触发。
  const commands = ctx.commands ?? ctx.get?.('commands')
  if (commands?.register) {
    const disposer = safe(
      () =>
        commands.register({
          definitionId: 'video-workbench/vwb',
          name: 'vwb',
          description: '工作台：open <slug> / stage <阶段> / refs / gates（关卡只能界面按钮）',
          input: { hint: '[open <slug>|stage <阶段>|refs|gates]' },
          handler: (invocation) => handleVwbCommand(service, invocation?.rawInput ?? ''),
        }),
      logger,
      'command /vwb',
    )
    if (disposer) disposers.push(disposer)
  }

  return () => {
    for (const dispose of disposers.reverse()) {
      try {
        dispose()
      } catch {
        /* ignore */
      }
    }
  }
}
