# 工位 05 · 工程搭建（id: `scaffold`）

> **工位目的**：从模板复制出这一期的工程骨架，把期号、标题、文案、品牌资源换成本期的。

- 前置工位：storyboard
- 下游工位：compose
- 确认点（🛑）：否
- 可并行：asset-spec、voice

## 1. 工位目的
从模板复制出这一期的工程骨架，把期号、标题、文案、品牌资源换成本期的。

## 2. 前置 / 下游
- **前置**：storyboard
- **下游**：compose
- 前置没「通过」不许接单；上游改动后，本工位要按系统「过期」提示重跑。

## 3. 输入

| # | 名称 | 路径 / 来源 | 格式 | 必填 | 说明 |
|---|---|---|---|---|---|
| 1 | 模板工程 | workbench/TEMPLATE/src（或本期专用模板 src） | 目录 | 是 |  |
| 2 | 本期文案 | stages/copy/<版本>/lines/zh.json | json | 是 |  |
| 3 | 本期期号/标题/App | stages/brief/<版本>/brief.md | 文本 | 是 |  |

## 4. 输出（含 schema / 示例）

### 4.1 本期工程

- 路径：`src/index.html、src/episode.json、src/assets/、src/lines/zh.json`
- 格式：目录
- 结构 / 字段：

```text
episode.json：series/ep/title/section/app/clips/exPlace/anchors；index.html 为确定性时间轴（renderAt(t) 只依赖 t）
```

## 5. 做法（接单模型的工作说明）

1. 读 HANDBOOK「阶段 5」；用模板复制，不改模板本身。
2. lines 与定稿逐字一致（去掉 | ^ 后 diff 为空）；episode.json 的期号/标题/片尾 App 换成本期的。
3. 清掉模板里上期的场景键/素材引用（grep 上期 key 应为空）。
4. 改过任何文字就重跑字体子集（make_font.py 或模板等价脚本），否则画面上缺字。

**任务包（接单时抄给自己）**

```text
你是「工程搭建」工位。只做这一站，不做别的站。
读：workbench/TEMPLATE/src（或本期专用模板 src）；stages/copy/<版本>/lines/zh.json；stages/brief/<版本>/brief.md
产出：src/index.html、src/episode.json、src/assets/、src/lines/zh.json
规则：见 workbench/HANDBOOK.md 对应阶段与 workbench/PROMPTS.md 对应模板；只写本工位产物，不覆盖旧版本。
交件：产出物 + 交接说明（见第 8 节），交前自跑本工位检查。
```

## 6. 合格标准

**自动检查（脚本）**

| 检查 id | 命令 | 检查什么 |
|---|---|---|
| `scaffold-check` | `vwb scaffold <项目> --src <模板src>` | episode.json 期号/标题已换、lines diff 为空、无上期键残留、字体已重生成 |

**人工确认**：无（自动检查通过即可）

## 7. 常见错误与退回条件

- 直接改模板而不复制 → 影响以后所有期，退回
- 改字没重跑字体 → 画面缺字，退回
- episode.json 还写着上期期号/App → 退回

## 8. 交接说明（交件时附什么）

- src/ 工程版本
- 模板来源与改动清单
- 字体重生成记录

---

> 本卡不依赖任何个人上下文：所有规则来自 `workbench/HANDBOOK.md` 与 `workbench/PROMPTS.md`；工具命令见第 6 节；拿不准的把问题一次列清，不猜。
