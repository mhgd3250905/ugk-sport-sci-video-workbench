# 交接说明（给接手的模型 / 新会话）

> 目标读者：**下一个接手这套工作台的模型或人**。读这一份就能干活，不用翻历史对话。
> 面向开哥的说明见 [USER-GUIDE.md](USER-GUIDE.md)；平台能力的调研见 [harness-research.md](harness-research.md)。

---

## 0. 一句话架构

**两个包**：`packages/core`（纯 Node，零第三方依赖，含 `vwb` CLI）+ `packages/dsh-plugin`（DeepSeek Harness 插件，薄适配）。
同一套业务逻辑两边跑：CLI 能做完一期，插件只是把它做成界面。**改业务只改 core。**

```
packages/core/           纯 Node，Node ≥ 20.11，无运行时依赖
  bin/vwb.js             CLI 入口
  src/
    env.js               根目录 + 子进程环境注入（C 盘零写入、PYTHONUTF8）
    exec.js              spawn（日志/超时/取消/结构化结果）
    project.js           项目模型 + 14 阶段状态机（含"非确认点不能 needs_review"不变量）
    versions.js          版本留档（v001… 永不覆盖）+ prune
    queue.js             持久化重任务队列（磁盘记账、runner.lock 全局串行、心跳、seq）
    seed.js              从 TEMPLATE 播种一期
    brief.js copy.js storyboard.js timeline.js voice.js assets.js
    llm.js prompts.js    模型入口（provider-agnostic）+ 提示词仓库
    audio.js mix.js      混音（tighten / 拼音频 / loudnorm）
    render.js qc.js      渲染（ASS 字幕 + ffmpeg 编码）+ 21 项质检
    import-run.js        导入渲染机 run 的真画面
    cli.js               命令行实现
    prompts/             提示词 .md（改文风只改这里）
  test/                  node:test，117 项
packages/dsh-plugin/     DeepSeek Harness 插件
  index.js               Host 入口：路由注册 + 模型适配器 + 队列执行器
  host/{core,service,routes,settings}.js
  client-src/            React 源码（JSX），构建成 client.js
  build.mjs              esbuild → window.__ModuleLoader__ 工厂产物
  dev/                   独立预览页（mock 数据，无令牌也能截图）
  docs/UI-CONTRACT.md    Client↔Host 唯一契约（数据形状/路由/页面）
  test/                  node:test，18 项
```

配套在仓库根：`TEMPLATE/`（工程模板）、`HANDBOOK.md`（制片 SOP）、`PROMPTS.md`（提示词原文）、`UI-SPEC.md`（界面规格）、`docs/PLAN.md`（实施计划）。

---

## 1. 五分钟上手

```bash
cd <repo>
pnpm install                 # 干净克隆必须先装（插件用工作区包名 @ugk/vwb-core 引用 core）
pnpm test                    # core 117 项
pnpm --dir packages/dsh-plugin test   # plugin 18 项
node packages/dsh-plugin/build.mjs --preview   # 构建 client.js + dev 预览

node packages/core/bin/vwb.js --help
node packages/core/bin/vwb.js doctor                       # 本机自检
node packages/core/bin/vwb.js new demo --title 测试 --episode EP.99 --from-template
node packages/core/bin/vwb.js status demo
```

### 一条命令做完一期的骨架

```bash
vwb new <slug> --title "标题" --episode EP.10 --from-template   # 建项目 + 播种 brief/copy/storyboard
vwb run copy-check <slug>                                      # 文案自检
vwb approve brief --note "可以"                                # 过确认点（或 reject）
vwb voice <slug>                                               # 配音（edge-tts）
vwb timeline <slug> --build                                    # 时间线
vwb render <slug>                                              # 混音 + 渲成片 + 抽帧
vwb qc <slug>                                                  # 质检
vwb final <slug>                                               # 看成片
```

支持真画面：`vwb import-run <slug> --from <runDir> --lang zh` → `vwb render <slug> --picture run`。

---

## 2. 数据模型（改代码前必须看懂）

**唯一事实来源是 `project.json`**，不是内存、不是插件状态：

