# S03-storyboard · 分镜

类型：🤖 模型工位　确认点：否

## 1. 目的
给每段口播定画面：用什么动作素材、在哪个节拍发生什么。只写意图和素材需求，不写坐标。

## 2. 上下游
- 上游：S02-script
- 下游：S04-assets, S07-timeline, S08-shots

## 3. 输入
- `script.json`：S02 定稿版
- `PoseHub 动作目录`：工作台提供的 catalog 摘要：id、名称、机位、帧数、sections、有无 keypoints
- `brief.json`

## 4. 输出
- `storyboard.json`：每个 key：画面意图、用到的素材（现成 id 或「需新做」描述）、节拍事件
- 完整示例：`output.example.json`

## 5. 做法
1. 每个 key 一条（tag 除外，固定片尾）。`picture` 一句话写画面，例「A 全景 → 近景按口播下压，到底时方向箭头」。
2. 素材**先查目录复用**：catalog 里名称/动作对得上的直接写 id。对不上的写 `{"new": true, "desc": "…"}`，desc 写清动作、机位（side / q34，全景 A / 近景 B）、要的状态（例「卡住压不下去」）。
3. 逐个节拍写 `events`：`{"beat":"b2","what":"开始下压"}`。节拍编号按 script 里 `|` `^` 顺序（句首 b0）。
4. 画面必须和口播字面一致：说「撑地」就撑地，说「往左」画面就往左。
5. 错对对比要写成同一机位的两个素材，并写清「只差哪一处」。
6. 不许出现：手绘示意、静图切换、文字卡顶替动作。

## 6. 合格标准（检查器逐条跑）
- [ ] **覆盖**：script 每个 key（除 tag）都有一条
- [ ] **素材存在**：写了 id 的都在 catalog 里
- [ ] **节拍越界**：events.beat 不超过该段节拍数
- [ ] **禁用画法**：picture 里不含 示意图/手绘/静图/图标 字样
- [ ] **新素材描述**：new 素材都有机位与状态

## 7. 退回条件
- 素材 id 编造
- 画面与口播方向矛盾

## 8. 交接
列出需新做素材的数量；有错对对比的写明差异点。

交件时附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。
