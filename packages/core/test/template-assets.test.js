/**
 * 模板素材硬校验（第 0 步）单测：键前缀收集、配置字段不误判、缺素材能报出来。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkTemplateAssets, clipEntryNamesFor, describeMissing } from '../src/template-assets.js'

function makeWorkspace(files) {
  const dir = mkdtempSync(join(tmpdir(), 'vwb-assets-'))
  for (const [rel, content] of Object.entries(files)) {
    const file = join(dir, rel)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content))
  }
  return dir
}

test('clipEntryNamesFor：按段落键找相关 clips（hook→hookA/hookB/hookSlots）', () => {
  const clips = { hookA: 'a', hookB: 'b', hookSlots: ['s1'], load: 'c', ex1: { A: 'd' }, ex2: { A: 'e' } }
  assert.deepEqual(clipEntryNamesFor(clips, 'hook').sort(), ['hookA', 'hookB', 'hookSlots'])
  assert.deepEqual(clipEntryNamesFor(clips, 'ex1'), ['ex1'])
  assert.deepEqual(clipEntryNamesFor(clips, 'gap'), [])
})

test('checkTemplateAssets：素材齐 → ok；dir/name 配置字段不会被当成素材 id', () => {
  const ws = makeWorkspace({
    'episode.json': {
      clips: {
        hookA: 'handstand',
        hookSlots: ['hook-handstand'],
        ex1: { A: 't-supported-db-pronation-A', B: 't-supported-db-pronation-B', dir: 'left', name: '单头哑铃内旋' },
      },
    },
    'assets/pose.json': {
      actions: {
        handstand: { frames: 30 },
        't-supported-db-pronation-A': { frames: 60 },
        't-supported-db-pronation-B': { frames: 60 },
      },
    },
    'assets/slots.json': { slots: { 'hook-handstand': { files: ['001.webp'] } } },
  })
  const result = checkTemplateAssets(ws, ['hook', 'ex1'])
  assert.equal(result.ok, true, JSON.stringify(result.missing))
  assert.equal(result.missing.length, 0)
  // 只检查真正引用到的：hookA + hookSlots + ex1 的 A/B = 4 个
  assert.equal(result.checked, 4)
})

test('checkTemplateAssets：缺 pose 动作 / 缺 app 动画 → 报出具体段落与素材', () => {
  const ws = makeWorkspace({
    'episode.json': { clips: { ex1: { A: 'missing-A', dir: 'left' }, app: 'x' } },
    'assets/pose.json': { actions: {} },
    'assets/slots.json': { slots: {} },
    'assets/app.json': {},
  })
  const result = checkTemplateAssets(ws, ['ex1', 'app'])
  assert.equal(result.ok, false)
  const text = describeMissing(result.missing)
  assert.match(text, /ex1/)
  assert.match(text, /missing-A/)
  assert.match(text, /app/)
})
