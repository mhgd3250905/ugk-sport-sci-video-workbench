# @ugk/vwb-core · 短视频工作台核心库与 CLI

纯 Node（ESM）实现，**不依赖 DeepSeek Harness**。任何 agent、任何模型、或者你自己在终端里，都能用 `vwb` 把一期片子从头做到尾。

DSH 插件（`packages/dsh-plugin`）只是这层的薄适配：UI 读写的东西，CLI 全都能做。

---

## 1. 装什么、怎么跑

**先装依赖**（干净克隆必须这一步：插件通过工作区包名 `@ugk/vwb-core` 引用本包，
不 install 就没有 `node_modules` 链接，插件测试会报 `Cannot find package '@ugk/vwb-core'`）：

```bash
pnpm install          # 仓库根执行；Node ≥ 20.11
pnpm test             # 等价于 pnpm --dir packages/core test
```

然后：

```bash
# 不需要额外依赖，Node ≥ 20.11 直接跑
node packages/core/bin/vwb.js --help

# 或者从仓库根
pnpm vwb --help
pnpm doctor          # 本机自检
```

---

## 2. 目录与文件

```
packages/core/
├── bin/vwb.js            # CLI 入口（薄壳）
├── src/
│   ├── env.js            # 根目录解析 + 子进程环境注入（C 盘一字节都不写）
│   ├── exec.js           # 统一 spawn：日志、超时、取消、结构化结果
│   ├── atomic.js         # 原子 JSON/文本读写
│   ├── project.js        # 项目模型 + 14 阶段状态机
│   ├── versions.js       # 版本留档（v001/v002… 永不覆盖）
│   ├── queue.js          # 持久化重任务队列（全局串行、心跳、超时、中断续跑）
│   ├── seed.js           # 从 TEMPLATE 播种一期
│   ├── cli.js            # 命令行实现
│   └── stages/
│       ├── index.js      # 14 阶段 + 检查的注册表（契约的唯一来源）
│       ├── copy-check.js # 文案自检（check_copy.py 的等价实现）
│       └── runner.js     # 阶段/检查执行入口
├── test/                 # node:test，单测 + CLI 端到端
└── testing/helpers.js    # 测试辅助（临时目录全部落 E 盘）
```

---

## 3. 数据面（全部落盘，插件不持有不可重建状态）

默认 `projectsRoot = E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/projects`

```
<projectsRoot>/<slug>/
  project.json                 # 元数据 + 每阶段状态 + 当前版本指针（唯一事实来源）
  stages/<stage>/v001/ v002/…  # 每次产出新目录，永不覆盖；current 只是指针
  stages/copy/checks/<stamp>/  # 自动检查的报告（不改内容，只改状态）
  queue/ logs/                 # 项目侧记录
<projectsRoot>/.queue/         # 全局队列：jobs/<id>.json、logs/、queue.json、runner.lock
```

阶段状态只有五种：`todo`（待定）/ `running`（进行中）/ `needs_review`（待开哥确认）/ `done`（已定）/ `failed`（跑挂了）。

---

## 4. 常用命令