```jsonc
{
  "schema": 1,
  "slug": "ep05",
  "title": "三个手腕训练动作",
  "episode": "EP.05",
  "spec": { "width": 1080, "height": 1920, "fps": 30, "maxSec": 90, ... },
  "stages": {
    "copy": { "state": "needs_review", "version": "v001", "versions": [{ "id": "v001", "createdAt": "...", "note": "..." }], ... },
    // …14 个阶段，state ∈ todo | running | needs_review | done | failed
  },
  "currentVersion": { "copy": "v001" },
  "history": [ { "at": "...", "action": "approve|reject|run|import|seed|prune", "stage": "copy", "version": "v001", "note": "...", "by": "开哥" } ]
}
```

**硬规则（有测试保护，别绕过）**：

1. **版本永不覆盖**：任何产出都 `createVersion()` 建 `vNNN` 新目录；`current` 只是指针。
2. **只有确认点阶段能进 `needs_review`**：`stage.gate` 为 true 的只有 brief / copy / asset-spec / qc；对非确认点 `setStage('needs_review')` 会直接抛错。所有"做完"入口统一走 `project.completeStage(stageId)`。
3. **时间一律 Asia/Shanghai 显示**（`src/time.js`），存的是 ISO UTC。
4. **重任务走队列**：`ctx.jobs` 只用于显示，真状态在 `<projectsRoot>/.queue/`；任务按单调 `seq` 先进先出，全局串行（`runner.lock`）。
5. **绝不写 C 盘**：`src/env.js` 给子进程注入 `TEMP/TMP/PIP_CACHE_DIR/PLAYWRIGHT_BROWSERS_PATH/npm_config_cache` 全部指到 E 盘。

---

## 3. 插件侧怎么接（改动前读 UI-CONTRACT.md）

- **Host**：`index.js` 做三件事——注册 `/video-workbench/*` 路由、把 `ctx.llm.stream` 包成模型适配器塞进 core、起 2 秒一次的队列执行器（`service.runQueueOnce()`；**没有它，界面上点"渲染"只会排队不会动**）。
- **路由**：一个 path 一个 handler，内部按 method 分派（webServer 的 exact 路由**按 path 唯一**，GET/POST 注册两条会报 `duplicate exact route`）。安全统一走 `connection.requestRejection` 信任围栏，媒体字节流走 `GET /media?project=&rel=`（已 realpath + 分隔符校验，挡路径穿越/符号链接）。
- **Client**：`client.js` 必须是 `window.__ModuleLoader__.load({ id, factory(require){...} })` 形态，`react` 保持 external。禁止 `require('@deepseek-ai/dsh-client-*')`（会让整格白屏）；样式只用 `--dsw-alias-*`；每个 slot 组件包 ErrorBoundary。
- **Client 服务注入**：访问没在 `inject` 里声明的服务会**直接抛** `cannot get property "x" without inject` 并打崩 slot。目前声明的是 `['slots','layout','sidebarRight','sidebarRightTabs']`。
- **hash 路由**：`#/projects`、`#/p/<slug>/{board,copy,storyboard,voice,timeline,assets,final,versions}`、`#/settings`；深链靠侧栏常驻组件监听 hash → `ctx.layout.selectPanel('pose-video')` 把面板选出来（否则停在会话页）。
- **右栏预览**：`sidebar.right.pane.tab` 是**会话作用域**座位，工作台整页时没有会话表面 → 会抛 `no session surface is mounted`；已实现页内浮层 `MediaOverlay` 兜底。不要为了开右栏把用户切回会话。

---

## 4. 改东西的常见任务

| 想做的事 | 改哪 |
|---|---|
| 改文风/提示词 | `packages/core/prompts/*.md`（`style.md` 会拼在每个模板前） |
| 加/改一个阶段 | `packages/core/src/stages/index.js`（`dependsOn/inputs/outputs/checks/gate`）→ 需要实现就加 `stages/<name>.js` 并登记到 `src/stages/runner.js` 的 `IMPLEMENTATIONS` |
| 改渲染规格 | `packages/core/src/render.js` 的 `SPEC`（同时改 `qc.js` 的期望值，否则质检会红） |
| 改质检项 | `packages/core/src/qc.js` 的 `checks.push(...)` |
| 加一个 CLI 命令 | `packages/core/src/cli.js`（HELP + switch + cmd 函数），并补 `test/` |
| 加一个 HTTP 接口 | `host/service.js`（业务）+ `host/routes.js`（协议）+ `docs/UI-CONTRACT.md`（契约）+ `client-src/api.js` |
| 加一个页面 | `client-src/pages/<X>Page.jsx` + `App.jsx` 路由 + `ProjectTabs` + `docs/UI-CONTRACT.md` |
| 加一个测试 | `packages/core/test/*.test.js`，用 `testing/helpers.js` 的 `makeTempDir`（mkdtemp 隔离，结束 `cleanTempDir`） |

