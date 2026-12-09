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

test('状态机不变量：非确认点阶段不能进「待开哥确认」', () => {
  const root = makeTempDir('project-gate-invariant')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    // timeline 不是确认点（storyboard 自 2026-12-09 起是确认点「分镜定稿」）
    assert.throws(
      () => project.setStage('timeline', { state: 'needs_review' }),
      /不是确认点/,
    )
    // brief / copy / asset-spec / qc 是确认点，允许
    for (const stageId of ['brief', 'copy', 'storyboard', 'asset-spec', 'qc']) {
      project.setStage(stageId, { state: 'needs_review' })
      assert.equal(project.stage(stageId).state, 'needs_review')
    }
  } finally {
    cleanTempDir(root)
  }
})

test('completeStage：确认点落 needs_review，非确认点落 done', () => {
  const root = makeTempDir('project-complete-stage')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    project.completeStage('copy')
    project.completeStage('storyboard')
    project.completeStage('timeline')
    assert.equal(project.stage('copy').state, 'needs_review', '文案是确认点')
    assert.equal(project.stage('storyboard').state, 'needs_review', '分镜定稿是确认点')
    assert.equal(project.stage('timeline').state, 'done', '时间线不是确认点')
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

test('approve：待确认 → 已定，并写 history；已定再通过是幂等', () => {
  const root = makeTempDir('project-approve')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    project.setStage('brief', { state: 'needs_review', version: 'v001' })

    const result = project.approve('brief', { note: '可以，就按这个', by: '开哥' })
    assert.equal(result.changed, true)
    assert.equal(project.stage('brief').state, 'done')
    assert.equal(project.data.history.length, 1)
    assert.equal(project.data.history[0].action, 'approve')
    assert.equal(project.data.history[0].stage, 'brief')
    assert.equal(project.data.history[0].version, 'v001')
    assert.equal(project.data.history[0].by, '开哥')

    const again = project.approve('brief', {})
    assert.equal(again.changed, false)
    assert.equal(project.data.history.length, 2, '幂等也要留痕')
    assert.equal(project.stage('brief').state, 'done')
  } finally {
    cleanTempDir(root)
  }
})

test('approve：还没开始的阶段不能通过', () => {
  const root = makeTempDir('project-approve-todo')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    assert.throws(() => project.approve('copy', {}), /还没开始/)
    assert.equal(project.data.history.length, 0)
  } finally {
    cleanTempDir(root)
  }
})

test('reject：退回进行中 + 必须写原因 + 记 history', () => {
  const root = makeTempDir('project-reject')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    project.setStage('brief', { state: 'done' })
    project.setStage('copy', { state: 'needs_review', version: 'v002' })

    assert.throws(() => project.reject('copy', {}), /必须写原因/)

    const result = project.reject('copy', { note: '第二句太书面', by: '开哥' })
    assert.equal(result.changed, true)
    assert.equal(project.stage('copy').state, 'running')
    assert.equal(project.stage('copy').note, '第二句太书面')
    assert.equal(project.data.history[0].action, 'reject')
    assert.equal(project.data.history[0].note, '第二句太书面')

    // 退回后 nextStage 会停在 copy，等新版产出
    assert.equal(project.nextStage().id, 'copy')
  } finally {
    cleanTempDir(root)
  }
})

test('history 有上限，取最近 N 条倒序', () => {
  const root = makeTempDir('project-history')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    for (let index = 0; index < 8; index += 1) {
      project.recordHistory({ action: 'note', stage: 'copy', note: `第 ${index} 条` })
    }
    const recent = project.recentHistory(3)
    assert.equal(recent.length, 3)
    assert.equal(recent[0].note, '第 7 条', '最新在前')
    assert.equal(project.data.history.length, 8)
  } finally {
    cleanTempDir(root)
  }
})
