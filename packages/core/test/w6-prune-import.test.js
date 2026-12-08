/** W6：版本清理 + 导入 run 素材。 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import { listVersionIds, pruneProject, pruneVersions } from '../src/versions.js'
import { importRun, inspectRun, readImportedRun } from '../src/import-run.js'
import { createVersion } from '../src/versions.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

async function seedVersions(project, stageId, count) {
  for (let index = 1; index <= count; index += 1) {
    await createVersion(project, stageId, (dir) => writeFileSync(join(dir, 'note.txt'), `v${index}`))
  }
  return listVersionIds(project, stageId)
}

test('pruneVersions：保留 current + 最近 N 个，其余删除；指针不动', async () => {
  const root = makeTempDir('prune-basic')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const ids = await seedVersions(project, 'timeline', 8)
    assert.equal(ids.length, 8)

    const plan = pruneVersions(project, 'timeline', { keep: 3, dryRun: true })
    assert.equal(plan.dryRun, true)
    assert.equal(plan.removed.length, 5)
    assert.equal(listVersionIds(project, 'timeline').length, 8, 'dryRun 不能删')

    const result = pruneVersions(project, 'timeline', { keep: 3 })
    assert.deepEqual(result.kept, ['v006', 'v007', 'v008'])
    assert.deepEqual(result.removed, ['v001', 'v002', 'v003', 'v004', 'v005'])
    assert.equal(project.stage('timeline').version, 'v008', 'current 指针不变')
    assert.deepEqual(listVersionIds(project, 'timeline'), ['v006', 'v007', 'v008'])
    assert.equal(project.data.history.at(-1).action, 'prune')
  } finally {
    cleanTempDir(root)
  }
})

test('pruneVersions：current 指向老版本时，那个版本必须保留', async () => {
  const root = makeTempDir('prune-current')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await seedVersions(project, 'copy', 6)
    // 把指针切到最老的 v001
    project.setStage('copy', { version: 'v001' })
    project.save()

    const result = pruneVersions(project, 'copy', { keep: 2 })
    assert.ok(result.kept.includes('v001'), 'current 永远不能被删')
    assert.ok(result.kept.includes('v005') && result.kept.includes('v006'), '最近 2 个也保留')
    assert.ok(!existsSync(join(project.dir, 'stages', 'copy', 'v002')))
  } finally {
    cleanTempDir(root)
  }
})

test('pruneProject：一次清所有阶段，返回总数', async () => {
  const root = makeTempDir('prune-project')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await seedVersions(project, 'timeline', 5)
    await seedVersions(project, 'mux', 4)
    await seedVersions(project, 'qc', 2)

    const preview = pruneProject(project, { keep: 2, dryRun: true })
    assert.equal(preview.removedTotal, 3 + 2 + 0)
    assert.equal(listVersionIds(project, 'timeline').length, 5)

    const applied = pruneProject(project, { keep: 2 })
    assert.equal(applied.removedTotal, 5)
    assert.deepEqual(listVersionIds(project, 'timeline'), ['v004', 'v005'])
    assert.deepEqual(listVersionIds(project, 'mux'), ['v003', 'v004'])
    assert.deepEqual(listVersionIds(project, 'qc'), ['v001', 'v002'])
  } finally {
    cleanTempDir(root)
  }
})

/** 造一个假的 run 目录（不跑 ffmpeg，验证发现与复制逻辑）。 */
function makeFakeRun(root, lang = 'zh') {
  const runDir = join(root, 'run')
  const langDir = join(runDir, lang)
  mkdirSync(join(langDir, 'frames'), { recursive: true })
  mkdirSync(join(langDir, 'out'), { recursive: true })
  writeFileSync(join(langDir, 'video-only.mp4'), 'fake-video')
  writeFileSync(join(langDir, 'out', `breaking-${lang}-v2.2.mp4`), 'fake-final')
  writeFileSync(join(langDir, 'frames', 'f0000.jpg'), 'x')
  writeFileSync(join(langDir, 'frames', 'f0001.jpg'), 'x')
  return runDir
}

test('inspectRun：只读识别语言套件、画面源、参考成片与帧数', () => {
  const root = makeTempDir('run-inspect')
  try {
    const runDir = makeFakeRun(root)
    const info = inspectRun(runDir)
    assert.equal(info.langs.length, 1)
    const zh = info.langs[0]
    assert.equal(zh.lang, 'zh')
    assert.ok(zh.videoOnly?.endsWith('video-only.mp4'))
    assert.ok(zh.final?.endsWith('breaking-zh-v2.2.mp4'))
    assert.equal(zh.frames, 2)
    assert.throws(() => inspectRun(join(root, 'nope')), /不存在/)
  } finally {
    cleanTempDir(root)
  }
})

test('importRun：复制进项目、写 manifest、不动源目录', async () => {
  const root = makeTempDir('run-import')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const runDir = makeFakeRun(root)
    const sourceSize = readFileSync(join(runDir, 'zh', 'video-only.mp4')).length

    const result = await importRun(project, { from: runDir, lang: 'zh' })
    assert.equal(result.lang, 'zh')
    assert.equal(result.copied.length, 2)
    for (const item of result.copied) {
      assert.ok(existsSync(join(project.dir, item.rel)), `${item.rel} 应被复制`)
    }
    assert.ok(existsSync(join(project.dir, 'assets', 'run-zh.json')))

    // 源目录原样
    assert.equal(readFileSync(join(runDir, 'zh', 'video-only.mp4')).length, sourceSize)

    const imported = readImportedRun(project)
    assert.equal(imported.exists, true)
    assert.ok(imported.video.rel.includes('video-only.mp4'))
    assert.match(imported.url, /^\/video-workbench\/media\?project=wrist&rel=/)
  } finally {
    cleanTempDir(root)
  }
})

test('importRun：没有该语言 / 没有画面源时给中文错误', async () => {
  const root = makeTempDir('run-import-err')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const runDir = makeFakeRun(root, 'zh')
    await assert.rejects(() => importRun(project, { from: runDir, lang: 'en' }), /没有 en 这一套/)
    assert.throws(() => inspectRun(join(root, 'nope')), /run 目录不存在/)
  } finally {
    cleanTempDir(root)
  }
})

test('readImportedRun：没导入时返回 exists:false', () => {
  const root = makeTempDir('run-none')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    assert.deepEqual(readImportedRun(project), { exists: false })
  } finally {
    cleanTempDir(root)
  }
})
