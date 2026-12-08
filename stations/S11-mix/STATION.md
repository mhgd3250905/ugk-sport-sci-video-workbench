# S11-mix · 混音合成

类型：⚙️ 自动工位　确认点：否

## 1. 目的
配音 + 背景音乐混成 −14 LUFS，与视频合成 mp4。

## 2. 上下游
- 上游：S10-render, S07-timeline
- 下游：S12-qc

## 3. 输入
- `voice + 时间线`：必须与 S10 用的是同一时间线版本

## 4. 输出
- `out/<name>.mp4`：

## 5. 做法
现有混音与 mux。混音的时间线版本与视频不一致 → 自动重建混音（已实现）。

## 6. 合格标准（检查器逐条跑）
- [ ] **同源**：mix.timelineVersion = video.timelineVersion
- [ ] **等长**：音视频差 ≤ 0.1 s，末尾无声 ≤ 设计静音 + 0.9 s

## 7. 退回条件
- 合格标准任一条不过

## 8. 交接
自动。

交件时附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。
