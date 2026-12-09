# W9 实现单（给 DS，照顺序做，每步一个 commit，全部在分支 w9/stations 上）

> 设计由 Hark 定（本目录）。你只实现，不改卡。卡有问题 → 记 docs/gaps.md，交付时一起报。

## 第 1 步 · 工位框架（core + CLI）
- `packages/core/src/stations/`：读 `stations/*/station.json`；项目状态存 `<项目>/stations-state.json`（每站：status、version、claimedBy、checks、updatedAt）。
- 状态机：待接 → 进行中 → 待检 → 通过 / 退回；确认点多「待开哥确认」。上游出新版本 → 下游全部「过期」（复用现有黄条与 timelineVersion 机制）。
- CLI：`vwb station list|show|claim|submit|check|reject|approve <项目> <站>`。`claim` 生成任务包 `stations-run/<项目>/<站>/task.md`（拼法见 README §6）。
- 测试：状态机全转移、过期传播（改 S02 → S03–S12 全过期）、任务包内容（含风格块、STATION.md、输入、示例）。

## 第 2 步 · 检查器
- `packages/core/src/stations/checks/<站>.js`，逐条实现 station.json.checks；每条返回 `{id, ok, msg, fix}`。
- 能复用的直接调：check_copy.py、qc.js、3D 检出、混音同源校验、sha 校验。
- 每个检查器配一个「好输出」一个「坏输出」测试夹具（用 output.example.json 当好例，自己造一个坏例）。

## 第 3 步 · 镜头引擎（最重要，最后才动界面）
- 照 SHOTS.md §5：`TEMPLATE/engine/shots-engine.js` + `shots-schema.json`；镜头与叠加函数从 TEMPLATE/src/index.html 搬，不重写画法。
- 时间写法解析器（start/end/bN±x）单测。
- 引擎验收：EP.05 的 hook、ex1、dose 三段用 shots.json 表达，同时间点抽帧与原片 PSNR ≥ 28 dB，出对比拼图。**只做这三段，不做整片复现。**
- 旧的「模板渲染」保留为兼容入口，新项目一律走引擎。

## 第 4 步 · 界面「流水线」页
- 每个项目一页：14 站纵向列表，显示类型图标（🤖/⚙️/🛑）、状态、版本、过期黄条。
- 点开一站：工位卡（STATION.md 渲染）、输入文件链接、「复制任务包」按钮、输出文件预览、「交件」「跑检查」按钮、检查结果逐条（失败显示 fix）。确认点显示「通过 / 退回 + 意见」。
- 自动工位：「运行」按钮直接调现有配音/渲染/混音/QC 队列。
- 现有各页保留，作为对应工位的「工具」入口链接过去，不删。

## 第 5 步 · 验收（全新子代理，分站）
- 新题材：**「俯卧撑+」**（开哥 EP.06 的方向，素材用 PoseHub 现有动作；缺的就在 S04 写新做单并在 gaps 记「缺素材」，用 catalog 里最接近的动作继续，不派外部机器人）。
- 确认点由你代开哥点「通过」，但在 issues 里逐个标注「代点」，交付后由 Hark 复核。
- 至少 3 个全新子代理：A 做 S01–S03，B 做 S04 + S07 + S08，C 做 S09 + S12 模型判定；自动站你点运行。每个子代理只拿自己工位的任务包，不看别的。
- 交付：`docs/verification/w9-acceptance.md`（每站：谁做、版本、检查结果、退回几次及原因）、issues.md、mp4 + sha256、6 帧拼图、引擎三段对比拼图。

## 禁止
- 不改 stations/ 下的卡（gaps 里提）；不对外发布、不花钱、不合别的项目 main。
- 中途发现 core 问题记 issues，不要求重启；需要重启时整批做完一起报 Hark。

## 附：经验卡落地后的追加要求（2026-12-08 23:0x，Hark）
卡已重写为经验卡（STATION.md + examples/）。以下覆盖或补充前文：
1. **任务包**：拼 README 通用规则 + 本站 STATION.md + output.example.json + examples/（按卡里点名的文件）+ 上游产物；需要风格块的站再拼 PROMPTS §0。
2. **检查器**：逐条实现各卡「合格标准」里的机器检查项与阈值；station.json 已不带 checks 列表（看 checksSpec）。S08 可参考 `stations/S08-shots/examples/ref_check_shots.py`（Python 参考实现，EP.05/04/03 正例 0 FAIL、两个反例被拦）。
3. **镜头引擎（第 3 步）**：按 SHOTS.md 第 9 节实现扩展；每帧导出 `boxes.json`（每个文字层/叠加层的外框坐标），供 S09 几何检查（字出界、印章压 chip、箭头偏）。
4. **core 与卡不一致，第 1–4 步里一起改**：
   - `mix.js`：现在是单声道纯人声（AI 舞者特例），改为系列默认＝人声+配乐，参数照 S11 卡（−18/−19/−9 dB、limiter 0.52、两遍 loudnorm TP −2.2、AAC 192k 48k、−14 LUFS ±0.5）。
   - `qc.js`：3D 检测改为逐 key 抽 3 帧、取最大值 ≥0.02，统计区排除字幕区（y≥1272），并与 S10 渲染记录交叉核对（S12 卡）。
   - `archive.js`：按 S14 卡推 3D-Pose-Hub `video/breaking-sci` 分支（worktree、排除清单、README 渲染表），mp4 不进分支；推送属于归档确认点后自动步骤。
   - S13 英文字数：硬线 ×3.6 词/秒中文时长，2.7 只作提醒；`check_lines.py` 处理静音 tag。
   - S05 导入：老素材（handstand/sidehold/frog/thomas）把 pose.json 撑地手点导出为关节 `supportHand`；S04 素材单要求带 `head` 等关键点。
   - S06 依赖 S05（station.json 已改）。
5. 第 5 步验收照 22:34 改单：界面新建一集到可发布成片一次走通，交成片 + 全程截图 + 一页使用说明。