改完必须跑：`node --test`（core + plugin）、`node build.mjs --preview`。

---

## 5. 本机环境与坑（都踩过）

- **Windows 11 + PowerShell 5.1**（没有 pwsh 7）；命令里的中文要注意编码，Node 输出 UTF-8。
- **C 盘只剩 ~9.6 GB**：一切缓存/临时/渲染输出都必须在 E 盘（`src/env.js` 已强制）。
- **`edge-tts` 没有可执行命令**，统一 `python -m edge_tts`。本机 python 3.14.2。
- **中文 Windows 的 python 默认 GBK**：`env.js` 注入了 `PYTHONUTF8=1` / `PYTHONIOENCODING=utf-8`，别去掉。
- **ffmpeg 的 libass 不做 CJK 断行**：长中文会整行溢出，`render.js` 里自己按字数折行；`\N` 必须在转义**之后**拼，否则会显示字面量。
- **ebur128 逐帧打印 `I:`**：取第一个会读到开头静音（−70 LUFS），必须取最后一个。
- **ffmpeg 滤镜里的盘符冒号要转义**：所以渲染时把 cwd 设在 `out/`，字幕用相对名。
- **DSH 的 HMR 只重载插件包内模块**：改了 `packages/core` 必须**重启 DSH 进程**才生效（表现为接口 400 / `core.xxx is not a function`）。不要自己重启，走飞书申请，由 Anti 用 `ops/restart-dsh.ps1` 重启并写令牌到 `ops/logs/dsh-launch.log`。
- **不要用带令牌的 URL 做任何持久化或外发**；令牌只在本机脚本里现取现用。

---

## 6. 验证手段（没有 GUI 令牌也能验）

1. **单元/端到端**：`node --test`（core 117 / plugin 18）。
2. **CLI 实跑**：`vwb ... --json` 全链路可脚本化。
3. **dev 预览页**：`node packages/dsh-plugin/build.mjs --preview` → 打开 `packages/dsh-plugin/dev/preview.html#/p/<slug>/<page>`，用 mock 数据截图；用 python playwright（`PLAYWRIGHT_BROWSERS_PATH=E:\DevCaches\playwright`，`TEMP` 指到 `_scratch/tmp`）。
4. **真机 GUI**：令牌在 `ops/logs/dsh-launch.log` 最后一条带 `token=` 的 URL（只在脚本里读，别打印）。可以 `fetch('/video-workbench/...')` 直接验接口，也可以点界面。

---

## 7. 当前状态与已知缺口

- **已完成**：W1 core+CLI、W2 插件壳四页、W3 文案/分镜/模型、W4 配音/时间线/素材/媒体预览、W5 渲染/混音/QC/成片/版本历史、W6 版本清理 + run 素材导入。
- **EP.05 实绩**：占位版 77.15 s / QC 21/21；导入真画面版 77.2 s / 55.4 MB / QC 21/21（对照渲染机 v2.2：78.6 s / 59.2 MB）。
- **缺口（按优先级）**：
  1. 用 `index.html` + Playwright 逐帧重渲真画面（现在用的是渲染机已导出的 video-only）。
  2. 渲染取消 UI、任务接管（已在后台跑的任务）。
  3. 英文版流程、发布环节（平台规格/封面/标题/话题）。
  4. QC 表折叠/定位、版本对比（分镜维度）。
  5. `host/core.js` 仍是工作区包名引用：**打包分发**前要改成正式依赖。
- **调试残留已清理**：`vwb versions-prune <项目> --prune-project --keep 3 [--yes]`（默认只预览）。

---

## 8. 交接检查清单

