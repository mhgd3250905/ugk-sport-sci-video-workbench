# 工位 04 · 3D 动作素材单（id: `asset-spec`）

> **工位目的**：把分镜里「需新做」的动作一次性写成机器能直接做的素材单，并先过样帧。

- 前置工位：storyboard
- 下游工位：timeline、compose
- 确认点（🛑）：**是**（结果必须用户点头）
- 可并行：scaffold、voice

## 1. 工位目的
把分镜里「需新做」的动作一次性写成机器能直接做的素材单，并先过样帧。

## 2. 前置 / 下游
- **前置**：storyboard
- **下游**：timeline、compose
- 前置没「通过」不许接单；上游改动后，本工位要按系统「过期」提示重跑。

## 3. 输入

| # | 名称 | 路径 / 来源 | 格式 | 必填 | 说明 |
|---|---|---|---|---|---|
| 1 | 分镜里的需新做清单 | stages/storyboard/<版本>/storyboard.md | markdown | 是 |  |
| 2 | 素材格式要求 | workbench/HANDBOOK.md §4.1 | 规则 | 是 |  |
| 3 | 写单提示词 | workbench/PROMPTS.md 模板 C | 提示词 | 是 |  |
| 4 | PoseHub catalog（能复用/查已有动作） | vwb posehub catalog | json | 是 |  |

## 4. 输出（含 schema / 示例）

### 4.1 素材单（派单原文）

- 路径：`stages/asset-spec/<版本>/asset-spec.md（+ asset-spec.json）`
- 格式：markdown + json
- 结构 / 字段：

```text
每个素材写：分支与交付位置 / 格式(720×1440 30fps 上RGB下alpha) / 机位(side,q34,A,B) / 动作状态 / 几何角度 / 主被动 / 每段秒数 / 循环 / 只动哪里 / keypoints / index.json 字段 / 样帧流程
```
- 示例：

```text
id: t-supported-db-pronation-A；camera: A；几何：前臂水平搭凳、手腕悬出边沿、只动手腕 45°；首静 0.5s / 下 2s / 停 0.5s / 回 2s
```

### 4.2 到货素材

- 路径：`assets/ 或 media/<素材目录>/`
- 格式：rgb-alpha mp4 / webp 序列 + index.json / keypoints

## 5. 做法（接单模型的工作说明）

1. 读 HANDBOOK §4.1：素材单必须一次写死规格（EP.03 一次过就是因为写全）。
2. 每条写清分支与交付位置、格式、机位、动作状态（这一期要的状态，不是标准完成态）、几何角度、主被动、每段秒数、循环、只动哪里、keypoints、index.json 字段。
3. 样帧先行：先让对方发 2–4 张关键姿势样帧，你按 PROMPTS.md 模板 E 自审（方向/夸张度/口播一致/关节反折穿模）。
4. 自审过了把样帧交用户（🛑）；用户过了才让出整段。同一效果改两轮还不行 → 停下问用户换画法。
5. 到货抽查：sha256 / 尺寸 / 帧数 / keypoints / 方向抽查；用 vwb import-assets 或 vwb posehub import 导入并记录来源（pack + rev + catalog sha）。
6. 等素材期间用占位接好全片（深色底 + 「待渲染：<文件>」），不跑 1080 整片。

**任务包（接单时抄给自己）**

```text
你是「3D 动作素材单」工位。只做这一站，不做别的站。
读：stages/storyboard/<版本>/storyboard.md；workbench/HANDBOOK.md §4.1；workbench/PROMPTS.md 模板 C；vwb posehub catalog
产出：stages/asset-spec/<版本>/asset-spec.md（+ asset-spec.json）；assets/ 或 media/<素材目录>/
规则：见 workbench/HANDBOOK.md 对应阶段与 workbench/PROMPTS.md 对应模板；只写本工位产物，不覆盖旧版本。
交件：产出物 + 交接说明（见第 8 节），交前自跑本工位检查。
```

## 6. 合格标准

**自动检查（脚本）**

| 检查 id | 命令 | 检查什么 |
|---|---|---|
| `asset-spec-check` | `vwb asset-spec <项目>` | 每条素材字段齐全、几何/秒数/机位/keypoints 不缺项 |
| `assets-check` | `vwb assets <项目>` | 分镜要的素材是否到位、sha256/尺寸/帧数是否匹配 |

**人工确认**：样帧必须用户看过（🛑；approve 前必须有 sample-review.json 记录）

## 7. 常见错误与退回条件

- 写「标准动作」而不写这期要的状态 → 退回
- 样帧没过就催整段 → 退回
- 到货 sha256/尺寸/帧数不符 → 拒收并让对方重出
- 素材单里出现「随便一个」「看情况」这类含糊要求 → 退回
- 未经样帧确认就 approve → 系统会拦（必须有 sample-review）

## 8. 交接说明（交件时附什么）

- 素材单版本 + 派单原文
- 样帧与自审结论
- 到货清单（id/frames/box/revision/sha256）
- 占位替换说明

---

> 本卡不依赖任何个人上下文：所有规则来自 `workbench/HANDBOOK.md` 与 `workbench/PROMPTS.md`；工具命令见第 6 节；拿不准的把问题一次列清，不猜。
