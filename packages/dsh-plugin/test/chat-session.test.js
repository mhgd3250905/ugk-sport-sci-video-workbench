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

test('对话坞首轮和后续都只标来源，不强制补丁；确认写盘后回新版号', async () => {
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
      const mapping = service.stageSessionDraft('s-1', args.title)
      assert.equal(mapping?.slug, project.slug, '第一条 prompt 投递前就有口播映射')
      assert.equal(mapping.stageId, 'copy')
      count++
      return { sessionId: 's-1' }
    },
    async send(args) {
      calls.push(['send', args])
      if (args.text === '〔来自工作台对话坞〕\n这版可以了，我去看看。') {
        // 模拟会话 AI 按技能决定存稿；服务端不解读这段话。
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
  assert.equal(calls[0][1].prompt, '〔来自工作台对话坞〕\n写第一版')
  assert.equal(calls[0][1].rawPrompt, true)
  assert.equal(r1.savedCopyVersion, undefined)
  const r2 = await service.runChatAi(project.slug, { stage: 'script', requirement: '再短一点' })
  assert.equal(r2.text, '回复2')
  assert.equal(calls[1][0], 'send')
  assert.equal(calls[1][1].sessionId, 's-1')
  assert.equal(calls[1][1].text, '〔来自工作台对话坞〕\n再短一点')
  assert.equal(r2.savedCopyVersion, undefined)
  const result = await service.runChatAi(project.slug, { stage: 'script', requirement: '这版可以了，我去看看。' })
  assert.equal(calls[2][1].text, '〔来自工作台对话坞〕\n这版可以了，我去看看。')
  assert.equal(result.savedCopyVersion, 'v001')
  assert.equal(service.getCopy(project.slug).copy.lines[0].text, '这是存好的新版。')
  const saved = JSON.parse(readFileSync(join(service.roots.projectsRoot, project.slug, 'chat', 'dsh-sessions.json'), 'utf8'))
  assert.equal(saved.script.sessionId, 's-1')
})

test('首次对话坞消息不被 DSH 建会话适配器再加标题', async () => {
  const controller = {
    create: async () => ({ sessionId: 's-new' }),
    rename: async ({ title }) => assert.equal(title, 'EP.993 对话·口播'),
    prompt: async ({ content }) => {
      assert.deepEqual(content, [{ type: 'text', text: '〔来自工作台对话坞〕\n这句怎么读？' }])
      return { accepted: true }
    },
  }
  const result = await createFinalAgent({ get: (key) => key === 'sessionController' ? controller : undefined })
    .start({ title: 'EP.993 对话·口播', rawPrompt: true, prompt: '〔来自工作台对话坞〕\n这句怎么读？' })
  assert.equal(result.sessionId, 's-new')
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
