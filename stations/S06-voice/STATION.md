# S06-voice · 配音

类型：⚙️ 自动工位　确认点：否

## 1. 目的
把定稿口播配成每段一个音频 + 逐字时间。

## 2. 上下游
- 上游：S02-script
- 下游：S07-timeline

## 3. 输入
- `script.json（已定稿）`

## 4. 输出
- `voice/zh/NN-key.wav + .words.json`：

## 5. 做法
现有配音工具：edge-tts zh-CN-YunjianNeural +6% −2Hz → tighten 0.26。只重配改动的段，未改段 md5 不变。不换声线。

## 6. 合格标准（检查器逐条跑）
- [ ] **齐全**：每个非 tag key 一个 wav + words.json
- [ ] **未改段不变**：与上版 md5 对比
- [ ] **失败重试**：edge-tts 自动重试 4 次

## 7. 退回条件
- 换了声线或语速

## 8. 交接
自动。

交件时附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。
