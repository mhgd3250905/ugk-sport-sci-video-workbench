import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseFieldMentions, latestTopicCard, mergeTopicCard, changedTopicFields } from '../client-src/lib/topic-edit.js'

test('认出 @audience / @受众（中文后紧跟正文也认）', () => {
  assert.deepEqual(parseFieldMentions('@audience\n因为工作，上课学习'), ['audience'])
  assert.deepEqual(parseFieldMentions('@受众因为工作 @钩子 改短点'), ['audience', 'hook'])
  assert.deepEqual(parseFieldMentions('@片尾App 换 HipLab'), ['app'])
  assert.deepEqual(parseFieldMentions('久坐对 bboy 的影响'), [])
})

test('只采用被 @ 字段，其余用旧卡兜底', () => {
  const prev = { type: 'topic', title: 'T', audience: 'A0', hook: 'H0', claim: 'C0', structure: ['钩子', 'x'], app: { name: 'HipLab' }, assets: [{ id: 'a' }], questions: ['q0'] }
  const next = { type: 'topic', title: 'T', audience: 'A1', hook: 'H1', claim: 'C1', structure: ['钩子', 'y'], app: { name: '无' }, assets: [{ id: 'b' }], questions: ['q1'] }
  const merged = mergeTopicCard(prev, next, ['audience'])
  assert.equal(merged.audience, 'A1')
  assert.equal(merged.hook, 'H0')
  assert.equal(merged.claim, 'C0')
  assert.deepEqual(merged.app, { name: 'HipLab' })
  assert.deepEqual(merged.assets, [{ id: 'a' }])
  assert.deepEqual(merged.questions, ['q1'])
  assert.deepEqual(changedTopicFields(prev, merged), ['audience'])
  assert.equal(mergeTopicCard(prev, next, []), next)
})

test('取最近一张可解析的卡', () => {
  const msgs = [
    { blocks: [{ type: 'card', value: { audience: 'old' } }] },
    { blocks: [{ type: 'text', text: 'x' }, { type: 'card', value: null, error: 'bad' }] },
  ]
  assert.deepEqual(latestTopicCard(msgs), { audience: 'old' })
  assert.equal(latestTopicCard([]), null)
})
