# 工位 08 · 画面合成（按分镜编排画面）（id: `compose`）

> **工位目的**：按分镜表和定稿口播，把动作素材、叠加线、文字、箭头编排成一条可确定性出帧的画面工程。

- 前置工位：timeline、scaffold、asset-spec
- 下游工位：contact-sheet
- 确认点（🛑）：否

## 1. 工位目的
按分镜表和定稿口播，把动作素材、叠加线、文字、箭头编排成一条可确定性出帧的画面工程。

## 2. 前置 / 下游
- **前置**：timeline、scaffold、asset-spec
- **下游**：contact-sheet
- 前置没「通过」不许接单；上游改动后，本工位要按系统「过期」提示重跑。

## 3. 输入

| # | 名称 | 路径 / 来源 | 格式 | 必填 | 说明 |
|---|---|---|---|---|---|
| 1 | 时间线 | src/assets/tl-zh.json | json | 是 |  |
| 2 | 分镜素材表 | stages/storyboard/<版本>/storyboard.md | markdown | 是 |  |
| 3 | 素材（动作序列 / keypoints / 道具 / App 帧） | src/assets/pose/、assets/kp-*.json、assets/app/ | webp/json | 是 |  |
| 4 | 本期工程 | src/index.html、src/episode.json | 工程 | 是 |  |
| 5 | （示例）模板工程 | workbench/TEMPLATE/src | 工程 | 否 | 只作写法示例，不是唯一路径；任何能确定性出帧的渲染器都可以 |

## 4. 输出（含 schema / 示例）

### 4.1 可确定性出帧的画面工程

- 路径：`src/index.html（或等价渲染器）+ src/assets/`
- 格式：工程
- 结构 / 字段：

```text
渲染器必须满足：给定 t（秒）必出同一帧；不依赖 Date.now()/Math.random()；场景、字幕、节拍都从 tl 读
```
- 示例：

```text
index.html?t=37.9 → 同一张帧（可重复）
```

### 4.2 画面资产清单

- 路径：`src/assets/pose.json、slots.json、app.json`
- 格式：json
- 结构 / 字段：

```text
pose.json: {actions:{id:{frames,fps,step,box,hands?,revision}}}; slots/app 同构
```

## 5. 做法（接单模型的工作说明）

1. 读 HANDBOOK「阶段 8」与「布局安全区」：人物/手在 y≈600–1270，字幕从 y≈1272 起，右侧留平台按钮区。
2. 确定性：`renderAt(t)` 只依赖 t；随机用固定 hash；所有场景/节拍从 tl（S[key]/B[key]）读，不写死时间。
3. 素材驱动：讲解型动作不要让它自己循环播；按口播驱动（「说到这句才前倾，然后停在定格」）。
4. 叠加线/箭头/圈：点位从 keypoints 读（坐标 = px/720），不要手量；A 全景→B 近景要相位连续，切点不晚于下压拍。
5. 素材主体被画框截断的边做 20% alpha 渐隐，不要出现画面中间的硬边。
6. 改过任何文字要重跑字体子集；单帧预览 `?t=…&guides=1` 无报错、每个 key 都有场景。
7. 画面里不能出现手绘示意图/静帧切换；禁词同样适用于画面上出现的文字。

**任务包（接单时抄给自己）**

```text
你是「画面合成（按分镜编排画面）」工位。只做这一站，不做别的站。
读：src/assets/tl-zh.json；stages/storyboard/<版本>/storyboard.md；src/assets/pose/、assets/kp-*.json、assets/app/；src/index.html、src/episode.json；workbench/TEMPLATE/src
产出：src/index.html（或等价渲染器）+ src/assets/；src/assets/pose.json、slots.json、app.json
规则：见 workbench/HANDBOOK.md 对应阶段与 workbench/PROMPTS.md 对应模板；只写本工位产物，不覆盖旧版本。
交件：产出物 + 交接说明（见第 8 节），交前自跑本工位检查。
```

## 6. 合格标准

**自动检查（脚本）**

| 检查 id | 命令 | 检查什么 |
|---|---|---|
| `compose-check` | `vwb compose <项目> --src <模板src>` | 每 key 有场景、画面工程可确定性出帧（同 t 同帧）、叠加点来自 keypoints、画面文字无禁词 |

**人工确认**：无（自动检查通过即可）

## 7. 常见错误与退回条件

- 画面里出现手绘/静图切换 → 退回
- 同 t 两次出的帧不一样（用了随机/时间）→ 退回
- 叠加点手量、和关节对不上 → 退回
- 画面文字出现禁词 → 退回（和文案同标准）
- 素材主体硬边出现在画面中间 → 退回

## 8. 交接说明（交件时附什么）

- 画面工程版本
- 使用的素材清单（id/frames/box/revision）
- 单帧预览截图（每 key 一张）
- 确定性验证记录（同 t 同帧）

---

> 本卡不依赖任何个人上下文：所有规则来自 `workbench/HANDBOOK.md` 与 `workbench/PROMPTS.md`；工具命令见第 6 节；拿不准的把问题一次列清，不猜。
