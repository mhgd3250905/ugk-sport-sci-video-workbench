# W8（第 1 批）· 补齐 4 个空阶段：素材单 / 工程搭建 / 画面合成 / 关键帧自查

> 背景：14 个阶段里 `asset-spec`、`scaffold`、`compose`、`contact-sheet` 之前只有登记表没有实现，
> 工作台只能从分镜直接跳到配音。这批把它们补齐，**从分镜到渲染之间不再有断档**。
> （`en` 英文版与 `archive` 交付归档留第 2 批。）

## 一、新增命令

```bash
vwb asset-spec ep05                 # 从分镜逐行抽素材 → 保存新版本 → 进「待开哥确认」
vwb scaffold ep05 --src <TEMPLATE/src>   # 复制 TEMPLATE 工程骨架到项目 src/template
vwb compose ep05 --src <TEMPLATE/src>    # 写渲染器认识的 assets/tl-zh.json + 清单
vwb contact-sheet ep05 --src <TEMPLATE/src> [--times 5,20,40]   # 抽 6 帧拼图自查
```

## 二、实现要点

| 阶段 | 做了什么 | 关键决定 |
|---|---|---|
| **asset-spec**（确认点） | 从分镜逐行抽「要什么素材」，与盘上已有对账，产出 `asset-spec.md` + `.json`，**保存即进 needs_review** | `现成素材`/空素材不算缺口；缺的按顺序列出，可直接甩给 Pose-Hub |
| **scaffold** | 把 TEMPLATE `src` 复制成项目 `src/template`（跳过 frames/out/`__pycache__`） | 不复制产物；`episode.json` 的期号/标题写进清单 |
| **compose** | 时间线 + 文案 → `assets/tl-zh.json`，写 `compose.json` 清单 | **beats 数量沿用模板期望值**（少一个模板取 `bs[9]` 就崩）；`^` 当分隔符（否则漏进字幕） |
| **contact-sheet** | 在整片渲染前，用真渲染器抽 6 帧（默认场景中点）拼 3×2 sheet | 出图来自 `index.html` 而不是成片截图，所以能在渲整片前发现问题 |

## 三、冒烟结果（`ep99-smoke`，真跑）

```
1) asset-spec  → ✓ v001：6 条（已就绪 0 · 缺 6），进「待开哥确认」
2) scaffold    → ✓ v001：EP.04 模板骨架就位（有 assets/）
3) compose     → ✓ v001：17.601s · 6 场景 · 14 条字幕 · pose 资产有
4) contact-sheet → ✓ v001：6 帧（1.14 / 3.91 / 6.67 / 9.76 / 13.08 / 16.2 s），拼图 0.9s 出图
5) approve asset-spec → 已定
状态：7/14 → **12/14 已定**（README 里 14 阶段现状表已更新）
```

![关键帧自查拼图](https://github.com/mhgd3250905/ugk-sport-sci-video-workbench/blob/w8/stages/docs/screenshots/w8/01-contact-sheet.jpg?raw=true)

## 四、测试

- 新增 `packages/core/test/w8-stages.test.js`（5 项）：素材单抽取与缺口判定、空分镜不报错、
  tl-zh 资产（场景/节拍/字幕、`^` 不进字幕、静音场景无字幕）、无模板形状时兜底 6 拍、抽帧时间点（场景中点/兜底均分/空时间线）。
- core **120 → 125** 全绿；plugin 21 全绿。

## 五、文档

- `packages/core/README.md` 新增「素材单 / 工程搭建 / 画面合成 / 关键帧自查（W8）」一节
- `docs/HANDOFF.md` 新增**两条硬规矩**（Hark 要求）：
  1. 开分支前先 `git fetch`，基线用 `origin/main` 而不是本地 `main`（W7 就因本地 main 落后，重启后把旧 bug 加载回来了）；
  2. 重启 DSH 前确认工作树就是主线代码（插件是 `link:`，重启直接加载工作树），并记下 `git rev-parse --short HEAD`
  - 另加「14 阶段实现现状」表
- `docs/KNOWN-ISSUES.md`：+N16（跨期混搭时关键帧首帧文字重影，未在同一期资产下复测）、+E6（en/archive 未实现）

## 六、还没做

- **英文版（en）**：需要英文文案、英文音色（AndrewNeural +4%）、en 版时间线与成片。
- **交付归档（archive）**：把成片/QC/文案/分镜/时间线/素材清单打成一个交付包 + manifest，写平台规格说明。
- 界面入口：这四步目前只有 CLI/接口层，UI 还没放按钮（下一批一起做）。
- 首帧文字重影（N16）：用同一期资产复测后再判断要不要修。
