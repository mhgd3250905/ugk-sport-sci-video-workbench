/**
 * P3 分镜预览：关键帧 / 样帧路径选择单测（纯函数）。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pickFrameRel, mapFrameRels, compareFramePaths } from '../client-src/lib/frame-rel.js'

test('优先级：render/template/frames 高于 out/frames / assets/frames', () => {
  const files = [
    'assets/frames/hook-01.jpg',
    'out/frames/hook-02.jpg',
    'render/template/frames/hook-03.jpg',
  ]
  assert.equal(pickFrameRel({ id: 'hook', files }), 'render/template/frames/hook-03.jpg')
  assert.equal(pickFrameRel({ id: 'hook', files: [files[1]] }), 'out/frames/hook-02.jpg')
  assert.equal(pickFrameRel({ id: 'hook', files: [files[0]] }), 'assets/frames/hook-01.jpg')
})

test('只认 <id>- 前缀，且同目录多张按数字排序取第一张', () => {
  const files = [
    'render/template/frames/hook-10.jpg',
    'render/template/frames/hook-2.png',
    'render/template/frames/hook2-01.jpg',
    'render/template/frames/other-01.jpg',
  ]
  assert.equal(pickFrameRel({ id: 'hook', files }), 'render/template/frames/hook-2.png')
  assert.equal(pickFrameRel({ id: 'hook2', files }), 'render/template/frames/hook2-01.jpg')
  assert.equal(pickFrameRel({ id: 'nope', files }), null)
})

test('扩展名只认 png/jpg/jpeg，忽略非图片', () => {
  const files = [
    'render/template/frames/hook-01.txt',
    'render/template/frames/hook-02.webp',
    'render/template/frames/hook-03.JPEG',
  ]
  assert.equal(pickFrameRel({ id: 'hook', files }), 'render/template/frames/hook-03.JPEG')
})

test('没命中逐镜帧时退回 assets/<asset>.png|jpg（后写覆盖前面同目录）', () => {
  const files = [
    'assets/t-supported-db-pronation-A.jpg',
    'assets/cover.png',
    'render/template/frames/other-01.jpg',
  ]
  assert.equal(pickFrameRel({ id: 'ex1', asset: 't-supported-db-pronation-A', files }), 'assets/t-supported-db-pronation-A.jpg')
  assert.equal(pickFrameRel({ id: 'cover', files }), null)
  assert.equal(pickFrameRel({ id: 'nope', asset: 'cover', files }), 'assets/cover.png')
})

test('候选为空 / 入参为空：稳定返回 null', () => {
  assert.equal(pickFrameRel({}), null)
  assert.equal(pickFrameRel({ id: 'hook', files: [] }), null)
  assert.equal(pickFrameRel(), null)
})

test('批量映射：只输出命中的镜，路径统一正斜杠', () => {
  const files = ['render\\template\\frames\\hook-01.jpg', 'assets\\frames\\ex1-01.png']
  const mapped = mapFrameRels(
    [
      { id: 'hook' },
      { id: 'ex1' },
      { id: 'missing' },
    ],
    files,
  )
  assert.deepEqual(mapped, { hook: 'render/template/frames/hook-01.jpg', ex1: 'assets/frames/ex1-01.png' })
})

test('排序：数字按数值比较（f0002 < f0010）', () => {
  const list = ['b', 'a10', 'a2'].sort(compareFramePaths)
  assert.deepEqual(list, ['a2', 'a10', 'b'])
})
