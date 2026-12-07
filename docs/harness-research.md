# DeepSeek Harness 插件能力调研（第 0 阶段：只调研，不开工）

- 调研对象：本机 DeepSeek Harness（下称 DSH），版本 **0.2.2-rc.5**
- 平台名更正：任务单原写「Honeycomb」，按 2026-12-08 00:15 群内更正，全文统一为 **DeepSeek Harness**
- 调研性质：**只调研**。未改 DSH 本体代码、未删任何既有文件、未装付费服务、未对外发布
- 调研时间：2026-12-08 00:14 ~ 00:45（+08:00）
- 结论分档：**【实测】** 本次实际跑过/读过；**【文档】** 已安装版本自带文档原文；**【推断】** 由证据外推未直接验证
- 详细证据附件：
  - 本机环境全量实测 → [`docs/_research/env.md`](_research/env.md)（501 行）
  - UI 可扩展性全量（116 个 slot 目录）→ [`docs/_research/ui.md`](_research/ui.md)（522 行）
  - 插件能力边界与运行限制实测 → [`docs/_research/capabilities.md`](_research/capabilities.md)（152 行）

---

## 0. 一页结论（TL;DR）

| 问题 | 答案 |
|---|---|
| 插件是什么 | 一个 npm 包 + 一份 YAML patch（`cordis.patch.yml`），Host 半边是 **JS/TS 模块**，Client 半边是浏览器懒加载工厂。**不是**配置文件、不是脚本、不是 MCP。 |
| 写在哪 | 源码放工作区，用 `plugin_manager install_bundle` 安装进 **profile**（`C:\Users\29485\.dsh\profiles\web`，以 `link:` 指回工作区目录）。**绝不能写进 DSH 安装目录**（升级整体替换）。 |
| 能跑命令吗 | **能**。插件 Host 代码直接跑在 DSH 的 Node 进程里，`node:child_process` / `node:fs` 可用（本次已实测执行 `ffmpeg -version`）。另有正规 seam：`ctx.subprocess`、`ctx.shell`、`ctx.terminals`。 |
| 能调模型吗 | **能**。`ctx.llm`（provider-neutral），还能起子 agent（`ctx.subagents` / `ctx.agents`）。当前默认模型 `deepseek-v4.1-flash`，声明上下文窗口 **1,000,000**。 |
| 能跑长任务吗 | **能**。`ctx.jobs`（进程内后台任务注册表，**每个 owner 并发 10 个**、**无自动超时**）+ 子进程 + `dsh-client-ui-jobs` 会话头部任务列表；进度靠 `updateProgress` → `@Remote({mode:'stream'})` 推给 UI。**进程崩溃不恢复**，所以阶段状态必须落盘。 |
| UI 能改多少 | **"位置"几乎全给，"控件"基本自写**。实测 **116 个 slot**：整页工作台、右栏可停靠/浮动多页签、会话视图页签、按工具名派发的进度卡、composer 按钮、设置页、全局浮层都有原生座位；表单/时间线/波形/视频播放器需自己写 React（视频可注册成右栏预览类型）。 |
| 升级会覆盖吗 | profile 与 patch 层升级保留；**会变的是 slot 契约**。抗风险做法：只装成 bundle、只用文档化面、样式全 token 化、参数进 Config、每次升级刷新页面并冒烟 6 个接触点。 |
| 加载机制验证 | 见第 8 节：`@local/zz-hello-test` 已安装且 `application: applied`、`warnings: []`、行状态 `fiberPhase=active`，`ffmpeg -version` 实际执行成功。 |
| 本机能不能干这活 | **能，但有两个硬约束**：① **C 盘只剩 9.7 GB**（渲染/依赖/temp 必须全落 E 盘）；② 群任务单里给的 GitHub 仓库 `uuugk2/3D-Pose-Hub` **不存在**，实际是公开的 `mhgd3250905/3D-Pose-Hub`（≈1.42 GB）。 |

---

## 1. 创造模式是什么：插件机制全貌

### 1.1 「创造模式」到底是什么

【实测】它不是安装形态，而是 **Agent 预设（agent preset）**。

- 预设定义在：`C:\Users\29485\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh\node_modules\@deepseek-ai\dsh-web-app\presets\cordis.patch.yml`（第 4–140 行），`id: cordis`、`order: 4`。
- 同目录另有三个预设：`standard.patch.yml`、`ptc.patch.yml`、`minimal.patch.yml`。
- 当前 profile 选择：`C:\Users\29485\.dsh\profiles\web\cordis.patch.yml` 第 200–204 行
  `agent-preset-registry: { default: standard, selectedDefault: cordis }` → **本会话就跑在创造模式（`cordis`）**。
- 创造模式与标准模式的差别（实测两边 patch 内容 + 官方文档 `docs/user/develop/practice/dynamic-cordis.zh.md:5`）：
  - 两者都有 **Plugin Manager**（插件管理界面 + `plugin_manager` 工具）；
  - 创造模式**额外**提供只读**运行时检查**（`@deepseek-ai/dsh-tool-cordis` → 本会话里的 `cordis_inspect_list` / `cordis_inspect_query`），以及 `plugin_market` 工具。

> 对实施的含义：**插件不是"给创造模式用的功能"，而是装到 profile 里的持久扩展**——标准模式、其它模型接手时照样生效。这就是开哥"以后其他模型也能接手"的落点。

### 1.2 插件的文件结构与清单格式（manifest）

【实测】一个插件 = **一个 npm 包**（本地目录即可）+ **一份 YAML patch**。最小 Host-only 形态：

```
my-plugin/
├── package.json          ← 包清单，含 dsh.bundle / dsh.client
├── cordis.patch.yml      ← Loader patch：把插件行插进装配
├── index.js              ← Host 半边（ESM，导出 apply(ctx, config) 或 Service 类）
├── client.js             ← Client 半边（可选，浏览器懒加载工厂）
├── locale/en.json, zh.json  ← meta.title / meta.description / meta.detail（插件页显示）
├── docs/DETAIL.md        ← 插件详情页正文
└── icon.svg              ← 插件图标（≤256 KiB，SVG/PNG/JPEG/WebP）
```

`package.json` 关键字段（实测：模板 `.../skills/dsh-doc/templates/decoration/package.json` + 本机在用的 `E:\AII-DS-Plugin\DS-Feishu-Plugin\package.json`）：

```json
{
  "name": "@local/my-plugin",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": { ".": "./index.js", "./client": "./client.js",
               "./locale/*.json": "./locale/*.json", "./icon": "./icon.svg" },
  "files": ["index.js", "client.js", "cordis.patch.yml", "locale/*.json", "docs", "icon.svg"],
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": { "platform": "web", "immediately": true,
                "inject": ["@deepseek-ai/dsh-client-ui-conversation"] }
  }
}
```

