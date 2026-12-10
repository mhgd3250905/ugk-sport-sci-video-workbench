import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService } from '../host/service.js'
import { installDshChat } from '../host/chat-bridge.js'
import { core } from '../host/core.js'

const logger = { info() {}, warn() {}, error() {} }
const title = 'EP.996 对话·口播'
const storyboardTitle = 'EP.996 对话·分镜'
const skillText = readFileSync(new URL('../skills/copy.md', import.meta.url), 'utf8')
const original = [
  { key: 'hook', text: '旧稿开场。', silent: null, rate: '-5%' },
  { key: 'tag', text: '', silent: 1 },
]

async function setup(t, { native = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'vwb-session-copy-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const projectsRoot = join(root, 'projects')
  const cacheRoot = join(root, 'cache')
  mkdirSync(projectsRoot); mkdirSync(cacheRoot)
  const service = createService({ config: { projectsRoot, cacheRoot }, logger })
  const { project: { slug } } = await service.createProject({ title: '会话稿测试', episode: 'EP.996', fromTemplate: false })
  const other = await service.createProject({ title: '相同期号的另一项目', episode: 'EP.996', fromTemplate: false })
  const dir = join(projectsRoot, slug)
  const { version } = await core.saveCopyVersion(core.Project.load(dir), original, { note: '原稿', review: true })
  mkdirSync(join(dir, 'chat'), { recursive: true })
  writeFileSync(join(dir, 'chat', 'dsh-sessions.json'), JSON.stringify({
    script: { sessionId: 's-script', title }, storyboard: { sessionId: 's-storyboard', title: storyboardTitle },
  }))

  const state = { title, group: '视频工作台', members: ['s-script', 's-storyboard'], events: [], history: [] }
  const listeners = new Map()
  const registrations = new Map()
  const lookups = []
  const makeAgent = (id) => {
    const agent = { id, session: { ownEvents: () => state.events, deriveMessages: () => state.history } }
    agent.ctx = { get: (name) => name === 'skills' && native ? { register: (skill) => {
      registrations.set(agent, skill)
      return () => registrations.delete(agent)
    } } : undefined }
    return agent
  }
  const agent = makeAgent('s-script')
  const storyboard = makeAgent('s-storyboard')
  const tools = new Map()
  let prompt
  const services = {
    tools: { register: (def, options) => { tools.set(def.name, { ...def, ...options }); return () => tools.delete(def.name) } },
    workspaceRegistry: { list: () => [{ title: state.group, sessionIds: state.members }] },
    sessionTitle: { get: (session) => ({ title: session === storyboard.session ? storyboardTitle : state.title }) },
    systemPrompt: { context: (entry) => { prompt = entry.text; return () => {} } },
    ...(native ? { skills: { register: () => () => {}, get: async (name, view) => {
      lookups.push([name, view])
      return registrations.get(view.scope)
    } } } : {}),
  }
  t.after(installDshChat({
    get: (name) => services[name],
    on: (name, fn) => { listeners.set(name, fn); return () => listeners.delete(name) },
  }, { service, logger }))
  const ask = (text, seq = 2, source = 'user') => {
    state.events = [
      { type: 'turn/start', seq, data: { turn: seq } },
      { type: 'user/message', seq: seq + 1, data: { source: { kind: source }, content: [{ type: 'text', text }] } },
      { type: 'user/message', seq: seq + 2, data: { source: { kind: 'runtime-context' }, content: [{ type: 'text', text: 'runtime context' }] } },
    ]
  }
  return { state, dir, slug, otherSlug: other.project.slug, service, agent, storyboard, tools, prompt, ask, version, listeners, registrations, lookups }
}

test('无宿主 skill 接口时按阶段注入：只在绑定的口播会话注入 copy.md', async (t) => {
  const { agent, storyboard, dir, otherSlug, service, slug, state, tools, prompt, version } = await setup(t)
  const save = tools.get('vwb_save_copy')
  service.getChat(otherSlug, { stage: 'script' })
  assert.equal(save.when({ agent }), true)
  assert.equal(tools.get('vwb_patch_apply').when({ agent }), false)
  const text = prompt({ agent })
  for (const piece of [`项目 slug：${slug}；`, dir, `当前版本：${version}`, 'zh.json', 'key, text, silent', skillText]) assert.ok(text.includes(piece), piece)
  assert.ok(!text.includes(otherSlug))
  // 口播会话不再注入 vwb-patch 说明（存稿走 vwb_save_copy，不甩补丁 JSON）
  assert.doesNotMatch(text, /vwb-patch/, '口播会话注入文本不应含 vwb-patch')
  assert.match(prompt({ agent: storyboard }), /当前阶段：storyboard/)
  assert.doesNotMatch(prompt({ agent: storyboard }), /# 口播改稿/)
  // 其他阶段（分镜）仍保留 vwb-patch 说明
  assert.match(prompt({ agent: storyboard }), /vwb-patch/, '分镜会话仍应含 vwb-patch 说明')
  assert.equal(save.when({ agent: storyboard }), false)
  await assert.rejects(save.execute({ lines: original }, { agent: storyboard }), /仅限/)
  for (const change of [{ group: '未分组' }, { title: 'EP.996 对话·分镜' }, { members: ['s-other'] }]) {
    Object.assign(state, { title, group: '视频工作台', members: ['s-script'] }, change)
    assert.equal(save.when({ agent }), false)
    assert.doesNotMatch(prompt({ agent }), /# 口播改稿/)
    await assert.rejects(save.execute({ lines: original }, { agent }), /仅限/)
  }
  state.members = ['s-other']
  const unrelated = { id: 's-other', session: agent.session }
  assert.equal(save.when({ agent: unrelated }), false, '同名同组但未绑定的会话不可写')
})

test('原生 Skill 按会话注册并自动加载，其他阶段没有 copy.md', async (t) => {
  const { agent, storyboard, state, dir, prompt, listeners, registrations, lookups } = await setup(t, { native: true })
  assert.doesNotMatch(prompt({ agent }), /# 口播改稿/, '原生路径不再重复注入正文')
  const preStep = listeners.get('agent/pre-step')
  const signal = new AbortController().signal
  const prepared = { kind: 'enter', messages: [], startsRequestSeries: true }
  const next = async () => prepared
  const result = await preStep({ agent, signal }, next)
  assert.equal(registrations.get(agent).name, 'vwb-stage-copy')
  assert.equal(registrations.has(storyboard), false)
  assert.deepEqual(lookups, [['vwb-stage-copy', { scope: agent, cwd: dir, signal }]])
  assert.equal(result.startsRequestSeries, true)
  assert.deepEqual(result.messages[0].source, { kind: 'skill-invocation', name: 'vwb-stage-copy', form: 'instructions' })
  assert.equal(result.messages[0].content[0].text, skillText)
  state.history = result.messages
  assert.equal(await preStep({ agent, signal }, next), prepared, '已在上下文的同一正文不重复加入')
  assert.match(prompt({ agent: storyboard }), /当前阶段：storyboard/)
  assert.equal(await preStep({ agent: storyboard, signal }, next), prepared)
  assert.equal(lookups.length, 1)
})

test('技能判断意图：没有固定短语也能存，旧稿不覆盖且不通过关卡', async (t) => {
  const { agent, dir, slug, service, tools, ask, state, prompt, version } = await setup(t)
  const save = tools.get('vwb_save_copy').execute
  const exec = { agent, signal: new AbortController().signal }
  const revised = [{ key: 'hook', text: '新版文案。', silent: null }, original[1]]
  const oldFile = join(dir, 'stages', 'copy', version, 'lines', 'zh.json')
  const oldData = readFileSync(oldFile, 'utf8')
  ask('这就挺好，照这个来。')
  state.events.push({ type: 'turn/end', seq: 6 })
  await assert.rejects(save({ lines: revised }, exec), /只能在当前口播会话轮次内存稿/)
  ask('这就挺好，照这个来。')
  await assert.rejects(save({ lines: [revised[0]] }, exec), /缺少原稿句：tag/)
  assert.equal(service.getCopy(slug).copy.version, version)

  const firstSave = save({ lines: revised, note: '缩短开场' }, exec)
  await assert.rejects(save({ lines: revised }, exec), /本轮已存稿或正在保存/)
  const first = await firstSave
  const next = (id) => `v${String(Number(id.slice(1)) + 1).padStart(3, '0')}`
  const after = service.getCopy(slug)
  assert.equal(first.version, next(version))
  assert.equal(first.chars, after.copy.metrics.chars)
  assert.equal(first.estimatedSeconds, after.copy.metrics.estimatedSeconds)
  assert.equal(first.overBudget, false)
  assert.equal(after.copy.lines[0].rate, '-5%')
  assert.equal(after.versions[0].note, 'DSH 会话改稿：缩短开场')
  assert.equal(core.Project.load(dir).stage('copy').state, 'needs_review')
  assert.equal(core.gates(core.Project.load(dir)).script, false)
  assert.ok(prompt({ agent }).includes(`当前版本：${first.version}`), '同一会话注入会读最新版本')
  await assert.rejects(save({ lines: revised }, exec), /本轮已存稿或正在保存/)

  ask('更新一版', 20)
  const long = '字'.repeat(2500)
  const second = await save({ lines: [{ ...revised[0], text: long }, revised[1]] }, exec)
  assert.equal(second.version, next(first.version))
  assert.equal(second.overBudget, true)
  const versions = service.getCopy(slug)
  assert.equal(versions.versions[0].note, 'DSH 会话改稿')
  assert.equal(versions.copy.lines[0].text, long)
  assert.equal(readFileSync(oldFile, 'utf8'), oldData)
  assert.equal(core.readCopyVersion(core.Project.load(dir), first.version).lines[0].text, revised[0].text)
})
