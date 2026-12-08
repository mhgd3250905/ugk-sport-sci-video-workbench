# 工位 10 · 分段渲染（id: `render`）

> **工位目的**：把画面工程逐帧渲成视频分段（或直接出画面轨），供 mux 合成。

- 前置工位：contact-sheet
- 下游工位：mux
- 确认点（🛑）：否

## 1. 工位目的
把画面工程逐帧渲成视频分段（或直接出画面轨），供 mux 合成。

## 2. 前置 / 下游
- **前置**：contact-sheet
- **下游**：mux
- 前置没「通过」不许接单；上游改动后，本工位要按系统「过期」提示重跑。

## 3. 输入

| # | 名称 | 路径 / 来源 | 格式 | 必填 | 说明 |
|---|---|---|---|---|---|
| 1 | 画面工程 + 时间线 | src/、src/assets/tl-zh.json | 工程 | 是 |  |
| 2 | 渲染规格 | workbench/HANDBOOK.md §0.1 | 规则 | 是 |  |

## 4. 输出（含 schema / 示例）

### 4.1 画面轨/分段

- 路径：`out/frames/zh/partNN.h264 或 out/<name>-template.mp4`
- 格式：h264/mp4
- 结构 / 字段：

```text
1080×1920 / 30fps / 帧数与时间线一致；分段 ≤300 帧便于续跑
```

## 5. 做法（接单模型的工作说明）

1. 读 HANDBOOK「阶段 10」；一次只跑一个重任务（渲染/Chromium/编码不并行）。
2. 分段 ≤ 300 帧；支持中断续跑（已渲过的段不重渲）。
3. GPU 可用时开（Chromium GPU=1）；先验证同一帧 GPU/CPU 逐像素一致。
4. 渲染完核对：帧数=时长×30、无丢帧、单帧抽查与 contact sheet 一致。

**任务包（接单时抄给自己）**

```text
你是「分段渲染」工位。只做这一站，不做别的站。
读：src/、src/assets/tl-zh.json；workbench/HANDBOOK.md §0.1
产出：out/frames/zh/partNN.h264 或 out/<name>-template.mp4
规则：见 workbench/HANDBOOK.md 对应阶段与 workbench/PROMPTS.md 对应模板；只写本工位产物，不覆盖旧版本。
交件：产出物 + 交接说明（见第 8 节），交前自跑本工位检查。
```

## 6. 合格标准

**自动检查（脚本）**

| 检查 id | 命令 | 检查什么 |
|---|---|---|
| `render-check` | `vwb render <项目> [--picture template/run]` | 帧数/时长/fps 正确、分段完整、可复现（同参数同结果） |

**人工确认**：无（自动检查通过即可）

## 7. 常见错误与退回条件

- 口播/素材没定稿就整片渲染 → 白渲（HANDBOOK 0.5）
- 并行跑两个渲染 → 机器卡死/结果不稳，退回串行
- 帧数与时间线不一致 → 检查 tl.duration 与渲染器 DURATION

## 8. 交接说明（交件时附什么）

- 分段/画面轨路径
- 帧数与耗时
- 复用缓存位置（续跑用）

---

> 本卡不依赖任何个人上下文：所有规则来自 `workbench/HANDBOOK.md` 与 `workbench/PROMPTS.md`；工具命令见第 6 节；拿不准的把问题一次列清，不猜。