```bash
# 从仓库模板起一期（会自动播种选题三件套 / EP 示例文案 / 分镜）
vwb new ep05 --title "手腕训练" --episode EP.05 --from-template

# 看 14 个阶段的状态、阻塞原因、下一个该干什么
vwb status ep05

# 选题三件套：直接写 / 补登（会自动生成新版本，旧版不动）
vwb brief ep05 --audience "练 1–2 年的 bboy" --thesis "手腕扛全身重量" \
               --hook "你的手腕可能一直没练过" --app "手腕训练助手"

# 跑文案自检（字数 / 估算时长 / 禁词 / 风格）
vwb run copy-check ep05

# 文案：看当前版本 / 保存新版本 / 只看指标 / 版本对比
vwb copy ep05
vwb copy-save ep05 --file lines-v2.json --note "第二版精简"
vwb copy-analyze ep05 --file draft.json          # 不落盘，只算指标与问题
vwb diff copy ep05 --from v001 --to v002

# 分镜：看当前（能解析 TEMPLATE 的表头）/ 保存新版本
vwb storyboard ep05
vwb storyboard-save ep05 --file rows.json --note "补了两行"

# 配音：按计划合成（`--plan` 只看计划；改过的句子才重配）
vwb voice ep05
vwb voice ep05 --plan

# 时间线：按配音时长排出 13 段；--build 重建并保存新版本
vwb timeline ep05
vwb timeline ep05 --build

# 素材：扫 media/ assets/ asset-spec 三处，与分镜对账缺哪些
vwb assets ep05

# 混音：tighten 停顿 → 重建时间线 → 拼音频 → 响度归一（−14 LUFS / TP −1.5）
vwb mix ep05

# 渲一版成片（1080×1920/30fps/x264 crf18…），并均匀抽 6 帧
vwb render ep05

# 成片质检（21 项规格/响度/完整性，逐项绿红）
vwb qc ep05

# 看当前成片与混音状态
vwb final ep05

# 模型：写文案 / 审文案 / 写分镜表 / 写素材单（只出草稿，不自动落盘）
vwb model write-copy ep05 --comment "开哥要求更短"
vwb model review-copy ep05
vwb model storyboard ep05

# 开哥确认点：通过 → 已定；退回 → 进行中（必须写原因）
vwb approve brief --note "可以，按这个来"
vwb reject copy --note "第二句太书面，改口语"
vwb history ep05                 # 最近 20 条通过/退回/执行记录

# 导入一版新文案（自动成为 v002，旧版不动）
vwb import copy script-v2-lines.md ep05
vwb versions copy ep05
vwb set-current copy v001 ep05

# 重任务队列（渲染、批量配音、混音、质检将来都走这里）
vwb queue add --label "整片渲染" --timeout 3600000 -- ffmpeg -i in.mp4 out.mp4
vwb queue run
vwb queue list
vwb queue cancel <id>
vwb queue resume <id>      # interrupted / failed 之后续跑

# 本机自检 + 导出快照
vwb doctor
vwb export ep05
```

所有命令都支持 `--json`，给 agent 与插件用。

---

## 5. 四条铁律（代码里已落地，测试里已覆盖）

### 5.1 C 盘一字节都不写（Windows）

`env.js` 在**每次 spawn 子进程**时注入：

```
TEMP / TMP / TMPDIR        → <cacheRoot>/tmp
PIP_CACHE_DIR              → <cacheRoot>/pip
PLAYWRIGHT_BROWSERS_PATH   → E:/DevCaches/playwright
npm_config_cache           → <cacheRoot>/npm
YARN_CACHE_FOLDER / HF_HOME / TORCH_HOME / UV_CACHE_DIR → <cacheRoot>/…
```

不修改系统或用户环境变量，只影响工作台自己的子进程。同时强制 `PYTHONUTF8=1` /
`PYTHONIOENCODING=utf-8`——中文 Windows 上 python 默认用 GBK 读文件，而 TEMPLATE 里
10 个脚本、约 20 处 `open()` 没写 encoding，不设这两个变量会直接 `UnicodeDecodeError`。
**非 Windows** 平台默认落 `~/.vwb/{projects,cache}`，且不做盘符拦截（盘符判定用
`path.win32`，只在 Windows 生效）。

### 5.2 时间一律 Asia/Shanghai（+08:00）

`src/time.js` 是唯一口径：CLI、检查报告、看板、队列列表都按 +08:00 显示；
`project.json` 内部仍存 ISO UTC（`createdAt`/`history[].at`），换机器、换时区都不乱。
目录名（检查批次、导出快照）也用上海时间戳。

### 5.3 永不覆盖旧版

任何阶段产出都走 `createVersion()`：扫描磁盘上已有的 `vNNN`，取最大 +1，新目录写入，`current` 只挪指针。手工塞进 `v007` 后下次自动是 `v008`。

### 5.4 重任务全局串行、可中断续跑

队列用 `runner.lock` 保证同一时刻只有一个 runner；每个任务 1s 心跳；进程被杀后下次 `recover()` 把心跳过期的任务标成 `interrupted`，`resume` 即可续跑。`ctx.jobs`（DSH 侧的 jobs 面板）将来只用来**显示**这里的进度，真状态以磁盘为准。

---

## 6. 文案自检口径

与 `TEMPLATE/tools/check_copy.py` 完全一致（python 仍是权威口径，改动要两边同步）：

- 计字：汉字 1 字；英文单词/数字串 1 字；标点与 `|` `^` 不计。
- 时长：`口播秒 = 字数 / CPS(5)`，总长 = 口播 + 每句 0.35 s + **示范动作数 × 2.5 s** + 片尾 Tag(3 s)。
  - 示范动作数默认从 lines 的 key 自动识别（`ex1`/`ex2`/… 或 `demo*`），也可 `--demo-actions N`、`--demo-sec S` 覆盖。
