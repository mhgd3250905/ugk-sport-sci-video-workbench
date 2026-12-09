import { test } from 'node:test'
import assert from 'node:assert/strict'
import { needsReviewIds, countNeedsReview } from '../client-src/lib/shot-flags.js'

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