- [ ] `pnpm install` 成功，`pnpm test` 与插件测试全绿
- [ ] `vwb doctor` 全通过（python/ffmpeg/edge-tts/chromium/磁盘）
- [ ] 插件在 Plugins 里是 active（改过 core 之后要重启过）
- [ ] 打开工作台，项目列表能出数据（接口 200，不是 400）
- [ ] 手上有一个样例项目（`projects/ep05` 就是，含真画面与成片）
- [ ] 知道令牌在哪、知道不要外发

---

## 9. 两条硬规矩（W7 后补，都是踩过坑总结的）

### 9.1 开分支前先 `git fetch`，确认基线是 `origin/main`

```bash
git fetch origin --prune
git log --oneline -1 origin/main      # 记下这个 hash
git checkout -B <branch> origin/main  # 用 origin/main，不要用本地 main
```

**坑**：本地 `main` 落后 `origin/main` 时，`git checkout -B <branch> main` 会把**旧代码**带进新分支；
一旦 DSH 重启加载的就是旧代码，表现为「刚合入的修复又不见了」（W7 就因此在真机上又撞到 `startRender` 400）。

### 9.2 重启 DSH 前，确认工作树就是主线代码

插件是 `link:` 到 `workbench/packages/dsh-plugin`，**DSH 重启会直接加载当前工作树的代码**。
所以重启前必须：

```bash
git rev-parse --short HEAD      # 记下来，告诉 Hark/Anti 这次重启加载的是哪个提交
git status --porcelain          # 必须为空
```

**重启前工作树不在 main 上 = 把分支上的半成品/旧代码加载进生产**。反过来，改了 `packages/core` 之后也必须重启才生效
（HMR 只重载插件包内模块）。

## 10. 阶段实现现状（W8 后）

| 阶段 | 状态 | 入口 |
|---|---|---|
| 选题三件套 brief | ✅ | `vwb brief` / `vwb approve brief` |
| 文案 copy | ✅ | `vwb copy-save` / `vwb copy-check` / `vwb approve copy` |
| 分镜素材表 storyboard | ✅ | `vwb storyboard-save` |
| 3D 动作素材单 asset-spec | ✅（W8） | `vwb asset-spec` / `vwb approve asset-spec` |
| 工程搭建 scaffold | ✅（W8） | `vwb scaffold --src` |
| 配音 voice | ✅ | `vwb voice` |
| 时间线 timeline | ✅ | `vwb timeline --build` |
| 画面合成 compose | ✅（W8） | `vwb compose --src` |
| 关键帧自查 contact-sheet | ✅（W8） | `vwb contact-sheet --src` |
| 分段渲染 render | ✅ | `vwb render` / `vwb render --picture run` |
| 编码 mux | ✅ | `vwb render`（一次做完） |
| 成片质检 qc | ✅ | `vwb qc` |
| 英文版 en | ❌ 未实现 | — |
| 交付归档 archive | ❌ 未实现 | — |

### 9.3 范围与设计先报 Hark，再开工

开哥在会话里点的选项**只当"他想推进"的信号**，不是派单。工作台由 Hark 统一指挥：
**新阶段/范围/设计变更先发到飞书话题报 Hark 定，再开工**（他可能会补验收标准，比如「素材单 approve 前必须有样帧记录」）。

### 9.4 靠猜的判断写进 `docs/gaps.md`

凡是"没有明确出处、只能按经验定"的判断（配音参数、段间停顿、字幕切分口径、抽帧时间点、标注坐标…），
一律记到 `docs/gaps.md`，标注严重度与"需要谁给口径"。W9「同题对照」前必须交。

### 9.5 改 core 之后必须重启 DSH

host 通过 `@ugk/vwb-core` 引用 core；Node **ESM 缓存**会让 host 进程里的 core 停在旧版本。
插件 `disable`/`enable` 只重载 client 与 host 入口，**不会重载 core**。
所以：**只要改了 `packages/core/**` 并要在真机界面/接口验证，就必须重启一次 DSH**
（通过飞书话题请 Anti 重启，报新 PID 与 `dsh-launch.log` 的令牌行号）。
症状：CLI 里跑得通、真机接口仍报错 → 先怀疑这条。
