import { test } from 'node:test'
import assert from 'node:assert/strict'
import { needsReviewIds, countNeedsReview, shotSayLabel } from '../client-src/lib/shot-flags.js'

test('需重看计数：补丁命中 + 口播已变，去重', () => {
  const items = [
    { id: 'hook', needsReview: true, sayChanged: true },
    { id: 'how', needsReview: false, sayChanged: false },
    { id: 'tag', needsReview: true },
  ]
  assert.deepEqual(needsReviewIds(items), ['hook', 'tag'])
  assert.equal(countNeedsReview(items), 2)
})

test('需重看计数：空列表为 0', () => {
  assert.equal(countNeedsReview([]), 0)
  assert.equal(countNeedsReview(null), 0)
})

test('镜卡口播：tag/静音/（无口播）→（静音）', () => {
  assert.deepEqual(shotSayLabel({ id: 'tag', say: '（无口播）' }), { text: '（静音）', silent: true })
  assert.deepEqual(shotSayLabel({ id: 's1', say: '', silent: 4 }), { text: '（静音）', silent: true })
  assert.deepEqual(shotSayLabel({ id: 's2', say: '（无口播）' }), { text: '（静音）', silent: true })
  assert.deepEqual(shotSayLabel({ id: 's3', say: '正常一句' }), { text: '正常一句', silent: false })
})
