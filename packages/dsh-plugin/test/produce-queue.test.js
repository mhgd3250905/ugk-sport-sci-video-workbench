/**
 * P4-A 重任务串行：同一项目配音任务未结束时第二次 startVoice 必须拒绝。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService } from '../host/service.js'
import { core } from '../host/core.js'

const silent = { info() {}, warn() {}, error() {}, debug() {} }

test('重任务串行：配音在跑时配音/渲染都拒绝', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-queue-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  mkdirSync(join(root, 'cache'), { recursive: true })
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
  const created = await service.createProject({ title: '队列串行', episode: 'EP.941', fromTemplate: false })
  const project = core.Project.load(join(root, 'projects', created.project.slug))
  await core.saveCopyVersion(project, [
    { key: 'hook', text: '开场一句。', silent: null },
    { key: 'tag', text: '', silent: 2.6 },
  ])
  const first = service.startVoice(created.project.slug, { keys: ['hook'], force: true })
  assert.equal(first.queued, true)
  assert.throws(() => service.startVoice(created.project.slug, { keys: ['tag'], force: true }), /已有重任务在跑：.*配音/)
  // 配音在跑时，渲染也必须被拒
  assert.throws(() => service.startRender(created.project.slug, {}), /已有重任务在跑：.*配音/)
})
test('重任务串行：渲染在跑时配音被拒', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-queue2-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  mkdirSync(join(root, 'cache'), { recursive: true })
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
  const created = await service.createProject({ title: '队列串行二', episode: 'EP.943', fromTemplate: false })
  const project = core.Project.load(join(root, 'projects', created.project.slug))
  await core.saveCopyVersion(project, [{ key: 'hook', text: '开场。', silent: null }])
  const first = service.startRender(created.project.slug, {})
  assert.equal(first.queued, true)
  assert.throws(() => service.startVoice(created.project.slug, { keys: ['hook'], force: true }), /已有重任务在跑：.*渲染/)
})

test('整机串行：配音在跑时模板渲染（2h 重任务）被拒', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-queue3-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  mkdirSync(join(root, 'cache'), { recursive: true })
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
  const created = await service.createProject({ title: '整机串行', episode: 'EP.944', fromTemplate: false })
  const project = core.Project.load(join(root, 'projects', created.project.slug))
  await core.saveCopyVersion(project, [{ key: 'hook', text: '开场。', silent: null }])
  service.startVoice(created.project.slug, { keys: ['hook'], force: true })
  assert.throws(() => service.startTemplateRender(created.project.slug, {}), /已有重任务在跑：.*配音/)
})