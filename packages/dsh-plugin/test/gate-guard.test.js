/**
 * P1.1 接口层测试：UI v2 项目在④「预览通过」之前，⑤出片相关接口必须拒绝。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService, ensureModelText } from '../host/service.js'
import { core } from '../host/core.js'

const silent = { info() {}, warn() {}, error() {}, debug() {} }

function makeRoot() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-gate-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  mkdirSync(join(root, 'cache'), { recursive: true })
  return root
}

async function makeChatProject(service, slug) {
  const root = service.roots.projectsRoot
  const project = core.Project.create({ projectsRoot: root, slug, title: '关卡测试', episode: 'EP.912' })
  await core.saveCopyVersion(project, [
    { key: 'hook', text: '一|二。', silent: null },
    { key: 'tag', text: '', silent: 2.6 },
  ])
  await core.saveStoryboardVersion(project, [
    { scene: 'hook', copy: '一|二。', picture: '画面', asset: 'a', seconds: 2 },
  ])
  core.writeChatState(project, { stage: 'preview' })
  return project
}

test('⑤出片接口：④预览未全过时 voice/timeline/render/mix/qc 全拒绝', async () => {
  const root = makeRoot()
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
  const project = await makeChatProject(service, 'gate-v2')
  const cases = [
    ['startVoice', () => service.startVoice('gate-v2')],
    ['buildTimelineDoc', () => service.buildTimelineDoc('gate-v2')],
    ['startRender', () => service.startRender('gate-v2', {})],
    ['startMix', () => service.startMix('gate-v2')],
    ['runQcNow', () => service.runQcNow('gate-v2')],
  ]
  for (const [name, run] of cases) {
    await assert.rejects(async () => run(), /分镜预览未全部通过/, `${name} 应该被关卡拦截`)
  }
  // 逐镜全过后不再因关卡拒绝
  core.markPreviewShot(project, 'hook', true)
  let after
  try { after = service.startVoice('gate-v2') } catch (error) { after = error }
  assert.ok(!/分镜预览未全部通过/.test(String(after)), '预览全过后不应再报关卡错误')
})

test('老项目（无 chat-state）不受④关卡拦截', async () => {
  const root = makeRoot()
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
  const project = core.Project.create({ projectsRoot: join(root, 'projects'), slug: 'gate-legacy', title: '老项目', episode: 'EP.913' })
  await core.saveCopyVersion(project, [{ key: 'hook', text: '一|二。', silent: null }])
  let legacyResult
  try { legacyResult = service.startVoice('gate-legacy') } catch (error) { legacyResult = error }
  assert.ok(!/分镜预览未全部通过/.test(String(legacyResult)), '老项目不应被④关卡拦截')
})

test('对话历史接口：appendChat/getChatHistory 落盘可读', async () => {
  const root = makeRoot()
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
  await makeChatProject(service, 'gate-hist')
  service.appendChat('gate-hist', { stage: 'script', role: 'user', text: '改一下 hook' })
  const history = service.getChatHistory('gate-hist', 'script')
  assert.equal(history.messages.length, 1)
  assert.equal(history.messages[0].role, 'user')
})

test('ensureModelText：空文本报中文错（带 provider/model），非空原样返回', () => {
  assert.throws(
    () => ensureModelText({ text: '   ', model: 'deepseek-v4.1-flash' }, 'dsh'),
    /模型返回为空（dsh\/deepseek-v4\.1-flash）/,
  )
  assert.throws(() => ensureModelText({}), /模型返回为空/)
  assert.equal(ensureModelText({ text: 'ok', model: 'm' }, 'p'), 'ok')
  let code = ''
  try { ensureModelText({ text: '' }) } catch (error) { code = error.code }
  assert.equal(code, 'model-empty')
})