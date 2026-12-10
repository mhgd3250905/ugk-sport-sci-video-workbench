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
