/** 项目模型与状态机。 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project, STATE_LABEL, isValidSlug, slugify } from '../src/project.js'
import { STAGES } from '../src/stages/index.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

test('slugify：英文小写短横线，中文标题退化为合法 slug', () => {
  assert.equal(slugify('Wrist Training'), 'wrist-training')
  assert.equal(slugify('手腕训练'), 'ep')
  assert.equal(slugify('EP.05 wrist'), 'ep-05-wrist')
  assert.ok(isValidSlug(slugify('Wrist Training')))
})

test('新建项目：14 个阶段全部 todo，project.json 落盘', () => {
  const root = makeTempDir('project-create')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist', title: '手腕', episode: 'EP.05' })
    assert.ok(existsSync(join(project.dir, 'project.json')))
    assert.equal(Object.keys(project.data.stages).length, STAGES.length)
    for (const stage of STAGES) {
      assert.equal(project.stage(stage.id).state, 'todo')
    }
    const raw = JSON.parse(readFileSync(join(project.dir, 'project.json'), 'utf8'))
    assert.equal(raw.schema, 1)
    assert.equal(raw.spec.width, 1080)
    assert.equal(raw.spec.fps, 30)
  } finally {
    cleanTempDir(root)
  }
})

test('重复新建同 slug 会被拒绝', () => {
  const root = makeTempDir('project-dupe')
  try {
    Project.create({ projectsRoot: root, slug: 'wrist' })
    assert.throws(() => Project.create({ projectsRoot: root, slug: 'wrist' }), /项目已存在/)
  } finally {
    cleanTempDir(root)
  }
})

test('load / list / roundtrip：状态改动能被下次读回', () => {
  const root = makeTempDir('project-roundtrip')
  try {
    const created = Project.create({ projectsRoot: root, slug: 'wrist' })
    created.setStage('brief', { state: 'done', version: 'v001' })
    created.save()

    const loaded = Project.load('wrist', root)
    assert.equal(loaded.slug, 'wrist')
    assert.equal(loaded.stage('brief').state, 'done')
    assert.equal(loaded.stage('brief').version, 'v001')

    const all = Project.list(root)
    assert.equal(all.length, 1)
    assert.equal(all[0].slug, 'wrist')
  } finally {
    cleanTempDir(root)
  }
})

test('状态机：非法状态拒绝；中文标签齐全', () => {
  const root = makeTempDir('project-state')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    assert.throws(() => project.setStage('brief', { state: 'finished' }), /非法状态/)
    for (const state of ['todo', 'running', 'needs_review', 'done', 'failed']) {
      assert.ok(STATE_LABEL[state], `缺中文标签：${state}`)
    }
  } finally {
    cleanTempDir(root)
  }
})

test('前置阶段没定，后面阶段不 ready 且说明原因', () => {
  const root = makeTempDir('project-ready')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const before = project.stageReadiness('copy')
    assert.equal(before.ready, false)
    assert.deepEqual(before.missing, ['brief'])
    assert.match(before.reason, /brief/)

    project.setStage('brief', { state: 'done' })
    assert.equal(project.stageReadiness('copy').ready, true)
  } finally {
    cleanTempDir(root)
  }
})

test('summary / nextStage：按状态汇总，下一个是第一个非 done', () => {
  const root = makeTempDir('project-summary')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    assert.equal(project.summary().done, 0)
    assert.equal(project.nextStage().id, 'brief')
    project.setStage('brief', { state: 'done' })
    project.setStage('copy', { state: 'needs_review' })
    const summary = project.summary()
    assert.equal(summary.done, 1)
    assert.equal(summary.counts.needs_review, 1)
    assert.equal(project.nextStage().id, 'copy')
  } finally {
    cleanTempDir(root)
  }
})
