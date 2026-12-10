import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { FINAL_WORKSPACE_TITLE } from './final-agent.js'

/** 会话身份取实时标题、DSH 分组和项目持久映射，不依赖当前画布。 */
export function stageSessionBinding(ctx, service, agent) {
  if (!agent?.session || !agent.id) return null
  try {
    const title = ctx.get?.('sessionTitle')?.get?.(agent.session)?.title
    if (!/^EP\.\d+ 对话·\S+$/iu.test(title ?? '')) return null
    const groups = ctx.get?.('workspaceRegistry')?.list?.() ?? []
    if (!groups.some((group) => group.title === FINAL_WORKSPACE_TITLE && group.sessionIds.includes(agent.id))) return null
    return service.stageSessionDraft?.(agent.id, title) ?? null
  } catch {
    return null
  }
}

export function readStageSessionSkill(stageId) {
  if (!/^[a-z][a-z0-9-]*$/u.test(stageId ?? '')) return ''
  try {
    return readFileSync(new URL(`../skills/${stageId}.md`, import.meta.url), 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return ''
    throw error
  }
}

export function stageSessionContext(binding, skillText = '') {
  const lines = [
    '【视频工作台 · 阶段会话】',
    `项目 slug：${binding.slug}；项目目录：${binding.dir}`,
    `当前阶段：${binding.stageId}；当前版本：${binding.version ?? '无'}`,
  ]
  const STAGE_CN = { brief: '选题', copy: '口播', storyboard: '分镜' }
  lines.push(`本会话优先管「${STAGE_CN[binding.stageId] ?? binding.stageId}」，但开哥在这里聊别的阶段也直接接，不要让他换会话。切到别的阶段时先说一句现在改的是哪一步，需要那一步的规则就用 Skill 加载 vwb-topic / vwb-script / vwb-storyboard。`)
  lines.push(`当前口播稿 lines.json：${binding.file ?? '暂无'}（每轮以磁盘为准）`)
  lines.push('口播是按播出顺序排列的 {key, text, silent} 数组，silent 为静音秒数或 null，保留已有逐句 rate/pitch。改口播在开哥确认后用 vwb_save_copy 存整份稿（同轮只存一次），不用 vwb-patch。')
  lines.push('选题卡用 ```vwb-card JSON 代码块展示（字段 title、audience、hook、claim、style、app、assets、questions，没有 structure）；只有开哥能定题。')
  lines.push('分镜改动可用 ```vwb-patch 代码块展示，结构为 {"patches":[{"id":"原 key","before":"原文","after":"改法","why":"理由"}]}；这只是建议，不是存稿或通过关卡。')
  if (skillText) lines.push('', skillText)
  return lines.join('\n')
}

function scopedSkills(agent) {
  try {
    return agent?.ctx?.get?.('skills')
  } catch {
    return null
  }
}

/** Native path: register the Markdown in the Agent scope, then load it into that Agent's admitted history. */
export function installStageSessionSkills(ctx, service, logger) {
  const skills = ctx.get?.('skills')
  if (!skills?.get || !skills.register || !ctx.on) return null
  const registrations = new Map()
  const remove = (agent) => {
    registrations.get(agent)?.dispose()
    registrations.delete(agent)
  }
  const detach = ctx.on('agent/disposed', ({ agent }) => registrations.delete(agent))
  const stop = ctx.on('agent/pre-step', async ({ agent, signal }, next) => {
    const decision = await next()
    if (decision.kind !== 'enter') return decision
    const registry = scopedSkills(agent)
    if (!registry?.register) return decision
    try {
      const binding = stageSessionBinding(ctx, service, agent)
      const content = binding ? readStageSessionSkill(binding.stageId) : ''
      if (!content.trim()) {
        remove(agent)
        return decision
      }
      const name = `vwb-stage-${binding.stageId}`
      const current = registrations.get(agent)
      if (current?.name !== name || current.content !== content) {
        remove(agent)
        const dispose = registry.register({ name, description: `视频工作台 · ${binding.stageId} 阶段会话`, source: 'runtime', content, invocation: { modelInvocable: true, userInvocable: false } })
        registrations.set(agent, { name, content, dispose })
      }
      // Check the current model surface, not just process memory, so compaction/resume can reload the rule.
      const previous = agent.session.deriveMessages?.().findLast((message) => message.source?.kind === 'skill-invocation' && message.source.name === name)
      if (previous?.content?.[0]?.text === content) return decision
      const skill = await skills.get(name, { scope: agent, cwd: binding.dir, signal })
      signal?.throwIfAborted()
      if (skill?.content !== content) return decision
      const instruction = { id: randomUUID(), role: 'user', source: { kind: 'skill-invocation', name, form: 'instructions' }, content: [{ type: 'text', text: skill.content }] }
      return { ...decision, messages: [...decision.messages, instruction] }
    } catch (error) {
      if (signal?.aborted) throw error
      logger?.warn?.(`video-workbench: 阶段会话技能加载失败：${error?.message ?? error}`)
      return decision
    }
  })
  return {
    available: (agent) => Boolean(scopedSkills(agent)?.register),
    dispose() {
      stop?.()
      detach?.()
      for (const agent of registrations.keys()) remove(agent)
    },
  }
}
