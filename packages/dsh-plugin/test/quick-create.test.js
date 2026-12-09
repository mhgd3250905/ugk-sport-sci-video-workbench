/**
 * UI-V2 §新建：一键新建（draft）不要求标题 → 「待定题」；定题后用选题卡 title 回填，只回填一次。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService } from '../host/service.js'
import { core } from '../host/core.js'

const silent = { info() {}, warn() {}, error() {}, debug() {} }

test('一键新建：待定题 → 定题回填选题卡标题', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-qc-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  mkdirSync(join(root, 'cache'), { recursive: true })
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
  const created = await service.createProject({ draft: true, episode: 'EP.950', fromTemplate: false })
  assert.equal(created.project.title, '待定题')
  const slug = created.project.slug
  assert.equal(service.getChat(slug).savedStage, 'topic')
  await assert.rejects(() => service.createProject({ episode: 'EP.951' }), /标题不能为空/)
  await service.writeBrief(slug, { title: '深蹲：膝盖到底能不能过脚尖', audience: '健身新手' })
  const approved = service.approve(slug, 'brief', '测试定题')
  assert.equal(approved.project.title, '深蹲：膝盖到底能不能过脚尖')
  const project = core.Project.load(join(root, 'projects', slug))
  assert.equal(project.data.titlePending, undefined)
})
