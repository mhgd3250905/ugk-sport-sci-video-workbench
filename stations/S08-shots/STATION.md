# S08-shots · 画面编排

类型：🤖 模型工位　确认点：否

## 1. 目的
把分镜变成引擎能画的镜头表 shots.json。只选镜头类型、填参数，不写代码。

## 2. 上下游
- 上游：S07-timeline, S05-import, S03-storyboard
- 下游：S09-review

## 3. 输入
- `storyboard.json`
- `assets/tl-zh.json`：每段起止与节拍数
- `media/index.json`：素材帧数、sections、keypoints 关节名
- `SHOTS.md`：镜头库，随任务包全文附上

## 4. 输出
- `shots.json`：每个 key 的主镜头 + 叠加层，格式见 SHOTS.md §4
- 完整示例：`output.example.json`

## 5. 做法
1. 逐个 key 照 storyboard.picture 选主镜头：讲解动作用 `ab-cut` 或 `clip`+drive；错对用 `compare`；多个动作并列用 `tiles`；段落开头可加 ≤1.2 s 的 `section`。
2. 讲解型素材用 `drive`，源帧号从 media/index.json 的 sections 取（例 down 段 15→75），不要估。`hold` ≤ 2 s。
3. storyboard.events 每一条都要落成一个叠加层或一次切换，`at` 用同一个节拍。
4. 叠加用的关节名只能从该素材 keypoints 里选。
5. 文字叠加短：title ≤ 10 字，chip ≤ 8 字，arc-arrow.label ≤ 6 字；同时最多 2 个文字层。
6. tag 段不用写（固定）。

## 6. 合格标准（检查器逐条跑）
- [ ] **schema**：符合 SHOTS.md 全部类型与必填参数
- [ ] **覆盖**：每个非 tag key 至少 1 个主镜头，主镜头时间首尾相接覆盖整段
- [ ] **时间可解**：所有 at/from/to 能解析且不越界
- [ ] **素材与关节**：asset 在 media/index.json，joint 在其 keypoints
- [ ] **hold 时长**：≤ 2 s
- [ ] **events 落地**：storyboard.events 每条都有对应时间点的叠加或切换
- [ ] **禁词**：所有文字

## 7. 退回条件
- 写了 JS / HTML
- 编造关节名
- 用文字卡顶替动作

## 8. 交接
写一句每段的画面要点，供 S09 对照。

交件时附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。
