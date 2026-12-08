# 工位 06 · 配音（id: `voice`）

> **工位目的**：把定稿口播逐句合成中文配音，并产出词级时间戳供时间线与字幕用。

- 前置工位：copy
- 下游工位：timeline、mux
- 确认点（🛑）：否
- 可并行：asset-spec、scaffold

## 1. 工位目的
把定稿口播逐句合成中文配音，并产出词级时间戳供时间线与字幕用。

## 2. 前置 / 下游
- **前置**：copy
- **下游**：timeline、mux
- 前置没「通过」不许接单；上游改动后，本工位要按系统「过期」提示重跑。

## 3. 输入

| # | 名称 | 路径 / 来源 | 格式 | 必填 | 说明 |
|---|---|---|---|---|---|
| 1 | 定稿文案 | stages/copy/<版本>/lines/zh.json | json | 是 |  |
| 2 | 配音参数 | workbench/HANDBOOK.md §0.1（zh-CN-YunjianNeural +6% −2Hz） | 规则 | 是 |  |

## 4. 输出（含 schema / 示例）

### 4.1 逐句音频 + 词边界

- 路径：`stages/voice/<版本>/voice/zh/NN-<key>.wav、NN-<key>.words.json`
- 格式：wav + json
- 结构 / 字段：

```text
words.json：{precision:"word|sentence|chars", words:[{text,t0,t1}]}
```

### 4.2 配音清单

- 路径：`stages/voice/<版本>/voice.json`
- 格式：json
- 结构 / 字段：

```text
{lang,voice,rate,pitch,lines:[{key,file,words,hash,status,rate,pitch,durationSeconds}],todo,totalSeconds}
```

## 5. 做法（接单模型的工作说明）

1. 读 HANDBOOK「阶段 6」；参数固定 zh-CN-YunjianNeural +6% / −2Hz，不换声线、不用开源 TTS。
2. 只重配改动的句子：没改的句子 hash 不变要复用；改了 hash 自动重配。
3. 片尾 tag 是静音行（silent=2.6），不配音。
4. 合成失败会重试；仍失败查网络/代理，不要换声线。
5. 配完抽听改动句；核对每句一个 wav、词边界存在。

**任务包（接单时抄给自己）**

```text
你是「配音」工位。只做这一站，不做别的站。
读：stages/copy/<版本>/lines/zh.json；workbench/HANDBOOK.md §0.1（zh-CN-YunjianNeural +6% −2Hz）
产出：stages/voice/<版本>/voice/zh/NN-<key>.wav、NN-<key>.words.json；stages/voice/<版本>/voice.json
规则：见 workbench/HANDBOOK.md 对应阶段与 workbench/PROMPTS.md 对应模板；只写本工位产物，不覆盖旧版本。
交件：产出物 + 交接说明（见第 8 节），交前自跑本工位检查。
```

## 6. 合格标准

**自动检查（脚本）**

| 检查 id | 命令 | 检查什么 |
|---|---|---|
| `voice-check` | `vwb voice <项目>（--plan 查看计划）` | 每句都有音频/静音、未改句复用、hash 记录、失败重试 |

**人工确认**：无（自动检查通过即可）

## 7. 常见错误与退回条件

- 文案没定稿就配音 → 退回（HANDBOOK 0.5）
- 改了文案没重配（hash 未变说明没改到）→ 检查 lines 是否真的保存
- edge-tts 403/失败就换声线 → 不允许；查网络再重试
- 漏配 tag 静音 → 时间线片尾缺失，退回

## 8. 交接说明（交件时附什么）

- voice 版本号
- 改动句清单（哪些重配）
- 总时长
- 词边界精度说明（word/sentence）

---

> 本卡不依赖任何个人上下文：所有规则来自 `workbench/HANDBOOK.md` 与 `workbench/PROMPTS.md`；工具命令见第 6 节；拿不准的把问题一次列清，不猜。
