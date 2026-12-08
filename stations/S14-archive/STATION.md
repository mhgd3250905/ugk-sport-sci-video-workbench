# S14-archive · 交付归档

类型：⚙️ 自动工位　确认点：否

## 1. 目的
把工程与定稿音频推到 3D-Pose-Hub video/breaking-sci 分支留档。

## 2. 上下游
- 上游：S12-qc
- 下游：无

## 3. 输入
- `整个项目`

## 4. 输出
- `分支提交`：40 位 SHA

## 5. 做法
现有归档流程：只追加提交，不合 main，不切指针，mp4 不进分支。

## 6. 合格标准（检查器逐条跑）
- [ ] **推送成功**

## 7. 退回条件
- 合格标准任一条不过

## 8. 交接
回报分支与 SHA。

交件时附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。
