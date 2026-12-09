import test from 'node:test'; import assert from 'node:assert'
import { planSteps } from '../src/produce.js'
test('单句重配换了配音版本：混音必须重跑（开哥 2026-12-09 22:31）', () => {
  const base = { timeline: { version: 't1' }, mix: { exists: true, timelineVersion: 't1', voiceVersion: 'v1', version: 'm1' }, source: { kind: 'template', version: 'p' } }
  assert.equal(planSteps({ ...base, voiceVersion: 'v1' })[0].action, 'skip')
  const r = planSteps({ ...base, voiceVersion: 'v2' })[0]
  assert.equal(r.action, 'run'); assert.match(r.reason, /配音换了/)
})
