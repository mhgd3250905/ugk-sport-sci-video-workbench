/**
 * UI v2 对话坞 · 动作条（P2）。
 *
 * 每个阶段只留这一阶段干得成的动作（UI-V2 §2 / §3）：
 *   ①选题 = 选择题卡 / 聊受众；②口播 = 写口播 / 审文案；③分镜 = 写分镜 / 素材单；
 *   ④预览 = 看关键帧；⑤出片 = 看出片进度 / 看 QC 摘要。
 *
 * `id` 只用于本坞的标签和落盘 meta（`/chat/ai` 只收 stage/requirement/selected，不认 action），
 * 但 mock 层的模型动作表（dev/mock.js 的 CHAT_DOCK_ACTIONS）必须有同 id，否则 mock 会报未知动作。
 *
 * 抽成纯 JS 模块（不含 JSX）是为了能直接单测：test/chat-actions.test.js。
 */

/** 动作目录（顺序无意义，显示顺序由 STAGE_ACTIONS 决定）。 */
export const CHAT_ACTIONS = Object.freeze([
  // ①选题
  { id: 'topic-card', label: '给我一张选题卡', hint: '按当前题目出一张选题卡（人点「定题」才过关卡）' },
  { id: 'topic-audience', label: '聊聊受众', hint: '聊受众 / 钩子 / 论点，先不落盘' },
  // ②口播稿
  { id: 'write-copy', label: '写口播', hint: '按选题/引用写或改一版口播（草稿）' },
  { id: 'review-copy', label: '审文案', hint: '逐句挑问题，不重写整篇' },
  // ③分镜
  { id: 'storyboard', label: '写分镜', hint: '把口播拆成分镜素材表' },
  { id: 'asset-spec', label: '素材单', hint: '把需新做的素材写成派单' },
  // ④分镜预览
  { id: 'keyframe', label: '看关键帧', hint: '逐镜看关键帧 / 样帧；要改就 @ 那一镜，别整篇重跑' },
  // ⑤出片
  { id: 'produce-status', label: '看出片进度', hint: '后段 8 步跑到哪一步、哪一步失败、失败原因' },
  { id: 'produce-qc', label: '看 QC 摘要', hint: '成片质检摘要与失败项（不改上游，只定位）' },
])

/** id → 动作（消息头「AI · 动作名」也用它）。 */
export const ACTION_BY_ID = Object.freeze(
  CHAT_ACTIONS.reduce((acc, item) => {
    acc[item.id] = item
    return acc
  }, {}),
)

/** 每阶段只留这几颗（顺序 = 显示顺序，第一个是默认动作）。 */
export const STAGE_ACTIONS = Object.freeze({
  topic: Object.freeze(['topic-card', 'topic-audience']),
  script: Object.freeze(['write-copy', 'review-copy']),
  storyboard: Object.freeze(['storyboard', 'asset-spec']),
  preview: Object.freeze(['keyframe']),
  produce: Object.freeze(['produce-status', 'produce-qc']),
})

/** 当前阶段可用的动作（未知阶段退回口播稿那组，保证坞里永远有按钮）。 */
export function actionsForStage(stageKey) {
  const ids = STAGE_ACTIONS[stageKey] ?? STAGE_ACTIONS.script
  return ids.map((id) => ACTION_BY_ID[id]).filter(Boolean)
}

/** 当前阶段的默认动作（= 动作条第一颗）。 */
export function defaultActionForStage(stageKey) {
  return actionsForStage(stageKey)[0]?.id ?? 'write-copy'
}