- `dsh.bundle.patch`：声明这是 **bundle**（能改装配）而不是普通插件。
- `dsh.client`：Client 半边的清单。`platform` 认 `web`；`immediately` 决定是否在引导第一阶段注册；`inject` **只影响加载顺序，不是模块 import**；`external` 用于声明超出内建基线的模块请求。
- `cordis.patch.yml`（3 行即可）：

```yaml
- insert:
    - id: my-plugin
      name: '@local/my-plugin'
      config: {}          # 可选，插件 Config 的初值
```

**用什么语言写**：
- Host 半边：**JS（ESM）或 TS**。TS 需要自己编译；DSH 不替第三方包编译。
- Client 半边：**不能用裸 ESM**，必须产出 `window.__ModuleLoader__.load({ id, factory(require){ ... } })` 形态的懒加载工厂（React 从浏览器模块表 `require('react')` 拿，**不要**另装 React / CDN / UMD）。
- **不需要** vite、不需要 DSH 源码 checkout；rollup / esbuild / tsdown 任选，产物对就行。

### 1.3 放在哪个目录

【实测】

| 位置 | 作用 | 升级时 |
|---|---|---|
| 工作区任意目录（本次：`E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\plugins\`） | 插件**源码/开发** | 不动 |
| `C:\Users\29485\.dsh\profiles\web\package.json` | profile 的 bundle 清单（`dsh.profile.bundles` + `dependencies`） | **保留** |
| `C:\Users\29485\.dsh\profiles\web\cordis.patch.yml` | 用户 patch 层（主题/模型/preset 覆盖） | **保留（文档明确）** |
| `C:\Users\29485\.dsh\profiles\web\node_modules\@local\<name>` | 安装后的实体（`link:` 指回工作区） | **保留** |
| `C:\Users\29485\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh\**` | DSH 本体 | **整体替换 → 绝不能写这里** |

安装后实测的 profile `package.json`：

```json
"dependencies": {
  "@local/dsh-feishu": "link:E:/AII-DS-Plugin/DS-Feishu-Plugin",
  "@local/zz-hello-test": "link:E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/plugins/zz-hello-test"
}
```

> 注意：`link:` 是 npm link 语义——**插件目录被移动/删除/改名 → 该插件静默失效**。工作台目录定下来后不要挪。

### 1.4 怎么安装 / 加载 / 热更新 / 卸载

【实测】四条路径，效果一致：

1. **Agent 工具（本会话用这条）**：`plugin_manager` 的 `install_bundle` / `set_plugin` / `set_bundle` / `remove_bundle` / `list_plugins` / `list_bundles`。
2. **Web 界面**：左侧栏 **Plugins** → **Add plugin** → 选本地目录。
3. **CLI**：`dsh` 命令侧（profile 管理）。
4. **手工**：不推荐，`install_bundle` 会代做 pnpm 安装与 bundle 选择。

实测一次安装返回：

```json
{"stage":"enable","target":"@local/zz-hello-test","enabled":true,"changed":true,
 "application":"applied","packageResult":{"exitCode":0,...},"warnings":[]}
