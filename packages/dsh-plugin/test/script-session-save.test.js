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
const original = [
  { key: 'hook', text: '旧稿开场。', silent: null, rate: '-5%' },
  { key: 'tag', text: '', silent: 1 },
]

async function setup(t) {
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
  writeFileSync(join(dir, 'chat', 'dsh-sessions.json'), JSON.stringify({ script: { sessionId: 's-script', title } }))

  const state = { title, group: '视频工作台', members: ['s-script'], events: [] }
  const agent = { id: 's-script', session: { ownEvents: () => state.events } }
  const tools = new Map()
  let prompt
  const services = {
    tools: { register: (def, options) => { tools.set(def.name, { ...def, ...options }); return () => tools.delete(def.name) } },
    workspaceRegistry: { list: () => [{ title: state.group, sessionIds: state.members }] },
    sessionTitle: { get: () => ({ title: state.title }) },
    systemPrompt: { context: (entry) => { prompt = entry.text; return () => {} } },
  }
  t.after(installDshChat({ get: (name) => services[name] }, { service, logger }))
  const ask = (text, seq = 2, source = 'user') => {
    state.events = [
      { type: 'turn/start', seq, data: { turn: seq } },
      { type: 'user/message', seq: seq + 1, data: { source: { kind: source }, content: [{ type: 'text', text }] } },
      { type: 'user/message', seq: seq + 2, data: { source: { kind: 'runtime-context' }, content: [{ type: 'text', text: 'runtime context' }] } },
    ]
  }
  return { state, dir, slug, otherSlug: other.project.slug, service, agent, tools, prompt, ask, version }
}

test('口播注入绑定实际分组、标题与项目映射，不跟随界面当前项目', async (t) => {
  const { agent, dir, otherSlug, service, slug, state, tools, prompt, version } = await setup(t)
  const save = tools.get('vwb_save_copy')
  service.getChat(otherSlug, { stage: 'script' })
  assert.equal(save.when({ agent }), true)
  assert.equal(tools.get('vwb_patch_apply').when({ agent }), false)
  const text = prompt({ agent })
  for (const piece of [`项目 slug：${slug}；`, dir, `当前文案版本：${version}`, 'zh.json', 'key, text, silent', '更新一版', '整份完整稿', '不得批准']) assert.ok(text.includes(piece), piece)
  assert.ok(!text.includes(otherSlug))
  for (const change of [{ group: '未分组' }, { title: 'EP.996 对话·分镜' }, { members: ['s-other'] }]) {
    Object.assign(state, { title, group: '视频工作台', members: ['s-script'] }, change)
    assert.equal(save.when({ agent }), false)
    assert.doesNotMatch(prompt({ agent }), /口播会话改稿/)
    await assert.rejects(save.execute({ lines: original }, { agent }), /仅限/)
  }
  state.members = ['s-other']
  const unrelated = { id: 's-other', session: agent.session }
  assert.equal(save.when({ agent: unrelated }), false, '同名同组但未绑定的会话不可写')
})

test('存稿短语可以出现在自然句里，旧坞包装和同分句否定分别处理', async (t) => {
  const { agent, ask, tools } = await setup(t)
  const save = tools.get('vwb_save_copy').execute
  const exec = { agent, signal: new AbortController().signal }
  const yes = ['我说的是 更新一版', '好，更新一版吧', '这版不错，保存这版', '要求：帮我更新个版本\n\n（本条只用文字回复，不调工具。）', '先别改分镜，存成新版', '更新这版', '存一版', '存这版', '保存一版', '另存一版']
  for (const [index, text] of yes.entries()) {
    ask(text, 10 + index * 5)
    assert.ok((await save({ lines: original }, exec)).version, text)
  }
  for (const text of ['不要更新一版', '先别存一版', '我还没说存一版', '【本轮格式】\n\n当前稿：更新一版\n\n要求：先聊聊\n\n（本条只用文字回复，不调工具。）']) {
    ask(text, 40)
    await assert.rejects(save({ lines: original }, exec), /没看到存稿要求/)
  }
})

test('只有明确存稿才走 core 新版本，旧稿不覆盖且不通过关卡', async (t) => {
  const { agent, dir, slug, service, tools, ask, state, prompt, version } = await setup(t)
  const save = tools.get('vwb_save_copy').execute
  const exec = { agent, signal: new AbortController().signal }
  const revised = [{ key: 'hook', text: '新版文案。', silent: null }, original[1]]
  const oldFile = join(dir, 'stages', 'copy', version, 'lines', 'zh.json')
  const oldData = readFileSync(oldFile, 'utf8')
  for (const msg of ['先聊聊', '先不要保存这版', '如果我说「更新一版」怎么办？']) {
    ask(msg)
    await assert.rejects(save({ lines: revised }, exec), /没看到存稿要求/)
  }
  ask('更新一版', 5, 'schedule')
  await assert.rejects(save({ lines: revised }, exec), /没看到存稿要求/)
  ask('更新一版')
  state.events.push({ type: 'turn/end', seq: 6 })
  await assert.rejects(save({ lines: revised }, exec), /没看到存稿要求/)
  ask('请保存这版。')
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
  assert.ok(prompt({ agent }).includes(`当前文案版本：${first.version}`), '同一会话注入会读最新版本')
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
