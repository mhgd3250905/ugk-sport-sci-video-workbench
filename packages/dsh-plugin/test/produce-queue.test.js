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

test('配音任务串行：第二个排队请求被拒绝', async () => {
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
  assert.throws(() => service.startVoice(created.project.slug, { keys: ['tag'], force: true }), /已有配音任务在跑/)
})