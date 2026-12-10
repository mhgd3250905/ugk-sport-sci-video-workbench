/**
 * 对话坞复用 DSH 会话（开哥 12-10）：每项目每阶段一个会话，第二轮往同一会话里发。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService } from '../host/service.js'
import { countAssistantTexts, createFinalAgent } from '../host/final-agent.js'

test('对话坞走 DSH 会话：首轮建会话带技能，次轮复用同一会话', async () => {
  process.env.VWB_LLM_API_KEY = process.env.VWB_LLM_API_KEY || 'test'
  const root = mkdtempSync(join(tmpdir(), 'vwb-chatsess-'))
  mkdirSync(join(root, 'projects'), { recursive: true }); mkdirSync(join(root, 'cache'), { recursive: true })
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: { info() {}, warn() {}, error() {} } })
  const { project } = await service.createProject({ title: '会话测试', episode: 'EP.993', fromTemplate: false })
  const calls = []
  let count = 0
  service.setFinalAgent({
    label: 'fake', available: () => true,
    async start(args) {
      calls.push(['start', args])
      args.onCreated('s-1')
      const mapping = service.scriptSessionDraft('s-1', args.title)
      assert.equal(mapping?.slug, project.slug, '第一条 prompt 投递前就有口播映射')
      count++
      return { sessionId: 's-1' }
    },
    async send(args) {
      calls.push(['send', args])
      if (args.text === '更新一版') {
        await service.saveScriptSessionDraft(project.slug, [{ key: 'hook', text: '这是存好的新版。', silent: null }])
      }
      count++
      return true
    },
    async snapshot() { return { exists: true, state: 'idle', count, lastText: `回复${count}` } },
    async interrupt() { return true },
    async status() { return { state: 'idle' } },
  })
  const r1 = await service.runChatAi(project.slug, { stage: 'script', requirement: '写第一版' })
  assert.equal(r1.text, '回复1')
  assert.equal(calls[0][0], 'start')
  assert.match(calls[0][1].title, /EP\.993 对话·口播/)
  assert.match(calls[0][1].prompt, /对话坞/)
  const r2 = await service.runChatAi(project.slug, { stage: 'script', requirement: '再短一点，先别存一版' })
  assert.equal(r2.text, '回复2')
  assert.equal(calls[1][0], 'send')
  assert.equal(calls[1][1].sessionId, 's-1')
  assert.match(calls[1][1].text, /要求：再短一点/)
  assert.match(calls[1][1].text, /（本条只用文字回复，不调工具。）$/)
  assert.equal(r2.savedCopyVersion, undefined)
  const save = await service.runChatAi(project.slug, { stage: 'script', requirement: '更新一版' })
  assert.equal(calls[2][1].text, '更新一版')
  assert.equal(save.saveRequested, true)
  assert.equal(save.savedCopyVersion, 'v001')
  assert.equal(service.getCopy(project.slug).copy.lines[0].text, '这是存好的新版。')
  const noWrite = await service.runChatAi(project.slug, { stage: 'script', requirement: '我说的是 更新一版' })
  assert.equal(calls[3][1].text, '我说的是 更新一版')
  assert.equal(noWrite.saveRequested, true)
  assert.equal(noWrite.savedCopyVersion, undefined, '没有写盘时不把 AI 的普通回复当作存稿成功')
  const saved = JSON.parse(readFileSync(join(service.roots.projectsRoot, project.slug, 'chat', 'dsh-sessions.json'), 'utf8'))
  assert.equal(saved.script.sessionId, 's-1')
})

test('坞首次存稿新建会话：先绑定后原文投递，不加会话标题或补丁指令', async () => {
  process.env.VWB_LLM_API_KEY ||= 'test'
  const root = mkdtempSync(join(tmpdir(), 'vwb-chat-first-save-'))
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: { info() {}, warn() {}, error() {} } })
  const { project } = await service.createProject({ title: '首次存稿测试', episode: 'EP.992', fromTemplate: false })
  const submissions = []
  const controller = {
    create: async () => ({ sessionId: 'first-save' }),
    rename: async ({ title }) => assert.equal(title, 'EP.992 对话·口播'),
    async prompt({ sessionId, content }) {
      assert.equal(service.scriptSessionDraft(sessionId, 'EP.992 对话·口播')?.slug, project.slug)
      submissions.push(content[0].text)
      return { accepted: true }
    },
  }
  const host = {
    sessionController: controller,
    agents: { get: () => ({ status: 'idle' }) },
    sessionQuery: { readSurface: async () => ({ events: [{ type: 'assistant/message', data: { content: [{ type: 'text', text: '还没有可存的稿。' }] } }] }) },
  }
  service.setFinalAgent(createFinalAgent({ get: (name) => host[name] }))
  const result = await service.runChatAi(project.slug, { stage: 'script', requirement: '好，更新一版吧' })
  assert.deepEqual(submissions, ['好，更新一版吧'])
  assert.equal(result.saveRequested, true)
  assert.equal(result.savedCopyVersion, undefined)
})

test('countAssistantTexts 只数助手文字', () => {
  assert.equal(countAssistantTexts([{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }, { role: 'assistant', content: [{ type: 'text', text: 'c' }] }]), 2)
})

test('lastAssistantText 认 kind=assistant/message + payload.text，跳过 reasoning', async () => {
  const { lastAssistantText, countAssistantTexts, surfaceEvents } = await import('../host/final-agent.js')
  const events = [
    { seq: 10, kind: 'user/message', payload: { text: '要求：重做' } },
    { seq: 16, kind: 'assistant/message', payload: { reasoning: '想一想', text: '全稿按句重写' } },
    { seq: 18, kind: 'turn/end', payload: { kind: 'completed' } },
  ]
  assert.equal(lastAssistantText(events), '全稿按句重写')
  assert.equal(countAssistantTexts(events), 1)
  assert.equal(lastAssistantText([{ type: 'assistant/message', data: { content: [{ type: 'reasoning', text: 'x' }, { type: 'text', text: '正文' }] } }]), '正文')
  assert.equal(lastAssistantText([{ kind: 'assistant/message', payload: { reasoning: '只有思考' } }]), null)
  assert.deepEqual(surfaceEvents({ items: [1] }), [1])
})
