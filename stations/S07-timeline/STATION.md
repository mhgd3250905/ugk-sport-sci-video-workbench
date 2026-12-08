# S07-timeline · 时间线

类型：⚙️ 自动 + 🤖 模型判定　确认点：否

## 1. 目的
算出每段起止、每个节拍的时间；给演示动作留够做完的时间。

## 2. 上下游
- 上游：S06-voice, S03-storyboard
- 下游：S08-shots, S11-mix

## 3. 输入
- `voice/zh`
- `storyboard.json`：看哪些段有演示动作
- `timing.json（可选）`：模型可调的节奏参数

## 4. 输出
- `timing.json`：模型写：LEAD / TAIL / MINAFTER
- `assets/tl-zh.json`：工具算：duration、scenes、beats、subs
- 完整示例：`output.example.json`

## 5. 做法
模型只做一件事：看 storyboard，凡是「动作要做完一轮」的段，写 MINAFTER：`{"key":["b3",2.25]}`（这个节拍之后至少留多少秒）。钩子 LEAD 0.4，其余默认。然后点「算时间线」。
总长 > 90 s 不许压参数硬挤，退回 S02 删句（要开哥同意）。

## 6. 合格标准（检查器逐条跑）
- [ ] **总长**：duration ≤ 90 s
- [ ] **tag**：≤ 3 s
- [ ] **演示时间**：MINAFTER 都满足
- [ ] **回填**：时间写回 storyboard.json 的 time 字段

## 7. 退回条件
- 为凑时长把 TAIL 压到 0

## 8. 交接
报总时长、帧数。

交件时附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。