- 预算：总长 ≤ 90 s，全稿 ≤ 410 字；单句 > 45 字提示拆句。
- 硬禁词 25 个（医疗/疗效类）出现即 FAIL；软警告 17 类只提示。

EP.05 示例：309 字 / 口播 61.8 s / 示范动作 3 个（+7.5 s）/ 估算 76.5 s → PASS。

---

## 7. 模型调用（W3）

模型入口在 `src/llm.js`，**provider-agnostic**：

- **DSH 里**：插件启动时把 `ctx.llm.stream` 包一层注册进来，用的是开哥当前选的模型与凭据，不用另配 key；
- **命令行下**：走 OpenAI 兼容 HTTP，配置全部来自环境变量（**绝不写进仓库**）：
  `VWB_LLM_API_KEY`（必需）、`VWB_LLM_BASE_URL`（默认 `https://api.deepseek.com/v1`）、`VWB_LLM_MODEL`（默认 `deepseek-chat`）。

提示词全部在 `prompts/`（STYLE + 写稿/审稿/分镜/素材单），代码里不散写；改文风只改 `.md`。
模型输出**一律是草稿**：不自动落盘，界面/CLI 确认后再 `copy-save` / `storyboard-save` 成新版本。

## 8. 配音与时间线（W4）

- **配音**：`python -m edge_tts`（本机没有 `edge-tts` 命令）逐句合成 → `ffmpeg` 转 48 kHz 单声道 wav，
  中文 `zh-CN-YunjianNeural` +6% / −2Hz。每句文本算 hash：**没改过的句子复用旧音频**，只有改过的才重配。
  产物 `stages/voice/vNNN/voice/zh/NN-key.wav` + `voice.json`（真实时长由 ffprobe 量）。
- **时间线**：一句一段，首尾相接，段间留 0.35 s（静音句用自己的秒数）。
  保存 = 新版本；界面拖动边界写回的就是新版本。分析会报重叠 / 零时长 / 缺素材 / 未对齐分镜。
- **波形**：`computePeaks()` 直接读 WAV PCM，压成 N 个峰值给前端画，不额外调 ffmpeg。
- **实测（EP.05）**：12 句合成 51.3 s，音频总长 84.512 s；时间线 13 段 88.712 s。

> 还没做 `tighten`（把句内停顿压到 0.26 s）：所以 84.5 s 比手册的 79.7 s 长，W5 混音阶段一起处理。

## 9. 混音 / 渲染 / 质检（W5）

- **混音**（`vwb mix`）：对每句做 `silenceremove`（>0.26 s 的停顿压到 0.26 s）→ 因为时长变了要**重建时间线** →
  按时间线把每句贴到自己的起点（Node 里做纯字节拼接，确定性最高）→ 两遍 `loudnorm` 迭代到 **−14 LUFS / 真峰 −1.5**。
  产物 `out/mix-zh.wav` + `out/mix-zh.meta.json`。**EP.05 实测**：84.5 s → **77.15 s**（省 11.5 s），响度 −14.3 LUFS。
- **渲染**（`vwb render`）：生成 ASS 字幕（中文没有空格，libass 在 Windows 上不做 CJK 断行，所以按字号**自己硬折行**），
  再按 HANDBOOK 0.1 固定规格编码：`1080×1920 / 30fps / libx264 crf18 / yuv420p / profile high level 4.1 / -bf 0 /
  bt709 tv range / AAC 192k 48k`，最后均匀抽 6 帧（`out/check/<名字>-frames.jpg`）。
  > **画面是占位视觉**：EP.05 的 3D 素材本机没有，所以用「深色底 + 逐句字幕 + 段落标记」。素材到位后把 `color=` 那一路
  > 换成 `index.html` 逐帧截图即可，字幕/混音/mux/QC 全复用，不用重写。
- **质检**（`vwb qc`）：21 项（分辨率/帧率/编码/profile/level/像素格式/B 帧/色彩空间与范围/音频编码与采样率与码率/
  时长上限/时长与时间线一致/帧数/响度/真峰/文件/抽帧图/时间线遗留问题），输出 `out/check/<名字>-qc.md`。
  **EP.05 实测 21/21 全绿**。

## 10. 14 阶段契约

阶段定义在 `src/stages/index.js`，是 CLI、插件 UI、未来文档的唯一来源：

