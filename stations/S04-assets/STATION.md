# S04-assets · 素材选取与新做单

类型：🤖 模型工位　确认点：🛑 仅有新做素材时（样帧）

## 1. 目的
把分镜里的素材需求落成确定的素材清单：现成的定版本，新做的写成派给 PoseHub 机器人的单子。

## 2. 上下游
- 上游：S03-storyboard
- 下游：S05-import

## 3. 输入
- `storyboard.json`
- `PoseHub catalog（带版本）`：工作台提供

## 4. 输出
- `assets.json`：每个素材：id、来源（posehub@版本 / new）、用途 key、需要的 keypoints
- `asset-spec.md`：仅有新做素材时：按 PROMPTS 模板 C 写全的派单原文
- 完整示例：`output.example.json`

## 5. 做法
1. 现成素材写 `posehub:<动作id>@<catalog版本>`，并选裁切：start / count / step（照 catalog sections，取覆盖口播所需的那一段）。
2. 叠加层要用到的关节（ring、arc-arrow 用的手腕等）写进 `keypoints`，catalog 里没有 keypoints 的素材不能挂这些叠加。
3. 新做素材按 PROMPTS 模板 C 写 asset-spec.md：分支与交付位置、720×1440 rgb-alpha、机位、状态、几何、每段秒数、只动哪里、keypoints、先发样帧。字段一个都不能空。
4. 同一组错对对比：写「同机位同取景逐帧对齐」。

## 6. 合格标准（检查器逐条跑）
- [ ] **清单覆盖**：storyboard 所有素材都在 assets.json
- [ ] **版本固定**：posehub 来源都带 @版本
- [ ] **新做单字段全**：asset-spec.md 含模板 C 全部字段
- [ ] **🛑 样帧**：只有新做素材时：PoseHub 机器人回样帧后开哥确认，才能进 S05

## 7. 退回条件
- 来源不带版本
- 新做单缺机位或秒数

## 8. 交接
新做素材几条、预计谁做；现成素材几条。

交件时附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。
