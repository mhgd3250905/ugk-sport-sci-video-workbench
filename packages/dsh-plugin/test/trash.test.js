/**
 * 删除 / 最近删除：软删移到 <项目根>/.trash，列表不再出现，恢复回原名（撞名加后缀）。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService } from '../host/service.js'
import { core } from '../host/core.js'

const silent = { info() {}, warn() {}, error() {}, debug() {} }

test('删除进最近删除、可恢复；非法名与不存在的拒绝', () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-trash-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  mkdirSync(join(root, 'cache'), { recursive: true })
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
  const pr = service.roots.projectsRoot
  core.Project.create({ projectsRoot: pr, slug: 'ep-a', title: '甲', episode: 'EP.901' })
  core.Project.create({ projectsRoot: pr, slug: 'ep-b', title: '乙', episode: 'EP.902' })
  assert.equal(service.listProjects().length, 2)

  const del = service.deleteProjects(['ep-a', '../x', 'nope'])
  assert.equal(del.deleted.length, 1)
  assert.equal(del.failed.length, 2)
  assert.equal(del.projects.length, 1)
  assert.ok(!existsSync(join(pr, 'ep-a')))

  const trash = service.listTrash()
  assert.equal(trash.items.length, 1)
  assert.equal(trash.items[0].slug, 'ep-a')
  assert.equal(trash.items[0].episode, 'EP.901')

  // 撞名：恢复前又建了同名
  core.Project.create({ projectsRoot: pr, slug: 'ep-a', title: '新甲', episode: 'EP.903' })
  const res = service.restoreProjects([trash.items[0].id])
  assert.equal(res.restored.length, 1)
  assert.equal(res.restored[0].slug, 'ep-a-2')
  assert.equal(service.listProjects().length, 3)
  assert.equal(service.listTrash().items.length, 0)
})