| # | id | 阶段 | 🛑 | 产出 |
|---|---|---|---|---|
| 1 | `brief` | 选题三件套 | 是 | `brief.md` |
| 2 | `copy` | 文案（口播稿） | 是 | `script-vN-lines.md`、`lines/*.json` |
| 3 | `storyboard` | 分镜素材表 | — | `storyboard.md` |
| 4 | `asset-spec` | 3D 动作素材单 | 是 | `asset-spec-vN.md`、`media/` |
| 5 | `scaffold` | 工程搭建 | — | `src/index.html`、`src/episode.json` |
| 6 | `voice` | 配音 | — | `voice/zh/*.wav`、`*.words.json` |
| 7 | `timeline` | 时间线 | — | `assets/tl-zh.json` |
| 8 | `compose` | 画面合成 | — | `src/index.html`、`assets/` |
| 9 | `contact-sheet` | 关键帧自查 | — | `out/check/contact-sheet-*.jpg` |
| 10 | `render` | 分段渲染 | — | `out/frames/zh/partNN.h264` |
| 11 | `mux` | 编码 mux | — | `out/<name>.mp4` |
| 12 | `qc` | 成片质检 | 是 | `out/check/<name>-qc.md` |
| 13 | `en` | 英文版 | — | `src-en/`、`audio/en.m4a` |
| 14 | `archive` | 交付归档 | — | 归档分支记录 |

每个阶段声明 `dependsOn / inputs / outputs / checks / gate`，状态机据此判断"前置没定不许进下一阶段"。

### W1 已实现 / 未实现

| 能力 | 状态 |
|---|---|
| 项目模型、状态机、版本、队列、exec、CLI、doctor、export | ✅ 已实现，47 项测试 |
| `copy-check` | ✅ 已实现（PASS/FAIL + 报告落盘 + 状态推进） |
| 其余 13 个阶段 | ⏳ 按 PLAN 在 W2–W6 落地；现在调用会返回退出码 3 并说明属于哪一周 |

---

## 8. 开发

```bash
cd packages/core
node --test                 # 全部测试
node --test --test-concurrency=1   # 串行（排查竞态）
```

测试的临时目录默认在 `E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/_scratch/core-tests`，可用 `VWB_TEST_ROOT` 覆盖。**测试不会写 C 盘。**

## 11. 素材单 / 工程搭建 / 画面合成 / 关键帧自查（W8）

14 个阶段里这四步以前是空的，现在都能跑：

```bash
# 素材单：从分镜逐行抽「要什么素材」，和盘上已有对账，保存新版本并进「待开哥确认」
vwb asset-spec ep05
vwb approve asset-spec ep05 --note "样帧看过，可以"

# 工程搭建：把 TEMPLATE/src 复制成项目的 src/template（不复制帧/输出/缓存）
vwb scaffold ep05 --src <TEMPLATE/src>

# 画面合成准备：把工作台时间线写成渲染器认识的 assets/tl-zh.json，并记清单
vwb compose ep05 --src <TEMPLATE/src>

# 关键帧自查：整片渲染前先抽 6 帧拼图（真渲染器出图，不是从成片截）
vwb contact-sheet ep05 --src <TEMPLATE/src> [--times 5,20,40]
```

要点：

- **素材单**：`现成素材` / 空素材不算缺口；缺的按顺序列出来，可以直接甩给 Pose-Hub。
- **画面合成**：`beats` 数量沿用模板期望值（少一个模板取 `bs[9]` 会崩）；`^` 当分隔符处理（否则会漏进字幕）。
- **关键帧自查**：默认按场景中点抽 6 个时间点，拼成 3×2 的 sheet，落 `out/check/contact-sheet-*.jpg`。

### 两道硬闸门（Hark 2026-12-08 定）

```bash
vwb asset-spec ep05                       # 保存即进「待开哥确认」
vwb review-samples ep05 --by 开哥 --note "样帧看过"   # 记录「样帧被看过」
vwb approve asset-spec ep05               # 没上面那条记录会被拦
```

- **素材单确认点**：`approve asset-spec` 前必须有 `stages/asset-spec/<版本>/sample-review.json`（由 `vwb review-samples --by <谁>` 写），
  没有就直接拦，并提示先看样帧。
- **整片渲染**：`vwb render` / `template-render` 开工前必须有 `contact-sheet` 版本（关键帧自查出过拼图），没有就拦；
  紧急情况 `--force` 显式绕过，并在 history 里记一条「⚠️ 跳过关键帧自查（--force）」。

> 还没实现的阶段：**英文版（en）**、**交付归档（archive）**。
