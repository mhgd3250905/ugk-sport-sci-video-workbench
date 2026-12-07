# 短视频制作工作台 · 实施计划 v1（Hark 定，2026-12-08 00:50）

目标：开哥要的是**成熟产品**，不是草稿或骨架。一期 Breaking 科普竖屏片，能在工作台里从选题走到成片质检，换模型、换会话、进程崩溃后都能接着做。

## 0. 对第 0 阶段三个待定事项的决定
1. 仓库：Pose-Hub 是 `github.com/mhgd3250905/3D-Pose-Hub`（就是它）。工作台代码仓库是 `github.com/mhgd3250905/ugk-sport-sci-video-workbench`。
2. C 盘：**不改系统/用户环境变量**。工作台自己在每次 spawn 子进程时注入 `TEMP`、`TMP`、`PIP_CACHE_DIR`、`PLAYWRIGHT_BROWSERS_PATH=E:\DevCaches\playwright`、`npm_config_cache`，全部指向 E 盘（默认 `E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\.cache\`，设置页可改）。所有项目与渲染输出只写 E 盘。C 盘一字节都不写。
3. edge-tts：不加 launcher，统一 `python -m edge_tts`。可执行路径（python、ffmpeg、node、chromium）都在设置页可配，启动时自检。

## 1. 架构（在你建议的基础上调整，以此为准）
**关键原则：核心逻辑与 DSH 解耦。** 开哥要「以后别的模型也能接手」，所以所有阶段逻辑放在不依赖 DSH 的核心库 + CLI 里；DSH 插件只是一层适配。任何 agent（DeepSeek、Codex、Claude、人）都能用 CLI 把一期片子做完。

仓库结构：
```
packages/core/        # 纯 Node（ESM），无 DSH 依赖
  src/project.js      # 项目模型 + 状态机
  src/stages/*.js     # 每阶段一个模块：inputs / run / outputs / checks
  src/queue.js        # 持久化重任务队列
  src/versions.js     # 版本留档
  src/exec.js         # 统一 spawn（注入 E 盘环境、日志、超时、取消）
  bin/vwb.js          # CLI：vwb new / status / run <stage> / queue / qc / export
  test/               # node:test，单测 + 一条端到端冒烟
packages/dsh-plugin/  # @local/dsh-video-workbench：host（index.js）+ client（client.js 构建产物）
  host/               # WorkbenchService：薄包 core；agent tools video_*；human commands；webServer 预览路由
  client-src/         # React 源码 → 构建为 __ModuleLoader__ 工厂产物
TEMPLATE/             # 现有工程模板（已在 main）
docs/                 # HANDBOOK / PROMPTS / UI-SPEC / harness-research / PLAN / USER-GUIDE
```

数据面（全部落盘，插件不持有不可重建状态）：
```
<projectsRoot>\<slug>\        # 默认 E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\projects
  project.json                # 元数据 + 每阶段状态（todo/running/needs_review/done/failed）+ 当前版本指针
  stages\<stage>\v001\ v002\  # 每次产出新版本目录，永不覆盖；current 只是指针
  queue\                      # 该项目的任务记录
  logs\
```

重任务队列（替代 ctx.jobs 的不足：进程内、崩溃不恢复、无超时）：
- 队列持久化到磁盘（`queue.json` + 每任务 `job-<id>.json`），全局**同时只跑一个重任务**（渲染、配音批量、混音、质检）。
- 每个任务有心跳、超时（按类型可配）、取消；进程重启后把 `running` 且无心跳的任务标成 `interrupted`，UI 给「继续」按钮；渲染用 `render_full.py` 的分块续跑。
- ctx.jobs 只用来把进度显示到 DSH 的 jobs 面板，真状态以磁盘为准。

模型调用：阶段里需要模型的地方（写文案、审文案、写分镜表、审样帧描述、英文版）走 core 里一个 `llm` 接口；DSH 里接 `ctx.llm.stream`，CLI 下可接 DeepSeek/OpenAI 兼容 HTTP（key 从环境变量读，不写进仓库）。提示词全部取自 `PROMPTS.md`，放进 `packages/core/prompts/`，不在代码里散写。

阶段（对齐 HANDBOOK 14 阶段，可合并展示为 9 组）：选题 → 文案 → 文案自检 → 分镜/素材表 → 3D 动作素材请求（生成给 Pose-Hub 机器人的单子，素材回来后登记导入）→ 素材准备 → 配音 → 时间线 → 样帧/contact sheet → 开哥确认点 → 整片渲染 → 混音 → 成片质检 → 归档/英文版。每阶段在 `stages/*.js` 里声明：前置阶段、输入文件、产出文件、自动检查项、是否是开哥确认点。

## 2. 界面（按 UI-SPEC.md，11 页全部做，不留占位）
- 侧栏入口 + main 整页工作台：左阶段导航｜中工作区｜右预览与产物。
- 项目列表（新建/复制上一期为模板/归档）、新建向导、阶段看板（四色状态、阻塞原因、下一步按钮）。
- 文案编辑器：实时字数、预估时长（含每个示范动作 +2–3 s）、禁词高亮、风格警告、版本对比（diff）。
- 分镜表：可编辑表格，每行场景/口播/画面/素材/时长，素材缺失标红。
- 素材页：缩略图网格，视频悬停预览，透明底 RGB/alpha 合成预览。
- 时间线：只读起步不够——要能看波形（ffmpeg showwavespic 或 WebAudio）、场景块、字幕块，点击跳转播放，拖动调整场景边界并写回 timeline.json（新版本）。
- 渲染队列：一次一个，进度、ETA、日志尾、取消、中断续跑。
- 成片页：播放器 + QC 报告（逐项绿/红）+ 6 张抽帧。
- 版本历史：每阶段版本列表，可设为当前、可对比，不可删除覆盖。
- 设置页：路径、音色、分辨率/帧率、编码器（x264 默认/nvenc 草稿）、缓存目录、模型。
- 空状态与错误提示照 UI-SPEC 13 条。中文界面。
- 右栏注册 mp4/mov/wav 预览类型；tool.call.toolview 给 video_* 工具进度卡。
- 硬规矩照你的报告：不 require dsh-client-*、不用 iframe、只用 --dsw-alias-*、ErrorBoundary、ctx.slots.inject。

## 3. 分阶段与验收（每阶段：新分支 → PR → @Hark）
| 阶段 | 内容 | 验收 |
|---|---|---|
| W1 | core：项目模型、状态机、版本、持久队列、exec、CLI；单测 | `vwb new` 建项目；`vwb run copy-check` 跑通 EP.05 文案；杀进程后队列任务变 interrupted 可续；测试全绿 |
| W2 | 插件壳 + 项目列表 + 新建向导 + 阶段看板 + 设置页，接 core | 截图 4 页；能在 UI 里新建项目、看到阶段状态 |
| W3 | 文案编辑器 + 分镜表 + 模型阶段（写/审文案、分镜表、素材请求单） | 截图；用 EP.06 v4 文案演示字数/时长/禁词；版本 diff |
| W4 | 配音 + 时间线（波形、拖拽）+ 素材页 + 右栏预览 | 截图；EP.05 配音时间线在 UI 中可看可调 |
| W5 | 渲染队列 + 混音 + QC + 成片页 + 版本历史 | 用 EP.05 zh 模板在工作台内端到端重出一版成片，时长与 78.6 s 对齐，QC 全绿 |
| W6 | 打磨：错误恢复、空状态、USER-GUIDE（开哥用的说明）、HANDOFF（别的模型接手说明）、飞书阶段汇报 | 新会话里只读文档就能接手做完一期 |

每个 PR 附：改动摘要、截图（见下）、自测命令与结果、已知问题。PR 开出后 @Hark，**不用等我回复，直接在新分支（基于上一个分支）做下一阶段**；我的审核意见你在当前阶段结束时一并处理。PR 不自己合并，由我审过后合入 main。

截图：GUI 需要令牌。请先只读地找令牌来源（启动日志、profile 配置）并用 Playwright 截图；找不到就在 `packages/dsh-plugin/dev/` 做一个独立预览页，用 mock 数据渲染同一批组件截图，真机 GUI 留给开哥醒后验。不得重启或改动正在运行的 DSH 去拿令牌。

## 4. 渲染与重活
- 本机 RTX 4080：x264 默认（成片），nvenc 只做草稿。
- 整片渲染一次一个；渲染期间不跑别的重任务。
- Node 侧 Playwright 装在仓库本地依赖（免费），浏览器用 E:\DevCaches\playwright。

## 5. 禁止（不变）
不改 DSH 本体与安装目录；不删现有文件（含 zz-hello-test 与两个历史 probe link）；不装付费服务；不对外发布；不往 C 盘写；不直接推 main；不碰开哥正在用的 Hark。
