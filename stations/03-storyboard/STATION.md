# 工位 03 · 分镜素材表（id: `storyboard`）

> **工位目的**：把定稿口播逐句变成画面：每句用什么素材、怎么动、叠加什么字和箭头。

- 前置工位：copy
- 下游工位：asset-spec、scaffold、compose
- 确认点（🛑）：否
- 可并行：voice

## 1. 工位目的
把定稿口播逐句变成画面：每句用什么素材、怎么动、叠加什么字和箭头。

## 2. 前置 / 下游
- **前置**：copy
- **下游**：asset-spec、scaffold、compose
- 前置没「通过」不许接单；上游改动后，本工位要按系统「过期」提示重跑。

## 3. 输入

| # | 名称 | 路径 / 来源 | 格式 | 必填 | 说明 |
|---|---|---|---|---|---|
| 1 | 定稿文案 | stages/copy/<版本>/lines/zh.json | json | 是 |  |
| 2 | 素材库目录 | PoseHub catalog（vwb posehub catalog）＋ 上期 media/ | 清单 | 是 |  |
| 3 | 写作提示词 | workbench/PROMPTS.md 模板 D | 提示词 | 是 |  |

## 4. 输出（含 schema / 示例）

### 4.1 分镜素材表

- 路径：`stages/storyboard/<版本>/storyboard.md`
- 格式：markdown 表格
- 结构 / 字段：

```text
| # | key | 时间 (s) | 口播 | 画面（全部连续动画） | 素材 id / 来源 | 状态 |
```
- 示例：

```text
| 6 | ex1 | 37.75–43.92 | 第一个，单头哑铃内旋。… | A 全景 ≤2 s → B 近景按口播驱动下→停→回；方向提示「往左倒 ←」 | t-supported-db-pronation-A / -B | 需新做 |
```

## 5. 做法（接单模型的工作说明）

1. 读 HANDBOOK「阶段 3」；先查素材库能不能复用（PoseHub catalog、上期 media/），能复用就不新做。
2. 每个 key 一行：画面必须与口播字面一致（口播说撑地，画面必须撑地）。
3. 「全部连续动画」：不允许手绘示意图、不允许几张静图切换冒充动画。
4. 错误/正确对比要同机位、同裁切、逐帧对齐，只差一个部位，错误夸张到一眼可见。
5. 标出「需新做」的素材 id，交给阶段 4；时间列先写「—」，时间线出来后回填。
6. 需要时用 PROMPTS.md 模板 D 起稿，但逐行核对是硬要求。

**任务包（接单时抄给自己）**

```text
你是「分镜素材表」工位。只做这一站，不做别的站。
读：stages/copy/<版本>/lines/zh.json；PoseHub catalog（vwb posehub catalog）＋ 上期 media/；workbench/PROMPTS.md 模板 D
产出：stages/storyboard/<版本>/storyboard.md
规则：见 workbench/HANDBOOK.md 对应阶段与 workbench/PROMPTS.md 对应模板；只写本工位产物，不覆盖旧版本。
交件：产出物 + 交接说明（见第 8 节），交前自跑本工位检查。
```

## 6. 合格标准

**自动检查（脚本）**

| 检查 id | 命令 | 检查什么 |
|---|---|---|
| `storyboard-check` | `vwb storyboard <项目>` | 每句都有画面、无手绘/静帧、素材 id 存在、需新做清单完整 |

**人工确认**：有新画法/新结构时给人看一眼（非固定确认点）

## 7. 常见错误与退回条件

- 画面与口播字面不一致 → 退回
- 手绘/静帧切换/几张小图轮播 → 退回
- 漏写「需新做」素材 → 阶段 4 无输入
- 逐句画面都一样、没有节拍 → 退回

## 8. 交接说明（交件时附什么）

- storyboard.md 版本号
- 复用素材清单
- 需新做素材清单（进阶段 4）
- 时间列待回填标记

---

> 本卡不依赖任何个人上下文：所有规则来自 `workbench/HANDBOOK.md` 与 `workbench/PROMPTS.md`；工具命令见第 6 节；拿不准的把问题一次列清，不猜。
