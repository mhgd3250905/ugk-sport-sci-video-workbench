# 工位 07 · 时间线（id: `timeline`）

> **工位目的**：把配音、场景、字幕、节拍排进同一条时间轴，让画面和口播严格对齐。

- 前置工位：voice、asset-spec
- 下游工位：compose
- 确认点（🛑）：否

## 1. 工位目的
把配音、场景、字幕、节拍排进同一条时间轴，让画面和口播严格对齐。

## 2. 前置 / 下游
- **前置**：voice、asset-spec
- **下游**：compose
- 前置没「通过」不许接单；上游改动后，本工位要按系统「过期」提示重跑。

## 3. 输入

| # | 名称 | 路径 / 来源 | 格式 | 必填 | 说明 |
|---|---|---|---|---|---|
| 1 | 配音清单与音频 | stages/voice/<版本>/ | json + wav | 是 |  |
| 2 | 分镜素材表 | stages/storyboard/<版本>/storyboard.md | markdown | 是 |  |
| 3 | 节奏参数 | workbench/HANDBOOK.md §7（LEAD/TAIL/MINAFTER） | 规则 | 是 |  |

## 4. 输出（含 schema / 示例）

### 4.1 时间线资产

- 路径：`src/assets/tl-zh.json（或项目 timeline 版本目录）`
- 格式：json
- 结构 / 字段：

```text
{duration, scenes:{key:[start,end]}, voice:[{key,file,start,dur,speech}], subs:[[text,start,end,key]], beats:{key:[每个 | 和 ^ 的时间]}}
```
- 示例：

```text
{"duration":78.611,"scenes":{"hook":[0,5.122],...},"beats":{"hook":[0.349,0.919,...]}}
```

## 5. 做法（接单模型的工作说明）

1. 读 HANDBOOK「阶段 7」；用 vwb timeline --build 按配音重建，必要时在界面上拖段边界。
2. 节奏参数：LEAD（句首留白，hook 0.4）、TAIL（句尾 0.15）、MINAFTER（演示动作要跑完至少留的时间）。
3. beats 必须包含每个 `|` 和 `^` 的时间点（`^` 不进字幕但进 beats）；字幕时间不能前后重叠。
4. 校验：duration ≤ 90s、tag 场景 ≤ 3s、演示动作段够时间做完；把时间回填进 storyboard.md。

**任务包（接单时抄给自己）**

```text
你是「时间线」工位。只做这一站，不做别的站。
读：stages/voice/<版本>/；stages/storyboard/<版本>/storyboard.md；workbench/HANDBOOK.md §7（LEAD/TAIL/MINAFTER）
产出：src/assets/tl-zh.json（或项目 timeline 版本目录）
规则：见 workbench/HANDBOOK.md 对应阶段与 workbench/PROMPTS.md 对应模板；只写本工位产物，不覆盖旧版本。
交件：产出物 + 交接说明（见第 8 节），交前自跑本工位检查。
```

## 6. 合格标准

**自动检查（脚本）**

| 检查 id | 命令 | 检查什么 |
|---|---|---|
| `timeline-check` | `vwb timeline <项目>` | duration ≤90s、tag ≤3s、每场景有起止、字幕不重叠、beats 与 |^ 数量一致 |

**人工确认**：无（自动检查通过即可）

## 7. 常见错误与退回条件

- beats 少首块起点/少 `^` → 画面节拍错位，退回
- 字幕前后重叠 → 重影，退回
- 演示动作段太短、动作没做完就切走 → 调 MINAFTER
- 手动拖边界后没保存新版本 → 用旧版本继续，退回

## 8. 交接说明（交件时附什么）

- timeline 版本号
- duration
- 每段起止与 beats 数量
- storyboard 时间回填记录

---

> 本卡不依赖任何个人上下文：所有规则来自 `workbench/HANDBOOK.md` 与 `workbench/PROMPTS.md`；工具命令见第 6 节；拿不准的把问题一次列清，不猜。
