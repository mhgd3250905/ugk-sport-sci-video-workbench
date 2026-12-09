/**
 * P3 样帧缓存：已有黑帧必须先过黑场检测、删掉重抽，不能直接返回缓存。
 * 本地实测（Hark 2026-12-09）：hook-2.43s.jpg 40,956B / pblack99 → 重抽后 144,229B / pblack91（来源 09-19 真成片）。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, mkdirSync, statSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService } from '../host/service.js'
import { core } from '../host/core.js'

const silent = { info() {}, warn() {}, error() {}, debug() {} }

function makeService() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-frame-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  mkdirSync(join(root, 'cache'), { recursive: true })
  return {
    root,
    service: createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent }),
  }
}

function makeBlackJpg(file) {
  const ffmpeg = process.env.VWB_FFMPEG || 'ffmpeg'
  const result = spawnSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'color=c=black:s=1080x1920', '-frames:v', '1', '-q:v', '2', file], { encoding: 'utf8' })
  if (result.status !== 0) throw new Error('本机没有 ffmpeg，无法造黑帧夹具：' + String(result.stderr).slice(0, 120))
}

test('已有黑帧：previewFrame 不返回缓存，删黑帧并改走渲染队列', async () => {
  const { service } = makeService()
  const project = await service.createProject({ title: 'P3 黑帧缓存', episode: 'EP.940', fromTemplate: false })
  const slug = project.project.slug
  await core.saveCopyVersion(core.Project.load(join(service.roots.projectsRoot, slug)), [
    { key: 'hook', text: '开场一句。', silent: null },
  ])
  const loaded = core.Project.load(join(service.roots.projectsRoot, slug))
  await core.saveStoryboardVersion(loaded, [{ scene: 'hook', copy: '开场一句。', picture: '画面', asset: 'a', seconds: 2 }])
  const framesDir = join(loaded.dir, 'render', 'template', 'frames')
  mkdirSync(framesDir, { recursive: true })
  const black = join(framesDir, 'hook-1.00s.jpg')
  makeBlackJpg(black)
  assert.ok(statSync(black).size > 0)

  const result = service.previewFrame(slug, { key: 'hook' })
  assert.ok(result, '应返回结果')
  assert.notEqual(result.mode, 'existing', '黑帧缓存不能被直接返回')
  assert.ok(result.mode === 'film' || result.queued === true, '应重抽或改入渲染队列')
  assert.equal(existsSync(black) && result.mode === 'existing', false, '黑帧文件不应作为缓存保留')
})
