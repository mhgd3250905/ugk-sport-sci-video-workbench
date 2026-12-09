import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { PRODUCE_TABS, PRODUCE_DISPLAY_LABEL, FINAL_TAB, PRODUCE_HEAD_NOTE, shouldConfirmMissing, missingMaterialNotice, framesToFill, shotRerenderGate, stepGate } from '../client-src/lib/produce.js'

const page = readFileSync(new URL('../client-src/pages/ProducePage.jsx', import.meta.url), 'utf8')

test('⑤ 改名：配音 → 时间线 → 样片（画面+合成两步）→ 终稿；页头一句说明', () => {
  assert.deepEqual(PRODUCE_TABS.map((t) => t.key), ['voice', 'timeline', 'render', 'mix']) // 内部仍两步，key 不变
  assert.deepEqual([...PRODUCE_TABS.map((t) => PRODUCE_DISPLAY_LABEL[t.key]), FINAL_TAB.label], ['配音', '时间线', '样片·画面', '样片·合成', '终稿'])
  assert.equal(PRODUCE_HEAD_NOTE, '样片=草稿动起来看节奏；终稿=AI 按制作包重新制作')
  assert.match(page, /PRODUCE_HEAD_NOTE/)
  assert.match(page, /导出交接包/)
  assert.match(page, /派给 AI 做终稿/)
  assert.match(page, /导入终稿/)
  assert.match(page, /用内置导演快速出/)
})

test('缺素材不弹确认，只给页内黄字', () => {
  assert.equal(shouldConfirmMissing({ missing: 3 }), false)
  assert.equal(missingMaterialNotice({ missing: 3 }), '3 镜缺素材，用占位框')
  assert.equal(missingMaterialNotice({ missing: 0 }), '')
  // 页面里不再有触发缺素材确认的调用
  assert.doesNotMatch(page, /setConfirmMissing\(\{/)
  assert.match(page, /allowPlaceholders: true/)
})

test('缺样帧时单镜重渲可用（先自动补样帧再渲）；只有这一镜在忙才禁用', () => {
  const gate = shotRerenderGate({ id: 'outro', frameRel: null }, '')
  assert.equal(gate.ok, true)
  assert.match(gate.hint, /先自动补样帧/)
  assert.equal(shotRerenderGate({ id: 'outro' }, 'render:outro').ok, false)
  assert.doesNotMatch(page, /disabled\s*\n\s*title="待 core 支持按镜渲染/)
  assert.match(page, /if \(!shot\.frameRel\) await rerenderOne\(shot\)/)
})

test('一键跑样片：缺样帧的镜先自动补', () => {
  assert.deepEqual(framesToFill([{ id: 'hook', frameRel: 'a.png' }, { id: 'outro', frameRel: null }, { id: 'tag' }]), ['outro', 'tag'])
  assert.match(page, /framesToFill\(renderRowsRef\.current\)/)
  assert.match(page, /api\.renderPreviewFrame\(slug, missing\[i\]\)/)
})

test('只有配音/台词缺失才真正阻塞', () => {
  const flow = { voice: { total: 3, complete: true, todo: 0 }, timeline: { version: 'v1', stale: false }, picture: { done: false }, mix: {} }
  assert.equal(stepGate(flow, 'render').ok, true) // 不看素材/样帧/预览
  assert.equal(stepGate({ ...flow, voice: { total: 0 } }, 'render').ok, false)
})
