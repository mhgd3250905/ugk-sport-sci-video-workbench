/**
 * chat-bridge（UI v2 P1）测试：用假 ctx 验证 skills/systemPrompt/tools 注册形状与内容。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { installDshChat, buildStageContext } from '../host/chat-bridge.js'

function fakeCtx() {
  const captured = { skills: [], contexts: [], tools: [], commands: [] }
  const ctx = {
    inject(names, callback) { callback(ctx) },
    get(name) {
      if (name === 'skills') return { register: (skill) => { captured.skills.push(skill); return () => {} } }
      if (name === 'systemPrompt') return { context: (entry) => { captured.contexts.push(entry); return () => {} } }
      if (name === 'tools') return { register: (def) => { captured.tools.push(def); return () => {} } }
      if (name === 'commands') return { register: (def) => { captured.commands.push(def); return () => {} } }
      return undefined
    },
  }
  return { ctx, captured }
}

const fakeService = {
  activeChat() {
    return { slug: 'demo', episode: 'EP.99', title: '演示', stage: 'script', selection: ['hook'], gates: { topic: true, script: false, sample: false, film: false } }
  },
  chatRefs(slug, stage) {
    return { stage, refs: { project: { slug, episode: 'EP.99', title: '演示' }, items: [{ id: 'hook', text: 'x' }] }, selection: ['hook'], gates: {} }
  },
  async applyChatPatches(slug, body) {
    return { stage: body.stage, version: 'v002', downstream: ['S06-voice'], applied: body.patches }
  },
}

test('注册 5 个阶段技能（原文来自 prompts/skills）', () => {
  const { ctx, captured } = fakeCtx()
  installDshChat(ctx, { service: fakeService, logger: { info() {}, warn() {} } })
  const names = captured.skills.map((skill) => skill.name)
  assert.deepEqual(names, ['vwb-topic', 'vwb-script', 'vwb-storyboard', 'vwb-preview', 'vwb-produce'])
  for (const skill of captured.skills) {
    assert.ok(skill.content.length > 200, `${skill.name} 内容太短`)
    assert.deepEqual(skill.invocation, { modelInvocable: true, userInvocable: true })
  }
})

test('systemPrompt.context 只注入项目/阶段/关卡/选中 id', () => {
  const { ctx, captured } = fakeCtx()
  installDshChat(ctx, { service: fakeService, logger: { info() {}, warn() {} } })
  assert.equal(captured.contexts.length, 1)
  const entry = captured.contexts[0]
  assert.equal(entry.name, 'vwb-active-stage')
  const text = entry.text()
  assert.match(text, /demo/)
  assert.match(text, /当前阶段：script/)
  assert.match(text, /选中 id：hook/)
  assert.match(text, /关卡/)
  assert.doesNotMatch(text, /\{\"items\"/) // 不塞整份 refs
})

test('工具：vwb_refs 返回 refs；vwb_patch_apply 走服务端；没有「通过关卡」工具', async () => {
  const { ctx, captured } = fakeCtx()
  installDshChat(ctx, { service: fakeService, logger: { info() {}, warn() {} } })
  const names = captured.tools.map((tool) => tool.name).sort()
  assert.deepEqual(names, ['vwb_patch_apply', 'vwb_refs', 'vwb_save_copy'])
  const refsTool = captured.tools.find((tool) => tool.name === 'vwb_refs')
  const value = await refsTool.execute({ stage: 'script' })
  assert.equal(value.items[0].id, 'hook')
  assert.ok(Array.isArray(refsTool.output.render({}, value)))
  const patchTool = captured.tools.find((tool) => tool.name === 'vwb_patch_apply')
  const patched = await patchTool.execute({ patches: [{ id: 'hook', before: 'x', after: 'y' }] })
  assert.equal(patched.version, 'v002')
  assert.deepEqual(patched.downstream, ['S06-voice'])
})

test('buildStageContext：没有活动项目时返回空串', () => {
  assert.equal(buildStageContext({ activeChat: () => null }), '')
})

test('命令 /vwb：切阶段成功；通过关卡被拒', async () => {
  const { ctx, captured } = fakeCtx()
  installDshChat(ctx, { service: { ...fakeService, getChat: () => ({ stage: 'script', gates: {} }), setChatState: () => ({ state: { stage: 'topic' } }) }, logger: { info() {}, warn() {} } })
  assert.equal(captured.commands.length, 1)
  const command = captured.commands[0]
  assert.equal(command.name, 'vwb')
  const ok = await command.handler({ rawInput: 'stage topic' })
  assert.equal(ok.kind, 'success')
  const deny = await command.handler({ rawInput: 'pass' })
  assert.equal(deny.kind, 'error')
  assert.match(deny.text, /关卡不能由命令/)
})