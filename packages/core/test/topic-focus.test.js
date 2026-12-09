import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Project } from '../src/project.js'
import { buildChatPrompt } from '../src/chat.js'

function mk() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-focus-'))
  return Project.create({ projectsRoot: join(root, 'projects'), slug: 'focus-test', title: '待定题', episode: 'EP.901' })
}

test('@受众：带上一张卡，要求只改 audience、其余逐字保留', () => {
  const p = mk()
  const card = { type: 'topic', title: '久坐', audience: 'A0', hook: 'H0' }
  const out = buildChatPrompt(p, { stage: 'topic', requirement: '因为工作上课久坐的舞者', currentCard: card, focusFields: ['audience', 'bogus'] })
  assert.match(out.user, /当前选题卡（上一张/)
  assert.match(out.user, /"hook":"H0"/)
  assert.match(out.system, /只 @ 了：audience/)
  assert.match(out.system, /逐字相同/)
  assert.doesNotMatch(out.system, /bogus/)
  assert.doesNotMatch(out.user, /还是空的/)
})

test('没有上一张卡：照旧先出卡', () => {
  const p = mk()
  const out = buildChatPrompt(p, { stage: 'topic', requirement: '臀大肌' })
  assert.match(out.system, /直接输出一张选题卡/)
})