```

- **加载**：`application: applied` 才是"已生效"；`restart-required` 表示没生效。
- **热更新**：`dsh-hmr` 已启用（`include:hmr` fiberPhase=active）。本次实测 **disable → enable 后插件立即重新激活**（状态文件时间戳从 16:20:02 变为 16:24:07，进程未重启）。
  - 但：**替换已安装包必须重启进程**才加载新 JS 代际；**跨 DSH release 必须刷新页面**（页面只跑它 boot 时的那个 release）。
- **停用/卸载**：`set_plugin {enabled:false}` 立即生效（实测 `application: applied`，`fiberPhase` 消失）；`remove_bundle` 连包一起删。
- **出错暴露**：插件行 `fiberPhase` 变成失败态；安装结果里的 `warnings` 数组；`failed` 需排障，`overridden` 表示被更高优先级层覆盖。

### 1.5 官方文档与可抄的示例（本机路径）

**官方文档（已安装版本自带，随版本更新）** — 根目录
`C:\Users\29485\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh\docs\`

| 想要什么 | 读这个 |
|---|---|
| 第一个插件（14 行最小样例） | `user\develop\basic\index.zh.md` |
| 写一个 tool | `user\develop\basic\tool.zh.md` |
| 插件 Config | `user\develop\basic\config.zh.md` |
| 打包/发布 | `user\develop\basic\publish.zh.md` |
| 三种角色（Definition/Provider/Consumer） | `user\develop\practice\index.zh.md` |
| 动态创建插件演示 | `user\develop\practice\dynamic-cordis.zh.md` |
| LLM 适配器 | `user\develop\practice\llm-adapter.zh.md` |
| 子系统逐个说明（jobs/llm/slots/sandbox/terminal/schedule/webhook…） | `subsystems\*.zh.md`（约 40 篇） |
| Cordis 框架教程（7 章，无需 API key） | `cordis-tutorial\01..07*.zh.md` |
| 升级指引（16 个版本目录，判断哪些面会 break） | `upgrade-guide\README.md` |
| 插件市场/网络代理/定时任务/mcp 记忆 | `user\guide\*.zh.md` |
| 能力 seam 总表 / 配置总表 / 工具总表 | `capability-seams.zh.md`、`config-catalog.zh.md`、`tool-catalog.zh.md` |

**插件开发技能（含模板，比 docs 更贴"怎么写"）** — 
`...\dsh\node_modules\@deepseek-ai\dsh-agent-preset\skills\dsh-doc\`

- `references/plugin-development.md`（全流程）
- `references/host-plugin.md`（manifest / display checklist / 导出形态）
- `references/ui-plugin.md`（Client 半边、slot 注册）
- `references/practices.md`（扩展点选择、稳定性、UI 规矩）
- `references/user-actions.md`（"一条逻辑，两处调用"）
- `references/configuration.md` / `plugin-details.md` / `artwork.md` / `verification.md` / `upgrading.md` / `packages.md`
- `templates/decoration/`（Host + Client + locale + icon + DETAIL 全套模板，**本次 zz-hello-test 就是照它做的**）
- `templates/mcp/`（配置型 bundle：只接一个 MCP server）

**现成可参考的真实插件（本机在跑）**：`E:\AII-DS-Plugin\DS-Feishu-Plugin`
—— 完整 bundle：`index.js`（Host 入口 + 工具）、`lib/bridge.js`（每会话桥接）、`lib/storage.js`、`lib/routes.js`（HTTP 路由）、`client.js`（浏览器配置面板，注册在 `conversation.input.dock`）、`locale/`、`icon.svg`、`releases/*.zip`、19 个测试文件。**这是"一个成熟 DSH 插件长什么样"最好的本机样本。**

---

## 2. 插件能做什么：能力边界

> 一句话：**插件 Host 半边 = 跑在 DSH 进程里的 Node 代码，所以"本机能做的它基本都能做"**；区别只在于用哪条正规 seam、以及 UI 侧能不能看到。

### 2.1 执行本机命令（shell / python / node / ffmpeg / Chromium）

**【实测】能，且有多条路。**

| 方式 | 说明 |
|---|---|
| 直接用 `node:child_process` / `node:fs` | 插件 Host 代码就是 Node 模块。本次 zz-hello-test 用 `execFile('ffmpeg', ['-version'])` 成功执行，并用 `writeFileSync` 写到了工作区之外任意路径。 |
| **`ctx.subprocess`（正规 seam）** | `@deepseek-ai/dsh-subprocess-local` 提供：`spawn(spec) → SubprocessHandle`、`spawnTerminal(spec)`、`resolveExecutable(command, env?, signal?)`、`terminalEnvironment(signal?)`。即"起进程、拿句柄、传 cwd/env、可 kill"。 |
| `ctx.shell` 家族 | `dsh-bash-local` / `dsh-pwsh-local` / `dsh-bash-sandbox` / `dsh-pwsh-sandbox`——**模型侧 bash/pwsh 工具背后的执行器**。插件可以直接用同一个执行器，从而复用超时与输出上限策略。 |
| **`ctx.terminals`（PTY）** | 持久交互式终端：`spawn / read / startSend / signal / kill / list`。适合"要持续交互"的开发服务器、进度条、REPL。`@deepseek-ai/dsh-terminal-bash` 是后端。 |
| `ctx.terminalController` | 面向 UI 的终端（`@Remote` 审计过），Web 侧栏终端页签用它。 |

- **python**：`python` 已在 PATH（`C:\Python314\python.exe`，3.14.2，276 个包）→ 直接 spawn 即可。
- **node**：`E:\Apps\nodejs\node.exe`（v24.15.0）。
- **ffmpeg/ffprobe/ffplay**：在 PATH（`D:\ffmpeg-master-latest-win64-gpl\bin\`）。
- **Chromium/Playwright**：Python playwright 1.63 + Chromium 153 已实测能 headless 启动（缓存 `E:\DevCaches\playwright`）；系统 Edge/Chrome 158 也在。插件 spawn 它们没有问题。
- **沙箱**：本 profile 的权限预设是 `danger-full-access`（`sandbox: danger-full-access`、`approval: never`）→ 当前不拦。若将来切到 `workspace-write`/`read-only`，**插件自己 spawn 的进程不受该沙箱约束**（沙箱是给工具调用用的 seam，不是给插件代码用的），这点在写"要不要给工具加沙箱提示"时要注意。

### 2.2 调用模型

**【实测 + 文档】能。**

- seam：`@deepseek-ai/dsh-llm` 的 **`ctx.llm`**（provider-neutral：多家 provider 可换，插件不绑定具体厂商）。
- **精确签名（实测 `Service.listService`）**：唯一入口是 `ctx.llm.stream(options: GenerateOptions): AsyncIterable<StreamChunk>`，**没有 `complete()`**。
  ```ts
  GenerateOptions { provider, model, reasoningEffort?, messages, system?,
                    tools?: ToolSchema[], maxTokens?, stop?, signal?, sessionId?, purpose? }
  StreamChunk     = text | reasoning | tool-call-delta | usage | finish   （封闭联合，用 BlockAssembler 折叠）
  resolveModelInfo(provider, model).context.contextWindow                （拿上下文窗口）
  ```
  - **一次 `stream()` = 一次提供方尝试**，重试要自己写。
  - 要用工具调用：自己传 `tools` 并跑循环。
  - 必须 `export const inject = ['llm']`，否则会有服务未就绪的竞态（本机飞书插件源码注释记录过同类事故）。
- 选择方式：`provider + model` id（如 `opencode-go/deepseek-v4.1-flash`），支持 reasoning effort 档位。
- 当前 profile 已配置 provider：`magpie`（openai-completions 兼容）、`magpie-anthropic`（anthropic-messages）、`opencode-go`；默认模型 `opencode-go / deepseek-v4.1-flash`，**contextWindow 1,000,000**、`defaultMaxTokens 32768`、`streamIdleTimeoutMs 600000`。
- **起子 agent**：`ctx.agents` / `ctx.agentLoop`（`create` / `createAgent` / `resume`）/ `ctx.subagents`（命名 provider 注册表、父→子消息、等待树完成）。比裸调 LLM 更适合"给这块镜头写一版文案，然后我继续"这种委派。
- 注意：模型侧工具调用与插件侧 LLM 调用是两件事；插件想"让模型干活并拿结构化结果"，正规做法是注册 **tool**（`ctx.tools`）+ 需要时 `ctx.subagents`。

### 2.3 读写本机文件

**【实测】能，任意路径。**

- Host 插件代码里直接 `import fs from 'node:fs'` 可行（本次实测成功写到 `E:\AII-DeepSeek-Harness\zz-hello-test\status.json`，该路径在会话工作目录之外）。
- 正规 seam：`ctx.fs`（`dsh-fs-local` / `dsh-fs-sandbox`）与 `ctx.workspaceFiles`（面向 UI 的只读文件服务：`list` / `read` / `readBytes` / `search` / `stat` / `changes`）。
- **浏览器侧（Client 半边）没有 FS**：只能经 Host 的 `remote.workspaceFiles.readBytes/list` 或已认证的 `/api/file` 路由。

> 设计建议：工作台的所有文件写入放 Host，并经 `ctx.fs` 走（这样沙箱策略、观察策略、版本守卫都能生效）；只有"预览"走 `workspaceFiles`。

### 2.4 长任务、进度、后台排队、错误暴露

**【实测 + 文档】能，四件事都有对应机制。**

| 需求 | 机制 |
|---|---|
| 后台任务注册/排队 | `ctx.jobs`（`@deepseek-ai/dsh-jobs-local`：进程内 background job registry seam）+ 模型侧 `job_list / job_output / job_kill` 工具 + Web 侧 `@deepseek-ai/dsh-client-ui-jobs`（会话头部后台任务列表，点开是流式记录面板） |
| 几十天长任务 | 起子进程 / 起 job，产物落盘；**不要**指望一个 tool call 阻塞几十分钟 |
| 进度上报 | ① job 输出流（`job_output` 增量读）；② Host 侧 `@Remote({mode:'stream'})` 把进度作为 `AsyncIterable` 推给 Client；③ 会话投影 + `wire.view` 把派生状态算好推给 UI |
| 排队/定时 | `ctx.schedule`（`dsh-schedule`：Host 级持久提醒与任务，可投递到既有或新 Session）；`ctx.webhookRuntime`（`dsh-webhook`：HTTP webhook → 新 Workspace Session） |
| 出错暴露 | ① 插件激活失败 → 插件行 `fiberPhase` 失败 + 安装结果 `warnings`（**`apply()` 抛错时 UI 的具体表现未验证**）；② 工具抛错 → 返回 `isError` 结果给模型；`HarnessError` 保留 `ToolErrorInfo{name, code, reason?}`（`reason` 不进模型可见文本）；固定码有 `ABORTED`（取消）、`APPROVAL_REJECTED` / `CANCELLED` / `UNAVAILABLE`（审批）、`TOOL_TIMEOUT`（超时）；③ job 失败 → `status:'failed'` + `detail`（生产方 `done` reject 也转 failed）；模型经 `job_output` 取，外部从 `job/settled` 事件取；④ 日志用 `ctx.logger`，错误事件 `agent/error{agent,turn,step,error}` |

**`ctx.jobs` 的硬数字（实测 `Service.listService` + 源码）**：

| 项 | 值 |
|---|---|
| 方法 | `start(spec)→JobId` / `list(caller?)` / `get` / `read`（消费式游标）/ `readAt(id,from)`（非消费）/ `kill(id,caller?,reason?)` / `wait(id,timeoutMs,caller?,signal?)` / `remove` / `attachController` / `events` |
| spec | `JobSpec{ kind, label, owner?, output?, run(job): JobHooks }`，`JobHandle.append(text)`、`JobHandle.updateProgress(line)` |
| 结果 | `JobHooks{ cancel(reason), done: Promise<JobOutcome{status:'completed'|'killed'|'failed', detail?, result?}> }` |
| **并发上限** | **每个 owner 10 个**（running + stopping 合计） |
| 输出保留 | 环形缓冲 `retainBytes` 262144（结算后 16384），`pumpPollMs` 150 |
| **超时** | **无自动超时**——`wait()` 只等不杀，必须自己 `kill()` |
| 持久性 | 执行在**进程内**，只有 `job/registered` + `job/settled` 写会话日志 → **进程崩溃不恢复** |
| 进度链路 | `updateProgress()` → `JobView.progress` → `jobController.list/follow`（`@Remote({mode:'stream'})`）→ Web jobs 面板 |

> 含义：**"跑几十分钟"完全可行**，要自己实现超时/取消策略；要抗崩溃就得把中间产物落盘并用工程 JSON 记录阶段状态（不能只靠 job 内存）。

### 2.5 插件能注册什么（能力清单）

按 `cordis_inspect_query host Service` 实测到的服务目录（节选与短视频工作台相关的）：

`tools`（注册工具）、`subprocess`、`shell`/`terminals`/`terminalController`、`jobs`、`llm`、`agents`/`agentLoop`/`subagents`、`workflowEngine`、`commands`（人类命令）、`webServer`（HTTP 路由）、`storage`/`storageDomain`（KV 域）、`settings`、`credentials`、`attachments`（图片/文件二进制）、`sessionProjections`、`systemPrompt`、`fs`/`workspaceFiles`、`schedule`、`webhookRuntime`、`actionCards`（答案下方的交互卡）、`agentTeams`（共享任务板）、`sandbox`/`approval`/`permissionPresets`。

**其中对"短视频工作台"最关键的 5 个**：`tools`（模型可调）、`jobs`+`subprocess`（重活）、`webServer`（视频/图片流式预览路由）、`storageDomain`（项目状态）、`sessionProjections`+`wire.view`（进度显示）。

---

## 3. 界面能改到什么程度

> 详细证据见 [`docs/_research/ui.md`](_research/ui.md)。本节给结论。

### 3.1 总量的震撼点：**116 个可注册 slot**

【实测】来自安装版本源码 `dsh-cordis-client-runner\src\client\slot-catalog.ts`（文件头自述"与 inspect 同源的编译期契约"）：

| 维度 | 分布 |
|---|---|
| kind | `single` 45 / `list` 44 / `keyed` 20 / `chain` 4 / `hoc` 3 |
| scope | `root` 57 / `session` 54 / `session-maybe` 5 |
| 覆盖风险 | **纯增量 60** / 会顶掉原生 UI 53 / 包裹原生 3 |

> 关键：**有 60 个座位是"纯增量"**（注册上去是加东西，不会顶掉任何原生 UI）。工作台应该只碰这 60 个。

### 3.2 逐项判定（任务单点名的 6 项）

| # | 能力 | 判定 | 用什么 |
|---|---|---|---|
| 1 | **侧栏**新增入口 | ✅ **原生支持** | `sidebar.panellist`（id 必须与 `main` 面板 key 同名）+ `main`；页脚另有 `sidebar.footer.action` |
| 1b | 侧栏会话列表**加分组** | ❌ **不支持** | 唯一容器 `sidebar.workspaces` 是 single 且会 shadows；**建议放弃分组，改用独立入口** |
| 2 | **自定义面板** | ✅ **原生支持** | ① `main`（整页工作台，key 非 `conversation` 时不绑 session）② `sidebar.right.pane.tab` + `ctx.sidebarRightTabs.register()`（**右栏可停靠/可浮动/可拆分 20–80%/可多实例页签**）③ `conversation.view`（会话区另一种视图页签） |
| 2b | 面板**内部**多栏布局 | ⚠️ **自写** | 没有布局组件可用（且禁止 require Harness client 包），自己写 CSS Grid + `--dsw-alias-*` token |
| 3 | **表单** | ⚠️ **自写** | 无通用表单 slot。最接近的是 `settings.general.item`（一条偏好行）与 `settings.section`（整页设置） |
| 4a | **图片**预览 | ✅ **原生支持** | 出厂右栏文档预览含 PNG/JPEG/GIF/WebP/SVG；消息图片与工具产出图片也有专门座位 |
| 4b | **视频**预览 | ⚠️ **受限，需自写** | 出厂渲染器**不含视频**。正解：`ctx.sidebarRightTabs.register({ patterns:['*.mp4','*.mov'], priority:'extension', ... })` 注册一个预览类型 + 在 `sidebar.right.pane.tab` 提供 `<video>` body → 用户在文件树里点 `.mp4` 也能直接进你的播放器 |
| 5 | **时间线**（多轨/刻度/波形） | ❌ **无原生**，只能自写 | 116 个 slot 里没有任何时间线/波形座位。容器（工作台面板/右栏 tab）是原生的，**轨道控件必须自己写**（或把第三方库打进自己的 bundle）——这是本项目**最大的 UI 工作量** |
| 6 | **文件树** | ✅ **原生支持**（用出厂 Files 页签），⚠️ 定制受限 | 出厂右栏 `files` 页签：`remote.workspaceFiles.list/search` 逐层列目录、根为会话 cwd。第三方只能加 `sidebar.right.tab.files.actions` 这类行动作，**不能往树里插自定义节点** |

### 3.3 改 UI 的方式与硬规矩

**方式**：Client 插件（`client.js`）注册 slot 渲染 React 组件。

```js
window.__ModuleLoader__.load({
  id: '@local/my-plugin',
  factory(require) {
    const React = require('react')          // React 来自浏览器模块表
    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register(
          { name: 'conversation.composer.dock', id: 'my-entry', order: 100, label: '我的入口' },
          MyComponent,
        ))
      },
    }
  },
})
```

**硬规矩（违反会白屏/更糟）**：

1. 必须 `inject: ['slots']`，注册必须包在 `ctx.slots.inject(ownerKey, ...)` 里（owner 重挂自动重装）。
2. 资源一律 `ctx.effect` / `ctx.on` 注册并返回清理。
3. **禁止** `require('@deepseek-ai/dsh-client-ui-primitives')` 或任何 Harness client 包——组件抛错会让**整个 slot 条目**白屏（console: `slot entry crashed in '<slot>'`）。控件要自己写（可照原语的 `src/*.tsx` 抄语义：Modal 焦点/Escape、`role="switch"`+`aria-checked`）。
4. 样式只用 `--dsw-alias-*` token（约 130 个，light/dark 成对）；自建 token 走 `ctx.theme.overrideTokens()`。裸色只允许在图标/装饰里。
5. 不要替换 app root、不要往 `document.body` 追加、不要读别的插件的 DOM / 样式表。
6. 不要用 iframe 承载 Host 页面（拿不到主题 token / 明暗 / locale）。
7. 视频/波形等第三方库**必须打进自己的 client bundle**；禁 CDN / `<script>` 外链。

### 3.4 改 UI 的风险：升级会不会被覆盖

| 位置 | 升级时 | 结论 |
|---|---|---|
| DSH 安装目录（含出厂 client 包） | **整体替换** | 插件绝不能放这里 |
| `DSH_HOME`（`C:\Users\29485\.dsh`：会话、storage、profiles） | **保留** | 安全 |
| `profiles\web\package.json` / `cordis.patch.yml` / `node_modules` | **保留** | 配置层抗升级（文档明确：用户 patch 层升级保留） |
| **slot 契约**（key / kind / 注册选项 / ownerProps） | **会变**（已有先例：`v0.2.1-rc.4` 的 `reasoning-body-props` 改过 props） | **最高风险**——升级后必须复核 |
| 页面已加载的客户端模块 | **不自动换** | 跨 release 必须**刷新页面**；HMR 只在小版本内做替换，且**替换后插件内 React state 全丢、失败不回滚** |

**抗升级 6 条**（实施阶段照做）：
1. 只装成 profile 里的 bundle，绝不写进安装目录。
2. 只用文档化面（`slots/theme/locale/layout/sessions/workspaces/remote/sidebarRightTabs/commands/jobs`），不 require 任何 `@deepseek-ai/dsh-client-*`。
3. 样式全 token 化（token 改名只掉外观，不会崩）。
4. 所有 slot 组件包 ErrorBoundary + 兜底 UI。
5. 参数全部进插件 `Config`（patch 层升级保留）。
6. 建立升级冒烟清单：刷新页面 → diff 本报告 116 slot 基线 → 冒烟 6 个接触点（侧栏入口/工作台页/右栏预览 tab/工具进度卡/composer 按钮/设置页）。

---

## 4. 本机环境

> 全量实测见 [`docs/_research/env.md`](_research/env.md)。这里给结论。

### 4.1 硬件

| 项 | 值 |
|---|---|
| 机器 | MECHREVO Kuangshi16 Super（GM6PX8X），Windows 11 Home China 10.0.26300 64-bit |
| CPU | 13th Gen Intel i9-13900HX，**24 核 / 32 线程** |
| **GPU** | **NVIDIA RTX 4080 Laptop，12282 MiB（约 12 GB）**，驱动 610.74，`nvidia-smi` 可用；另 Intel UHD 核显 |
| 内存 | **31.73 GB**（巡检时可用 4.3 ~ 9.4 GB 波动） |
| **磁盘** | **C: 剩 9.66 GB（4.9%，告急）**；**E: 剩 77.92 GB**；D 剩 508.81 GB、F 剩 314.76 GB |
| WSL | 有 WSL2 2.2.4.0，但只有 Stopped 的 `docker-desktop`，**无 Ubuntu 等发行版** |

### 4.2 工具链（全部实测）

| 工具 | 版本 | 路径 |
|---|---|---|
| python | **3.14.2** | `C:\Python314\python.exe`（另 `py -0p` 还有 3.12/3.11/3.10 与 uv 的 3.12/3.11） |
| node | **v24.15.0** | `E:\Apps\nodejs\node.exe` |
| npm / pnpm | 12.2.3 / **11.21.0** | `E:\Apps\nodejs\` |
| **ffmpeg / ffprobe / ffplay** | N-113753-ga3f69cdec7（2024-02-21） | `D:\ffmpeg-master-latest-win64-gpl\bin\`，**已在 PATH** |
| git | 2.50.0.windows.2 | `D:\Git\cmd\git.exe`（`gh` 已登录 `mhgd3250905`） |
| yt-dlp | 2026.11.23 | `C:\Python314\Scripts\yt-dlp.exe` |
| deno / bun | 2.9.0 / 1.3.11 | winget Links |
| PowerShell | **只有 Windows PowerShell 5.1**（无 pwsh 7） | 本会话命令实际由 5.1 执行 |

### 4.3 Python 关键包（276 个）

有：`edge-tts 7.3.1`、`playwright 1.63.0`、`Pillow 12.3.0`、`numpy 2.4.2`、`requests 2.32.5`、`openai 2.24.0`、**`torch 2.11.0+cu128`**、`openai-whisper 20250625`、`pydub`、`av (PyAV 17.1.0)`、`onnxruntime 1.27.0`、`gradio`、`fastapi`、`mutagen`。
**缺**：`moviepy`、`ffmpeg-python`、`imageio`、`imageio-ffmpeg`、`srt`。

### 4.4 edge-tts 与 Playwright（两处"看着能用其实不能照文档写"的坑）

| 项 | 结论 |
|---|---|
| **edge-tts** | ① **命令 `edge-tts` 不存在**（不在 PATH、`Scripts` 里没有 console script，Python 3.14 的 pip 安装未生成）② 但 **`python -m edge_tts` 完全可用**（7.3.1），`--list-voices` 实测返回 317 行 → **微软语音服务可达**。→ 后续脚本统一写 `python -m edge_tts ...` |
| **Playwright Chromium** | ① Python playwright 1.63.0 + `playwright.exe` 在；② 浏览器**不在**默认 `%LOCALAPPDATA%\ms-playwright`（那里只有 marker），而在 **`PLAYWRIGHT_BROWSERS_PATH=E:\DevCaches\playwright`**（chromium-1140/1243/1254 + headless shell）；③ **实测 headless Chromium 153.0.8010.12 启动成功**；④ Node 侧**没有**全局 playwright/@playwright/test（只有 npx 缓存里的 playwright-core） |
| 浏览器 | Edge 158.0.4370.61（`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`）、Chrome 158.0.8127.108（`C:\Program Files\Google\Chrome\Application\chrome.exe`）；**都不在 PATH**，要用绝对路径 |

### 4.5 网络

| 目标 | 结果 |
|---|---|
| github.com | ✅ 200（1631 ms）；git over HTTPS ✅ |
| **`uuugk2/3D-Pose-Hub`** | ❌ **不存在**（`git ls-remote` exit 128 "Repository not found"；API `users/uuugk2` 与 `repos/...` 都 404；对照 octocat 200） |
| **`mhgd3250905/3D-Pose-Hub`** | ✅ **存在**（公开仓库，默认分支 `main`，HEAD `96263447…`，约 **1.42 GB**，最后推送 2026-12-07T15:57Z）→ **克隆请用这个 URL** |
| edge-tts 服务 | ✅ TCP 443 通（150.171.28.10:443），`--list-voices` 实测成功 → **可用** |
| npm | ✅ 官方源 `npm ping` PONG 1771 ms；npmmirror 200（170 ms，更快） |
| 代理 | 无 HTTP(S)_PROXY 环境变量；WinINET 系统代理**开着** `127.0.0.1:10808`。`Invoke-WebRequest` 走系统代理，**git / npm 不走** → 排查网络先确认这点 |
| git 全局配置 | `http.sslverify=false`（值得注意，但按要求未改） |

---

## 5. 工作目录现状

【实测】`E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker`

- **调研开始时（00:16）完全为空**（0 文件、无 `docs/`）。
- **没有 git 仓库**（`git status`/`git log` 均 fatal: not a git repository）。
- 当前（本次调研产生）：

```
DS-Pose-Video-Worker\
├── docs\
│   ├── harness-research.md        ← 本报告
│   └── _research\
│       ├── env.md                 （本机环境全量实测）
│       └── ui.md                  （UI 可扩展性全量 + 116 slot 目录）
└── plugins\
    └── zz-hello-test\             ← 第 8 节的加载探针（8 文件）
        ├── package.json
        ├── cordis.patch.yml
        ├── index.js
        ├── client.js
        ├── icon.svg
        ├── locale\{en,zh}.json
        └── docs\DETAIL.md
```

- 顶层**没有**任何项目代码、素材、计划文档。**Breaking 全链路的资产（选题/文案/分镜/3D 动作/配音/时间线/渲染/混音/质检）目前一个都不在这个目录里**——实施阶段需要新建。

---

## 6. 限制：上下文、单次时长、能不能被飞书唤醒

### 6.1 上下文长度

【实测】默认模型 `opencode-go/deepseek-v4.1-flash`，profile 里声明 **contextWindow = 1,000,000**（同族另有 `magpie` 路由组也是 1,000,000；`opencode-go/deepseek-v4.1-flash-free` 是 200,000）。
- 单次回复上限 `defaultMaxTokens: 32768`。
- 长了不会爆：**compaction 自动压缩** + **tool-result pruner**（阈值 `thresholdChars: 8192`，头 4096 / 尾 1024）已启用（preset `cordis` 里的 `compaction` 组）。
- 含义：**百万级上下文 + 自动压缩，足够撑一整条短视频的素材清单与多轮修改**；但工具输出仍会被裁剪，重要中间结果要**落盘**而不是只留在对话里。

### 6.2 单次任务时长

- **没有全局"单任务时长上限"**这种一刀切限制；限制分散在几处（实测数字如下）：

| 限制项 | 值 | 超出后 |
|---|---|---|
| **pwsh 执行器默认超时** | **120000 ms（2 分钟）** | **若 job 注册表在 → 转后台 job 返回 jobId（不杀进程）**；没有注册表才 kill |
| **pwsh 单次可覆盖上限** | **600000 ms（10 分钟）** | 同上 |
| pwsh 每流内存 / spill / grace | 64000 B / 64 MiB / 3000 ms | — |
| bash 执行器 | base 配 60000 ms（Windows 上 bash 禁用） | — |
| LLM 流式空闲超时 | 默认 300000 ms；本 profile 的 magpie 两段设 **600000 ms** | 断流重试（`dsh-llm-retry`） |
| 工具 deadline 策略 | `dsh-tool-call-timeout-policy` **无全局默认值**，只对声明了 `timeoutMs` 的工具生效；**未声明 = 无 deadline** | 返回 `TOOL_TIMEOUT` |
| 轮数/步数 | **未发现 `maxTurns`/`maxSteps` 硬上限**（未验证） | — |
| goal 自动续跑 | 默认 **256 轮**，判 blocked 至少要 3 轮 | — |
| 上下文压缩 | 阈值 0.8、headroom 65536、retain 0.16；pruner 8192/4096/1024；spill 内联 12500 tokens | 自动压缩 |

- **正确的长活姿势**：不要拿一个 tool call 阻塞几十分钟——**起 job 或起子进程**（`pwsh` 工具的 `run_in_background` 走的正是"转后台 job"这条），再用 `job_output` 增量读 / 让 UI 订阅进度流。
- 实测印证：本次调研里我给 3 个子 agent 跑了 5~20 分钟的调研、并多次 `wait_agent` 240~300 秒，模型侧没有任何超时。

### 6.3 能不能被飞书消息唤醒后连续工作

**【实测 + 本机插件源码】能，而且这正是当前架构的工作方式。**

飞书插件 `E:\AII-DS-Plugin\DS-Feishu-Plugin` README 第 38–51 行的链路：

```
群里的 @ 消息 → 长连接（protobuf 帧，自动 ACK）→ 过滤阶梯（群/发送者/@判定/按消息ID去重）
→ 落盘任务记录 →（可选）自动回「已收到」（实测 0.98 秒）
→ Agent.followup() 或 Agent.steer() → 会话开始工作
→ agent 用 feishu_read_task 读原文 → 用 feishu_reply 在原话题回复
```

要点：
- **`Agent.followup()` 能在会话没打开在屏幕上时唤醒它**（README 第 15–16 行原话："群消息变成一次进程内调用，即使会话没有在屏幕上打开也能唤醒"）。
- 会话忙时两条策略：**排队**（等当前回合结束，`followup`）/ **插队**（下一步并入，`steer`），配置页可切，默认排队。
- 任务记录落盘 + 按飞书消息 ID 去重 → **进程重启后不丢、不重复**。
- 边界：一个飞书 App ID 只能绑一个会话；只收群聊且必须 @；插件不注册开机自启。
- 本次实测：本会话就是在飞书任务唤醒下工作的（任务 id `7644dc53…`、`cff0b16b…`），中途还能并行跑 3 个子 agent。

> 实践建议：**把"长任务 + 飞书汇报"当成一个整体设计**——长任务全部走 job，汇报点设在阶段边界（不是每步），否则群消息会刷屏。

---

## 7. 建议的插件架构（一段话）

> **一句话：一个 bundle、两个半边、三个数据面。** 做成单个 bundle `@local/dsh-video-workbench`（装进 profile，源码留在 `DS-Pose-Video-Worker\plugins\`）。**Host 半边**是全部智力与重活的所在：一个 `WorkbenchService` 持有项目状态（`ctx.storage.domain` 落 `<DSH_HOME>/storages/…`，产物落工作区 `projects\<项目>\`），按九阶段（选题→文案→分镜素材表→3D 动作→配音→时间线→逐帧渲染→混音→成片质检）各暴露一个方法，方法内部用 `ctx.jobs` + `ctx.subprocess` 起 ffmpeg/python/edge-tts 子进程，把每条产物的元数据与进度写进 session projection；同一批方法再包装成 **agent tools**（`video_propose_topics` / `video_write_script` / `video_storyboard` / `video_render` / `video_tts` / `video_mix` / `video_qc`）并注册成 **human commands**，实现"一条逻辑两处调用"（模型能调、UI 能点、飞书能唤醒继续）；文件预览与成片流由 `ctx.webServer` 的 `/video-workbench/*` 路由提供。**Client 半边**只做薄壳：`sidebar.panellist` + `main`（key `pose-video`）一个整页工作台（左九阶段导航｜中表单/分镜表｜右预览与产物），右栏用 `ctx.sidebarRightTabs.register({ patterns:['*.mp4','*.mov','*.wav'] })` 注册可停靠/可浮动的视频与波形预览页签，会话内用 `tool.call.toolview`（按工具名派发）给每个重活工具一张进度卡、`chat.turnTail` 放阶段产物卡、`conversation.input.right` 放"▶ 开始/继续"、`composer.dock` 放阶段进度条、`settings.section` 放音色/分辨率/模型/ffmpeg 路径等配置；**时间线与波形控件是唯一必须自写的大件**（或把 wavesurfer 之类打进自己的 client bundle）。**第三面是数据**：工程目录 + 阶段产物 + 项目 JSON 全部落盘在工作区，保证"换一个模型/换一个会话也能接手"，插件本身不持有不可重建的状态。

---

## 8. zz-hello-test 最小测试插件：加载与运行验证

按任务单第 8 项，只做一个探针插件，不做其他插件。

### 8.1 它是什么

`E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\plugins\zz-hello-test\`（8 文件，照官方 `templates/decoration/` 模板）：

- `package.json`：`@local/zz-hello-test@0.1.0`，`dsh.bundle.patch` + `dsh.client{platform:web, immediately:true}`，导出 `./locale/*.json` 与 `./icon`。
- `cordis.patch.yml`：一行 insert。
- `index.js`（Host）：`apply(ctx)` → `ctx.effect()` 里用 `execFile('ffmpeg', ['-version'])` **执行一次**，把首行/退出码/起止时间/pstatus 写 `status.json` + 打日志。
- `client.js`（Client）：`conversation.composer.dock` 里渲染一行字 `zz-hello-test loaded · host ran ffmpeg -version once`。
- `locale/en.json`、`locale/zh.json`、`icon.svg`（36×36 原创 Z 字形）、`docs/DETAIL.md`。

### 8.2 验证结果

| 验证项 | 结果 | 证据 |
|---|---|---|
| JS 语法 | ✅ 通过 | `node --check` 对 index.mjs / client.mjs 均 exit 0 |
| JSON / SVG | ✅ 通过 | 三个 JSON `ConvertFrom-Json` 成功；`icon.svg` 解析成功（252 B，viewBox `0 0 36 36`） |
| 安装 | ✅ **成功** | `install_bundle` → `application: "applied"`、`warnings: []`、`exitCode: 0` |
| profile 装配 | ✅ 已写入 | `profiles/web/package.json` 的 `bundles` 与 `dependencies` 均出现 `@local/zz-hello-test`，`link:` 指向工作区 |
| Host 侧激活 | ✅ **active** | `plugin_manager list_plugins` → `{"entryId":"include:zz-hello-test","moduleName":"@local/zz-hello-test","enabled":true,"fiberPhase":"active","patchId":"zz-hello-test"}` |
| **执行 `ffmpeg -version`** | ✅ **成功** | 见下方 status.json，`exitCode: 0`，`line = "ffmpeg version N-113753-ga3f69cdec7-20240221 Copyright (c) 2000-2024 the FFmpeg developers"` |
| **热更新（禁→启）** | ✅ **成功** | 禁用后再启用，`application: applied`；`status.json` 时间戳从 `16:20:02` 变为 `16:24:07`，**进程未重启**，说明插件被真正重新激活 |
| Client 侧上线 | ⚠️ **已安装未渲染验证** | client 半边随 bundle 安装且 `application: applied`/无 warning；但本机 GUI 需认证令牌（`http://127.0.0.1:3080` 直接访问返回 **401**，令牌只在 `dsh web` 启动终端里），本次无法在无用户浏览器的情况下截图确认那行字 |

`status.json` 实际内容（`E:\AII-DeepSeek-Harness\zz-hello-test\status.json`）：

```json
{
  "ok": true,
  "startedAt": "2026-12-07T16:24:07.997Z",
  "finishedAt": "2026-12-07T16:24:08.674Z",
  "command": "ffmpeg -version",
  "exitCode": 0,
  "line": "ffmpeg version N-113753-ga3f69cdec7-20240221 Copyright (c) 2000-2024 the FFmpeg developers",
  "bytes": 2086,
  "profile": null
}
```

### 8.3 这轮验证额外确认的 4 个事实（对实施很有用）

1. **Host 插件进程里没有 `DSH_HOME` / `DSH_PROFILE` 环境变量**（`profile: null`，`process.env.DSH_HOME` 为空 → 我的代码回退到 `process.cwd()`，所以文件落在了 `E:\AII-DeepSeek-Harness\zz-hello-test\` 而不是 `C:\Users\29485\.dsh\`）。
   → **实施结论**：插件不要读 `DSH_*` 环境变量来找路径，要用框架给的能力（profile context / storage service / 插件自己的 `Config`）。
2. **插件真的能写任意路径**：写在会话工作目录之外也成功了。
3. **Host 进程 cwd = `E:\AII-DeepSeek-Harness`**（`启动 DeepSeek Harness.bat` 的 `cd /d "%~dp0"`），**不是**会话工作目录 → 任何"相对路径"写法都会落到错误位置，**必须用绝对路径**。
4. **profile 里有两处历史遗留**：`@local/dsh-locale-probe`、`@local/dsh-web-url-probe` 两个 `link:` 指向 `E:\AII-DS-Plugin\DS-Feishu-Plugin\tests\fixtures\...`（飞书插件测试夹具留下的）。本次按要求**未删除**，仅记录——它们会让插件列表里多两行，建议日后由开哥确认后清理。

---

## 9. 待确认项 / 建议的下一步

### 9.1 本次没查实的 7 件事（不影响结论，但实施时要实测）

> jobs 并发（10/owner）与超时、pwsh 超时（120s/600s）已在第 2.4 / 6.2 节查实；以下是剩下的。

1. **客户端那行字是否真的渲染出来了**——需要已登录浏览器（刷新页面看输入框下方，或用 CDP 接管已登录的 Chrome 复验）。直接访问 `http://127.0.0.1:3080` 返回 401。
2. **插件直接调 `ctx.shell` 时实际落到哪个沙箱模式**（`ctx.shell` 是 sandbox 感知的，但插件不是 Agent，没有 per-agent 的 mode 上下文）。
3. **`ctx.subprocess.spawn` 是否完全绕过沙箱**（`node:child_process` 已实测能绕；正规 seam 的实际策略未验证）。
4. **自定义 job kind 在 Web jobs 面板里的渲染效果**（会不会显示成通用记录）。
5. **job 崩溃恢复**：已确认"进程内、无恢复"，但没有验证"Host 重启后用工程 JSON 重建进度"的实际体验。
6. **飞书"页面关闭 + 完全无人值守"的长期可靠性**（插件 README 说 `followup()` 不需要页面打开；但长时间静默、多次唤醒、断线重连组合未做长跑验证）。
7. **权限为 `approval: never` 时，插件内部自建审批请求是否恒被拒绝**（这会影响"危险操作前问一句"的设计）。

### 9.2 建议开哥做的三件事

1. **确认仓库地址**：`uuugk2/3D-Pose-Hub` 不存在，实际是 `mhgd3250905/3D-Pose-Hub`（1.42 GB）。请确认这是不是"我们一直在做的"那个仓库。
2. **清理 C 盘或迁移**：C: 只剩 9.66 GB，pip 缓存与 `%TEMP%` 都在 C 盘。建议把 `TEMP`、pip cache、以及工作台的所有渲染输出都指到 E 盘。
3. **确认 `edge-tts` 用法**：命令不存在，后续一律 `python -m edge_tts`；若要 CLI，需要在 `C:\Python314\Scripts` 补一个 launcher。

### 9.3 第 1 阶段（等开哥批准后再开工）建议的施工顺序

| 阶段 | 内容 | 风险 |
|---|---|---|
| P0 | `sidebar.panellist` + `main` 整页工作台（静态壳：九阶段导航 + 空面板），验证侧栏入口与明暗主题 | 低 |
| P1 | Host `WorkbenchService` + `ctx.storage.domain` 项目状态 + `ctx.commands` + `conversation.input.right` 主按钮 | 低 |
| P2 | 阶段工具注册（`video_*`）+ `tool.call.toolview` 进度卡 + `chat.turnTail` 产物卡 | 中 |
| P3 | `ctx.jobs` 接 ffmpeg / python / edge-tts 实跑；`ctx.webServer` 预览路由 | 中 |
| P4 | 右栏视频/波形预览 tab（`sidebarRightTabs.register` + patterns）；**时间线控件自写** | 高（UI 工作量最大） |
| P5 | `settings.section` 配置页 + `shell.overlay` 全局进度 + 飞书阶段汇报 | 低 |

---

## 附录 A：本次新增/改动的所有文件

| 文件 | 说明 |
|---|---|
| `docs/harness-research.md` | 本报告 |
| `docs/_research/env.md` | 本机环境全量实测（子调研） |
| `docs/_research/ui.md` | UI 可扩展性全量 + 116 slot 目录（子调研） |
| `docs/_research/capabilities.md` | 插件能力边界 + 运行限制实测（子调研，152 行） |
| `plugins/zz-hello-test/**`（8 文件） | 第 8 节的加载探针 |
| `C:\Users\29485\.dsh\profiles\web\package.json`、`cordis.patch.yml` | 由 `install_bundle` 自动写入（新增 `@local/zz-hello-test` 一行） |
| `E:\AII-DeepSeek-Harness\zz-hello-test\status.json` | 探针运行证据（第 8 节已收录内容） |

**未删除任何既有文件；未修改 DSH 本体代码。**

## 附录 B：关键路径速查

```
DSH 安装：      C:\Users\29485\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh   (0.2.2-rc.5)
DSH_HOME：      C:\Users\29485\.dsh
profile：       C:\Users\29485\.dsh\profiles\web
官方文档：      <安装>\docs\                （user/develop、subsystems、cookbook、upgrade-guide…）
插件开发技能：  <安装>\node_modules\@deepseek-ai\dsh-agent-preset\skills\dsh-doc\
插件模板：      ...\skills\dsh-doc\templates\decoration\
preset 定义：   <安装>\node_modules\@deepseek-ai\dsh-web-app\presets\cordis.patch.yml
真实插件范例：  E:\AII-DS-Plugin\DS-Feishu-Plugin
本次工作目录：  E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker
GUI：           http://127.0.0.1:3080（需令牌；由 E:\AII-DeepSeek-Harness\启动 DeepSeek Harness.bat 拉起）
```
