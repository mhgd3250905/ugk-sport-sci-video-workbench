/**
 * P2 · 对话坞动作条按阶段过滤的单测（Hark 口径）：
 *   ①选题 = 给我一张选题卡 / 聊聊受众
 *   ②口播 = 写口播 / 审文案
 *   ③分镜 = 写分镜 / 素材单
 *   ④预览 = 看关键帧
 *   ⑤出片 = 出片相关（看出片进度 / 看 QC 摘要）
 *
 * 只测纯数据（client-src/lib/chat-actions.js），不渲染 React：
 * 界面上「每阶段只剩这几颗按钮」由 _scratch/w9-p2-shots/mock-p2.py 的 DOM 断言覆盖
 * （action 按钮 aria-pressed / 顺序 / 数量都验过）。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ACTION_BY_ID,
  CHAT_ACTIONS,
  STAGE_ACTIONS,
  actionsForStage,
  defaultActionForStage,
} from '../client-src/lib/chat-actions.js'

const LABELS = (stage) => actionsForStage(stage).map((item) => item.label)

test('每个阶段只留这一阶段干得成的动作（中文标签逐字对照）', () => {
  assert.deepEqual(LABELS('topic'), ['给我一张选题卡', '聊聊受众'])
  assert.deepEqual(LABELS('script'), ['写口播', '审文案'])
  assert.deepEqual(LABELS('storyboard'), ['写分镜', '素材单'])
  assert.deepEqual(LABELS('preview'), ['看关键帧'])
  assert.deepEqual(LABELS('produce'), ['看出片进度', '看 QC 摘要'])
})

test('默认动作 = 该阶段动作条第一颗（切阶段会自动切回）', () => {
  assert.equal(defaultActionForStage('topic'), 'topic-card')
  assert.equal(defaultActionForStage('script'), 'write-copy')
  assert.equal(defaultActionForStage('storyboard'), 'storyboard')
  assert.equal(defaultActionForStage('preview'), 'keyframe')
  assert.equal(defaultActionForStage('produce'), 'produce-status')
})

test('未知阶段退回口播稿那组（坞里永远有按钮）', () => {
  assert.deepEqual(LABELS('unknown-stage'), LABELS('script'))
  assert.equal(defaultActionForStage(''), 'write-copy')
})

test('动作 id 唯一、有 label/hint，且 ACTION_BY_ID 全覆盖', () => {
  const ids = CHAT_ACTIONS.map((item) => item.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const item of CHAT_ACTIONS) {
    assert.equal(typeof item.label, 'string')
    assert.notEqual(item.label.trim(), '')
    assert.equal(typeof item.hint, 'string')
    assert.equal(ACTION_BY_ID[item.id], item)
  }
})

test('每个阶段的动作 id 都在动作目录里（不许引用不存在的动作）', () => {
  for (const [stage, ids] of Object.entries(STAGE_ACTIONS)) {
    assert.ok(ids.length > 0, `${stage} 阶段没有动作按钮`)
    for (const id of ids) {
      assert.ok(ACTION_BY_ID[id], `${stage} 引用了不存在的动作 ${id}`)
    }
  }
})
