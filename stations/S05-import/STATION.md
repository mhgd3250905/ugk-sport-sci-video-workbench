# S05-import · 素材导入

类型：⚙️ 自动工位　确认点：否

## 1. 目的
按 assets.json 把素材取进项目：校验 sha、抽帧、生成 pose/keypoints，供引擎直接用。

## 2. 上下游
- 上游：S04-assets
- 下游：S08-shots

## 3. 输入
- `assets.json`
- `PoseHub 通道 / 新做素材交付分支`

## 4. 输出
- `media/index.json`：每个素材：文件、帧数、fps、box、sha256、keypoints 文件
- `src/assets/pose/`：抽好的帧

## 5. 做法
工作台现有「PoseHub 来源导入」与「素材导入」工具。一键执行，不需要模型。
建项目时自动完成原 HANDBOOK「工程搭建」：复制 TEMPLATE 固定层、写 episode.json（期号/标题/App 来自 brief）、lines/zh.json 由 script.json 生成（逐字一致）。

## 6. 合格标准（检查器逐条跑）
- [ ] **sha256**：与 catalog / index.json 一致
- [ ] **规格**：720×1440、30 fps、帧数对
- [ ] **keypoints**：assets.json 要求的关节都在
- [ ] **抽查拼图**：0/中/末帧拼图已生成（给 S09 用）

## 7. 退回条件
- sha 不符
- 缺 keypoints

## 8. 交接
自动生成导入报告。

交件时附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。
