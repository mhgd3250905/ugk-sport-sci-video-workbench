import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Project } from '../src/project.js'
import { buildChatPrompt } from '../src/chat.js'

test('@结构 + 开哥手改过钩子/论点：提示词以卡片最新版为准、要求按其重写', () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-edited-'))
  const project = Project.create({ projectsRoot: root, slug: 'ep-x', title: '久坐' })
  const out = buildChatPrompt(project, {
    stage: 'topic',
    requirement: '根据我修改的其他节点信息，把结构整理一下',
    currentCard: { title: '久坐', hook: '新钩子', claim: '新论点', structure: '旧结构' },
    focusFields: ['structure'],
    editedFields: ['hook', 'claim', 'bogus'],
  })
  assert.match(out.system, /亲手改过：hook、claim。/)
  assert.match(out.system, /不能只改格式/)
  assert.doesNotMatch(out.system, /bogus/)
})

test('口播阶段提示词带上已定选题卡（钩子原句、结构）', async () => {
  const { mkdtempSync: mk } = await import('node:fs')
  const { writeJson } = await import('../src/atomic.js')
  const root = mk(join(tmpdir(), 'vwb-topic-in-script-'))
  const project = Project.create({ projectsRoot: root, slug: 'ep-y', title: '久坐' })
  project.setStage('brief', { version: 'v001', state: 'done' })
  project.save()
  writeJson(join(project.dir, 'stages', 'brief', 'v001', 'brief.json'), { title: '久坐', hook: '你知道久坐对一个舞者的伤害有多大吗？', structure: '钩子、三块、自测、片尾' })
  const out = buildChatPrompt(project, { stage: 'script', requirement: '钩子就用我定义好的那句话' })
  assert.match(out.user, /已定的选题卡/)
  assert.match(out.user, /你知道久坐对一个舞者的伤害有多大吗？/)
  assert.match(out.system, /钩子原句逐字用作 hook/)
})
