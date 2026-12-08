# 工位 14 · 交付归档（id: `archive`）

> **工位目的**：把成片、音频、文案、分镜、素材单、时间线、QC 打成一个可校验的交付包留档。

- 前置工位：qc
- 下游工位：无（终点）
- 确认点（🛑）：否
- 可并行：en

## 1. 工位目的
把成片、音频、文案、分镜、素材单、时间线、QC 打成一个可校验的交付包留档。

## 2. 前置 / 下游
- **前置**：qc
- **下游**：无；这是整条流水线的终点
- 前置没「通过」不许接单；上游改动后，本工位要按系统「过期」提示重跑。

## 3. 输入

| # | 名称 | 路径 / 来源 | 格式 | 必填 | 说明 |
|---|---|---|---|---|---|
| 1 | 母版 + QC 报告 | out/<母版>.mp4、out/check/ | mp4 + md/json | 是 |  |
| 2 | 各阶段产物 | stages/copy、storyboard、asset-spec、timeline、voice、mux | json/md | 是 |  |

## 4. 输出（含 schema / 示例）

### 4.1 交付包

- 路径：`deliver/<期号>-<lang>-<时间>/`
- 格式：目录
- 结构 / 字段：

```text
manifest.json（每个文件 sha256/bytes/版本号）+ README.md（规格 + 平台发布规格）+ video/ audio/ copy/ storyboard/ asset-spec/ timeline/ qc/ frames/
```

## 5. 做法（接单模型的工作说明）

1. 读 HANDBOOK「阶段 14」；vwb archive <项目> 打包含 manifest（每文件 sha256），vwb archive --verify 校验。
2. 只打包、不上传、不合 main、不对外发布；平台发布规格写进 README（抖音/视频号/B站/小红书）。
3. 归档记录写清：期号、版本、时长、QC 结论、sha256、归档位置。

**任务包（接单时抄给自己）**

```text
你是「交付归档」工位。只做这一站，不做别的站。
读：out/<母版>.mp4、out/check/；stages/copy、storyboard、asset-spec、timeline、voice、mux
产出：deliver/<期号>-<lang>-<时间>/
规则：见 workbench/HANDBOOK.md 对应阶段与 workbench/PROMPTS.md 对应模板；只写本工位产物，不覆盖旧版本。
交件：产出物 + 交接说明（见第 8 节），交前自跑本工位检查。
```

## 6. 合格标准

**自动检查（脚本）**

| 检查 id | 命令 | 检查什么 |
|---|---|---|
| `archive-check` | `vwb archive <项目>、vwb archive --verify <包目录>` | manifest 字段齐全、每文件 sha256 匹配、包含成片/QC/文案/分镜/素材单/时间线 |

**人工确认**：无（自动检查通过即可）

## 7. 常见错误与退回条件

- 上传/发布 → 严重违规
- 覆盖旧交付包 → 退回（新时间戳目录）
- manifest 缺 sha256 或校验不过 → 退回重打
- 缺 QC 报告或文案 → 退回

## 8. 交接说明（交件时附什么）

- 交付包路径 + manifest 摘要
- verify 结果
- 归档记录条目

---

> 本卡不依赖任何个人上下文：所有规则来自 `workbench/HANDBOOK.md` 与 `workbench/PROMPTS.md`；工具命令见第 6 节；拿不准的把问题一次列清，不猜。
