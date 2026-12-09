/**
 * 项目 slug 单测（Hark 2026-12-09）：撞已有目录自动加后缀；中文名生成可读 slug。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService } from '../host/service.js'

const silent = { info() {}, warn() {}, error() {}, debug() {} }

function makeService() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-slug-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  mkdirSync(join(root, 'cache'), { recursive: true })
  return createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
}

test('slug 撞已有目录：不报 400，自动加 -2 后缀', async () => {
  const service = makeService()
  const first = await service.createProject({ title: 'P1.2 复验', episode: 'EP.930', fromTemplate: false })
  const second = await service.createProject({ title: 'P1.2 复验', episode: 'EP.931', fromTemplate: false })
  assert.equal(first.project.slug, 'p1-2')
  assert.equal(second.project.slug, 'p1-2-2')
  const third = await service.createProject({ title: 'P1.2 复验', episode: 'EP.932', fromTemplate: false })
  assert.equal(third.project.slug, 'p1-2-3')
})

test('纯中文标题：生成可读 ep-期号 slug；同号再建加后缀', async () => {
  const service = makeService()
  const a = await service.createProject({ title: '手腕训练', episode: 'EP.88', fromTemplate: false })
  assert.equal(a.project.slug, 'ep-88')
  const b = await service.createProject({ title: '手腕训练', episode: 'EP.88', fromTemplate: false })
  assert.equal(b.project.slug, 'ep-88-2')
})

test('中文标题无期号：ep 兜底且可重复建', async () => {
  const service = makeService()
  const a = await service.createProject({ title: '手腕训练', fromTemplate: false })
  const b = await service.createProject({ title: '手腕训练', fromTemplate: false })
  assert.equal(a.project.slug, 'ep')
  assert.equal(b.project.slug, 'ep-2')
})
