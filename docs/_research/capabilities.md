# DSH 插件能力边界调研（capabilities.md）

- 调研对象：DeepSeek Harness 0.2.2-rc.5，npm 全局装于 `C:\Users\29485\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh`（下文记作 `<install>`），profile=`web`（`DSH_HOME=C:\Users\29485\.dsh`）。
- 性质：**只读调研**。未安装/卸载任何插件、未改 profile、未改 DSH 安装目录、未跑会改系统的命令。唯一写入是本报告。
- 时间：2026-12-08 00:18~00:40（+08:00）。
- 证据来源：①`<install>/docs/**` 官方中文文档（.zh.md）；②`cordis_inspect_query` 实时契约（下文记作 `inspect: Service.xxx`，完整 JSON 落在 `C:\Users\29485\AppData\Local\Temp\dsh-spill-j0ugBm\session-fa6cd1689318\5874bd8fed0e-cordis_inspect_query.txt`，引用行号即该文件的 JSON 行号）；③本机真实插件范例 `E:\AII-DS-Plugin\DS-Feishu-Plugin`；④已装包的 `lib/*.js` 默认值。
- 标注约定：**证据** = 文档/实时契约明确写出，或本机包源码可见；**推断** = 由证据组合得出、未见明文；**未验证** = 需要实测。
- 路径差异说明：任务给的路径是 `E:\AII-DS-Harness\...`，该盘符目录不存在；真实工作目录为 `E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker`（与同目录 `docs/_research/env.md` 一致），故落盘于此。

---

## 1. 执行本机命令

### 1.1 三层能力定位（谁管什么）

| 层 | 服务 | 语义 | 适用 |
|---|---|---|---|
| 原始进程 | `ctx.subprocess`（`SubprocessRuntime`，abstract seam） | `argv` 原语，**不经 shell 解释**，无任何默认值 | 直接 spawn node/python/ffmpeg/Chromium（自己拼 argv） |
| 命令执行器 | `ctx.shell`（`ShellExecutor`，abstract seam） | 命令字符串 + shell 解释（`bash -c` / `pwsh -Command`）、超时、输出上限、沙箱事实 | 想复用 harness 的默认超时/输出截断/沙箱 |
| 持久 PTY | `ctx.terminals`（`TerminalSessionService`） | 真终端会话（node-pty），有 scrollback、前台进程组、单发送 | 交互式 CLI、需要 tty 的程序 |
| PTY 的 Web 控制面 | `ctx.terminalController` | `@Remote` 方法，浏览器端驱动/观察终端 | 给 Web UI 开终端窗格（宿主插件一般不用） |

**证据**
- `ctx.subprocess` 方法：`resolveExecutable(command, env?, signal?): Promise<string>`、`terminalEnvironment(signal?)`、`spawn(spec): SubprocessHandle`、`spawnTerminal(spec): Promise<SubprocessTerminalHandle>` —— `<install>/docs/subsystems/subprocess.zh.md:292,299,308,317`；`inspect: Service.subprocess`（4 个 abstract 方法同上）。
- `ctx.shell` 方法：`resolve(request): ShellExecSpec`、`execute(spec): Promise<ShellExecution>` —— `<install>/docs/subsystems/shell.zh.md:268,277`；`inspect: Service.shell`（抽象列表含 `resolve`/`execute` 与 `sandboxMode`）。
- `ctx.terminals` 方法：`registerBackend`、`listBackends`、`spawn(owner: Agent, request, signal?)`、`hasOwnerActivity`、`startSend`、`read`、`signal`、`kill(owner,id,reason?)`、`list` —— `<install>/docs/subsystems/terminal.zh.md:113-178`；`inspect: Service.terminals`。
- `ctx.terminalController`：`environment`/`shells`/`list`/`create`/`openForAgent`/`readScreen`/`inspectActivity`/`watch(stream)`/`retain(stream)`/`attach(RemoteStream)`/`rename`/`close` —— `<install>/docs/subsystems/workspace.zh.md:306-324`；`inspect: Service.terminalController`。
- 文档明说二者分工：`dsh-shell` 重导出 subprocess 词汇，“本 seam 返回进程句柄，不注册后台任务”；后台任务归 jobs —— `shell.zh.md:5`。

### 1.2 `ctx.subprocess` 精确契约（spawn / stdio / 退出码 / cwd / env / kill / 超时）

- **spawn**：`spawn(spec: SubprocessSpawnSpec): SubprocessHandle`，同步返回活句柄；`spec` 完全显式、**不应用任何默认值**；`argv` 不经 shell 解释。**证据** `subprocess.zh.md:93,95-102,274`。
- **spec 字段**：`argv: readonly string[]`、`cwd: string`、`stdio: {stdin, stdout, stderr, control?}`、`graceMs: number`（正有限、≤`MAX_TIMER_DELAY_MS`）、`signal?: AbortSignal`、`env?: NodeJS.ProcessEnv`。**证据** `subprocess.zh.md:102-133`。
- **stdin/stdout/stderr 模式**：`stdin: 'ignore' | 'pipe' | {data: string}`；`stdout/stderr: 'pipe' | 'inherit' | SubprocessCollect`；`SubprocessCollect = { maxBytes, spill?: { maxBytes } }`。**证据** `subprocess.zh.md:49,59-68,77,82-89`。
- **流式读取**：`'pipe'` 暴露原始 `Readable`（可边跑边读）；collect 模式用**偏移游标、非消费式**读取器 `readFrom(fromByte): {text, nextOffset, lossy, spillPath?}`；溢出保留**尾部**，完整流落 spill 文件。**证据** `subprocess.zh.md:137,186-220`。
- **exit code**：`done: Promise<SubprocessOutcome>`，`{ exitCode: number|null, signal: NodeJS.Signals|null }`；**故意不带超时/取消归因**（调用方自己读 signal 分类），**不带输出**（结算后仍可经 `handle.collected` 读）。**证据** `subprocess.zh.md:160,223-240`。
- **cwd/env**：`spec.cwd`；`spec.env` 合并到 provider 清洗后的父环境之上，`undefined` 是 tombstone 删除项；`DSH_*` 命名空间归 harness。**证据** `subprocess.zh.md:106,124-131`。
- **中途 kill**：`handle.terminate(): void`（幂等，`spec.signal` 触发同一流程）；`waitForExit(signal?): Promise<boolean>` 等“受管 range 清空”。**证据** `subprocess.zh.md:161-175`。
- **超时机制**：seam 本身**没有超时**——只有 `graceMs`（终止流程的宽限）与调用方自备的 `AbortSignal`；deadline 归调用方。**证据** `subprocess.zh.md:109-123,225,306`。
- **PTY 原语**：`spawnTerminal(spec)` 返回句柄 `pid`、有序输出、`done`、`write`、`resize(cols,rows)`、`inspectForeground`、`inspectActivity`（`idle|busy|unknown`）、`signalForeground`、`terminate`；`terminalEnvironment` 给平台与 defaultShell。**证据** `subprocess.zh.md:245-251`。
- **注入**：插件用 `ctx.subprocess`/`ctx.shell` 需声明依赖（Cordis `inject`）以保证加载顺序；`ctx.get('x')` 可在未声明时读到，但存在**竞态**（Feishu 插件源码注释记录过 credentials 的丢 race 事故）——**证据** `E:\AII-DS-Plugin\DS-Feishu-Plugin\index.js:34-42`。
- **实测旁证**：Host 插件代码跑在 DSH Node 进程里，可直接 `import { execFile } from 'node:child_process'`（上级已用 zz-hello-test 插件实测 `ffmpeg -version` 成功）。**证据**：上级 lead 实测（本条由上级提供，未重复验证）。

### 1.3 沙箱 / 审批会不会拦插件发起的进程

- 沙箱 seam = **argv 包装器**：`ctx.sandbox.confine(argv, policy, signal): Promise<ConfinedArgv>`；`SandboxMode = 'read-only' | 'workspace-write' | 'danger-full-access'`，**只管文件效果**（网络/进程可见性不在定义内）；`danger-full-access` 的消费方**直接 spawn 原始 argv，不调用 `ctx.sandbox`**。**证据** `<install>/docs/subsystems/sandbox.zh.md:20,23,195`。
- 只有“confining”的 shell 执行器（`bash-sandbox`/`pwsh-sandbox`）会调 `ctx.sandbox`；工具调用把**会话解析出的**策略带进 spec，**更低层的调用（插件直调）回落到部署策略**。**证据** `...\@deepseek-ai\dsh-pwsh-sandbox\lib\types\index.d.ts:51-56`。
- 部署默认策略由 `sandbox-policy` 配置：`mode: process.env.DSH_PERMISSION_MODE ?? 'workspace-write'`、`workspaceRoot: process.cwd()`。**证据** `...\@deepseek-ai\dsh-base\cordis.patch.yml:243-247`；实测环境变量 `DSH_PERMISSION_MODE` **未设置**（`Get-ChildItem Env:DSH*` 只有 `DSH_HOME/DSH_INSTALL_DIR/DSH_NODE_EXECUTABLE/DSH_PROFILE/DSH_PROFILE_DIR/DSH_SESSION_ID/DSH_SHELL/DSH_WEB_URL`）→ 部署默认 `workspace-write`。
- 会话级预设由 profile 覆盖：`read-only/workspace-write/danger-full-access` 三档，`defaultPreset: danger-full-access`（approval 策略 `never`）。**证据** `C:\Users\29485\.dsh\profiles\web\cordis.patch.yml:209-222`。
- 审批：`ctx.approval.request(req)` 先施加会话 `ask|never` 策略；**消费方是工具层**（`dsh-tools`、`dsh-tool-bash`），`never` 对任何 ask 确定性返回 rejected。**证据** `<install>/docs/subsystems/approval.zh.md:5,33-46`。
- **结论（证据+推断）**：插件**直接** `node:child_process` / `ctx.subprocess.spawn` **不受** DSH 沙箱与审批约束（subprocess seam 全文不提 approval，沙箱只在消费方包装 argv）；只有走 `ctx.shell` 的 sandboxing 执行器时才被按策略 confine，且插件直调时用部署默认（本机 = `workspace-write`，非会话预设）。要用审批需自己 `ctx.approval.request`（**推断**，未见插件侧示例）。

---

## 2. 调用模型

### 2.1 `ctx.llm` 契约（inspect 实时签名）

`inspect: Service.llm`（spill 文件 JSON 行 1101-1151）给出 15 个方法，关键：

```ts
stream(options: GenerateOptions): AsyncIterable<StreamChunk>          // 唯一的模型调用入口
listProviders(): LlmProviderInfo[]
listModels(provider: string): Promise<LlmModelInfo[]>
resolveModelInfo(provider: string, model: string, signal?): Promise<LlmResolvedModelInfo>
resolveCallConfig(config: LlmCallConfig, signal?): Promise<LlmCallConfig>
prepareCall(config: LlmCallConfig, signal?, configure?: ConfigureCall): Promise<PreparedLlmCall>
providerRetryPolicy(provider: string): ResolvedRetryPolicy
registerAdapter(providers: string[], adapter: LlmAdapter): AdapterRegistrationHandle
registerConfigurableProviders(...) / registerModelDiscovery(...) / discoverModels(...)
imageRequestPricing / imageRequestTarget / fileRequestText / deepseekLlmApiExtensions(另一个 service)
```

- **没有 `complete()`**；非流式 = 自己把 `stream()` 迭代完（`BlockAssembler` 折叠）。**证据**：`ctx.llm` 方法表如上；`<install>/docs/subsystems/llm-streaming.zh.md:431-435`（“一次模型调用是一个完全组装好的 `GenerateOptions`，适配器以 `StreamChunk` 流作答”）。
- **GenerateOptions**（请求）：`provider: string`、`model: string`、`reasoningEffort?`、`messages: RequestMessage[]`、`system?: string`、`tools?: ToolSchema[]`、`toolHistory?`、`temperature?`、`maxTokens?`、`stop?`、`signal?`、`sessionId?`、`purpose?`。**证据** `llm-streaming.zh.md:667-709`。
- **响应块**：`StreamChunk` 封闭联合 `block-start / text-delta / reasoning-delta / tool-call-delta / block-end / usage / finish`；`finish` 带 `reason: stop|tool-calls|max-tokens|aborted{failure}|error{failure}`。**证据** `llm-streaming.zh.md:203-215,719-726`。
- **工具调用**：在请求里传 `tools: ToolSchema[]`（`{name, description, parameters}`），模型产出 `tool-call` 块（`arguments` 全程是原始 JSON 字符串）——**工具循环要插件自己写**。**证据** `llm-streaming.zh.md:203-215,740-752`。
- **token 计量**：`usage: TokenUsage {inputTokens, outputTokens, totalTokens?, cacheReadTokens?, cacheWriteTokens?, reasoningTokens?}`（互不重叠，缓存单列）。**证据** `llm-streaming.zh.md:353-367`。
- **重试/超时**：一次 `stream()` = **一次提供方尝试**（适配器禁库级重试；agent 层恢复才开新 attempt）——直接调 `ctx.llm.stream()` 的调用方“仍然只尝试一次”，需自建重试。`streamIdleTimeoutMs` 正有限，默认 **300000ms(5min)**（pi-ai provider），到期映射 `TIMEOUT`。**证据** `llm-streaming.zh.md:303-304`；`...\dsh-llm-pi-ai\src\config.ts:47`（`DEFAULT_STREAM_IDLE_TIMEOUT_MS = 300_000`）与 `config.ts:460`（`source.streamIdleTimeoutMs ?? DEFAULT_...`）。
- **是否需要 inject**：要。声明 `export const inject = ['llm']` 保证 llm 服务先就绪；不声明时 `ctx.get('llm')` 可能拿到 undefined 或竞态。**证据** `E:\AII-DS-Plugin\DS-Feishu-Plugin\index.js:34-42`（把 `credentials` 从可选改必填的原因写在注释里）。

**最小调用样例（推断拼装，来自上述类型）**

```ts
// plugin: export const inject = ['llm']
import { BlockAssembler } from '@deepseek-ai/dsh-llm'
const assembler = new BlockAssembler()
for await (const chunk of ctx.llm.stream({
  provider: 'opencode-go',            // 或 'magpie'
  model: 'deepseek-v4.1-flash',
  messages: [{ role: 'user', content: [{ type: 'text', text: '你好' }] }],
  maxTokens: 1024,
  signal: ac.signal,
})) assembler.push(chunk)
const msg = assembler.message({ provider: 'opencode-go', model: 'deepseek-v4.1-flash' })
const usage = assembler.usage            // TokenUsage | undefined
const finish = assembler.finish          // stop|tool-calls|...
```

### 2.2 当前 profile 的 provider / 默认模型 / 上下文窗口

- provider 表（`llm-pi-ai` 段）：`magpie`（`openai-completions`，`baseURL http://127.0.0.1:3425/v1`，10 个模型，含 `auto/deepseek-v4.1-flash` contextWindow **1000000**、`streamIdleTimeoutMs: 600000`、`defaultMaxTokens: 32768`）；`magpie-anthropic`（`anthropic-messages`，`auto/glm-5.4` 500000 等，`streamIdleTimeoutMs: 600000`）；`opencode-go`（只有 `apiKeyEnv: OPENCODE_GO_API_KEY`，模型来自适配器内置目录）。**证据** `C:\Users\29485\.dsh\profiles\web\cordis.patch.yml:18-199`。
- 默认模型：`provider: opencode-go`、`model: deepseek-v4.1-flash`、`reasoningEffort: max`。**证据** 同上文件 `:8-12`（`agent-default-model` 段）。
- 该模型精确能力（pi-ai 内置目录）：`contextWindow: 1000000`、`maxTokens: 384000`、`reasoning: true`、`input: [text, image]`。**证据** `...\@earendil-works\pi-ai\dist\providers\data\opencode-go.json`（键 `chat:deepseek-v4.1-flash`）。
- 运行时查询方式：`ctx.llm.resolveModelInfo(provider, model)` → `.context.contextWindow`；`ctx.agentDefaultModel.currentSelection()` → 当前默认选择。**证据** `inspect: Service.llm` / `Service.agentDefaultModel`。

### 2.3 起子 agent（长活）

- `ctx.subagents`（`SubagentRuntime`）：`startActivation(spec: SubagentActivationSpec): Promise<SubagentActivation>`（`childId`、`name`、`messageId?`、`result: Promise<SubagentResult>`、`dispose()`）；已注册 provider `spawn` / `fork`（本机 base 组合已挂）；`sendMessage/by name`、`interrupt`、`listDescendants`、`waitForTreeWork(root)`。另有 `ctx.agents.create/resume`、`ctx.agentLoop.create/createAgent/resume`。**证据** `inspect: Service.subagents/agents/agentLoop`；`<install>/docs/subsystems/subagent.zh.md:441-618`；子 agent provider 组合 `<install>\...\dsh-base\cordis.patch.yml:374-405`。
- 差别：**直接调 LLM** = 一次提供方调用，插件自己跑工具循环、自己管上下文/重试/持久化；**子 agent** = 独立 Session + 完整工具栈 + 轮次驱动 + 结果投递（`SubagentResult{output, structured?, diagnostic?, stopReason}`），可后台跑、可继续发消息，父级可 `waitForTreeWork`。**证据** `subagent.zh.md:9,140,253-338`。

---

## 3. 文件读写

- **插件宿主代码（in-process）= 无 DSH 沙箱**。`import fs from 'node:fs'` / `node:fs/promises` 可行、**不需要 inject**，不受会话工作目录限制，只有 OS ACL 约束。**证据（实测范例）** `E:\AII-DS-Plugin\DS-Feishu-Plugin\lib\storage.js:23,57,61,242`（`import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'`，写到 `<DSH_HOME>`）；**结构证据** 沙箱 seam 只包 argv（`sandbox.zh.md:23,195`），`fs-sandbox` 只是 `ctx.fs` 的一个 provider（`<install>\...\dsh-base\cordis.patch.yml:540-543`）。
- `ctx.fs`（`FileSystem`，abstract seam）方法：`resolve`、`processPath`、`processPathFromHostPath`、`fileUrl`、`contains`、`stat`、`lstat`、`readText`、`streamText`、`readBytes`、`readByteRange`、`listDir`、`writeText`、`editText`、`patchText`、`deleteFile`、`moveFile`。**证据** `<install>/docs/subsystems/filesystem.zh.md:403-615`；`inspect: Service.fs`。
- 本机 `ctx.fs` 后端 = `dsh-fs-sandbox`：**只围栏写**（`writeText/editText/patchText/deleteFile/moveFile`），**读保持本地文件系统行为**；`read-only` 拒绝一切变更、`workspace-write` 只允许会话工作区/额外根/临时区、`danger-full-access` 不限制。**证据** `...\@deepseek-ai\dsh-fs-sandbox\README.zh.md`（“概述”段：`read-only` 拒绝所有变更……同时保留本地文件系统的读取行为）。
- 沙箱策略按调用传入 `sandboxPolicy` 参数；省略则“留给后端自己的默认”。**证据** `filesystem.zh.md:553-556,568,583,597,615`。
- `workspaceFiles`（`ctx.workspaceFiles`）是**给浏览器**的 Remote 读写/观察面（`read/readBytes/stat/list/search/changes`），不是插件首选。**证据** `inspect: Service.workspaceFiles`。
- **结论**：读任意路径 = 能（`node:fs` 无条件；`ctx.fs` 读也不受 mode 限制）；写任意路径 = 能（`node:fs`），但走会话文件工具/`ctx.fs` 时受 sandbox 模式约束（本机部署默认 `workspace-write`，当前会话预设 `danger-full-access` 则不限）。

---

## 4. 长任务 / 进度 / 后台队列

### 4.1 `ctx.jobs`（`JobRegistry`）—— 能做后台任务

`inspect: Service.jobs`（spill JSON 行 1020-1052）实时签名：

```ts
abstract readonly events: JobEvents
abstract start(spec: JobSpec): JobId
abstract list(caller?: SessionId): JobView[]
abstract get(id: JobId, caller?: SessionId): JobView
abstract read(id: JobId, caller?: SessionId): JobRead
abstract readAt(id: JobId, from: number, caller?: SessionId): JobOutputRead
abstract kill(id: JobId, caller?: SessionId, reason?: string): 'requested' | 'already-finished'
abstract wait(id: JobId, timeoutMs: number, caller?: SessionId, signal?: AbortSignal): Promise<JobView>
abstract remove(id: JobId, caller?: SessionId): void
abstract attachController(name: string): () => void
```

- **注册**：`JobSpec{kind, label, owner?: SessionId, toolCall?, outputLimitBytes?, output?: JobOutputSource[], run(job: JobHandle): JobHooks}`；`JobHandle{id, append(text, opts?), updateProgress(line)}`；`JobHooks{cancel(reason?), done: Promise<JobOutcome>}`；`JobOutcome{status:'completed'|'killed'|'failed', detail?, result?}`。`JobKindMap` **可由插件 declaration merging 扩展**。**证据** `<install>/docs/subsystems/jobs.zh.md:16-19,88-122,134-190`。
- **并发上限**：`maxConcurrentJobsPerOwner` 默认 **10**（按精确 owner 计 `running`+`stopping`，无主 job 共享一桶，结算释放容量）。**证据** `jobs.zh.md:386`。
- **输出环**：`retainBytes` 默认 **262144**（运行期）、`settledRetainBytes` 默认 **16384**（结算后裁剪）、`pumpPollMs` 默认 **150**；模型用消费式游标（`read`），观察者用绝对偏移（`readAt`），互不干扰；`JobChannel = stdout|stderr|log`。**证据** `jobs.zh.md:234,386`。
- **进度上报**：`JobHandle.updateProgress(line)` → 投影 `JobView.progress`（结算时清除；终态原因进 `detail`）。**证据** `jobs.zh.md:149,269,294-297`。
- **取消**：`registry.kill(id, caller?, reason?)` 请求取消（返回 `requested`/`already-finished`，reason 并入终态 detail）；生产方实现同步、幂等的 `cancel()`；**没有自动超时**，`wait(id, timeoutMs)` 只等不杀。**证据** `jobs.zh.md:157-171,505-529`。
- **持久性**：**执行在进程内**（`dsh-jobs-local`）；只有 `job/registered` + `job/settled` 两条事件写进 owner Session 日志；崩溃/硬退可能**缺 `job/settled`**，**不做执行恢复**；`job/settled` 可能晚于 `turn/end`。**证据** `jobs.zh.md:23-31,449-455`。
- **给模型/B UI**：模型侧 `job_list`/`job_output`/`job_kill`（`wait`/`timeout_ms`）；UI 侧 `ctx.jobController.list/follow` 是 `@Remote({mode:'stream'})` 流。**证据** `<install>/docs/tool-catalog.zh.md:2384-2426`；`inspect: Service.jobController`（spill 1005-1017）；`jobs.zh.md:400-437`。

### 4.2 进度怎么呈现给用户

- **job 进度**：`updateProgress` → `JobView.progress` → `jobController.list/follow` Remote 流 → Web 的 jobs 面板（`@deepseek-ai/dsh-client-ui-jobs` 已装）。**证据** `jobs.zh.md:400-437`；包列表含 `dsh-client-ui-jobs`。
- **自建流**：宿主 Service 方法标 `@Remote({mode:'stream'})` 返回 `Iterable/AsyncIterable/RemoteStream<Out,In>`，Gateway 逐项推给浏览器（`/api/remote.mux`）；但**需要配对的 client half 去订阅/渲染**，纯宿主插件不会自动出现在 UI。**证据** `<install>/docs/api-gateway.zh.md:62`。
- **工具卡**：`presentCall(args)`/`presentResult(args,result)` 纯函数，决定 pending/完成卡（generic/terminal/diff/search/read/web）。**证据** `<install>/docs/subsystems/tools.zh.md:85-102,631-636`。
- **写进会话让模型看到**：工具结果 `content`；`exec.deferContext(msg)` / `additionalContexts`（下一步上下文）；`agent.inject(msg)`（不唤醒）；`agent.followup/steer`（唤醒）。**证据** `tools.zh.md:357-386`；`<install>/docs/subsystems/core.zh.md:110-147`。

### 4.3 出错怎么暴露

- **工具抛错**：归一化为 `isError` 结果；抛 `HarnessError` 时保留 `ToolErrorInfo{name, code, reason?}`（模型只看 message；`reason` 只进持久投影）；取消 → `AbortError` + `ABORTED`；审批拒绝 → `APPROVAL_REJECTED/CANCELLED/UNAVAILABLE`；超时策略 → `TOOL_TIMEOUT`。**证据** `tools.zh.md:535,574`（“注册表在以下情况设置 info：…”）。
- **job 失败**：`JobOutcome.status='failed'` + `detail`；生产方 `done` reject 会被运行时转成 `failed`（且 `producerReported=false`）；模型侧 `job_output` 读取状态，`job/settled` 事件带 `cause`/`detail`。**证据** `jobs.zh.md:27,157-171,175-190`。
- **宿主日志/事件**：`ctx.logger(name)` / `ctx.logger.info|warn`（`<install>/docs/cordis-api/context.zh.md:133-140`）；`agent/error` 事件载荷 `{agent, turn, step, error}`（`core.zh.md:936-951`）。
- **插件 `apply()` 加载期抛错**：由 Cordis loader 记为该 entry 加载失败（fiberPhase failed）+ 日志；**具体呈现（是否弹警告/是否阻断其他插件）未验证**。
- **Remote 调用错误**：Gateway 以错误码返回（如 `gateway/*`、`subagent/*`、`schedule/input-invalid` 等），插件写自己的 `@Remote` 方法时应沿用该错误词汇。**证据** `inspect: Service.subagents`/`Service.schedule` 注释；`api-gateway.zh.md`。

### 4.4 能不能跑几十分钟

- **能**：①自管 `ctx.subprocess` 句柄（无超时，靠 `signal`+`terminate`）；②注册为 job（无超时，受 owner 10 并发与 256KB 环约束）；③模型侧 `run_in_background`（“No timeout applies”）。**证据** `subprocess.zh.md:225`；`jobs.zh.md:386`；`tool-catalog.zh.md:729,934`。
- **限制**：进程/job 都随 Host 进程存活（composition teardown 会终止并等待退出）；**无崩溃恢复**；job 记录只在会话日志、执行实体丢失。**证据** `subprocess.zh.md:277`；`jobs.zh.md:31,449-455`。

---

## 5. 运行限制（含具体数字）

### 5.1 上下文 / 压缩 / 裁剪

- 默认模型上下文窗口 **1,000,000 tokens**；单次输出上限（目录声明）**384,000**。**证据** pi-ai `opencode-go.json`（`contextWindow: 1000000`, `maxTokens: 384000`）。
- 自动压缩 `compaction-basic` 默认：`thresholdRatio 0.8`、`headroomTokens 65536`、`retainRatio 0.16`、`compactionRetries 1`、`maxOverflowRetries 1`、`auto true`。**证据** `<install>/docs/config-catalog.zh.md:790-825`。
- 工具结果裁剪 `tool-result-pruner`：`thresholdChars 8192`、`headChars 4096`、`tailChars 1024`。**证据** `config-catalog.zh.md:839-846`；preset 里同样配置 `<install>\...\dsh-web-app\presets\cordis.patch.yml:79-84`。
- spill 内联上限：`maxInlineTokens 12500`（超限落 spill 文件）。**证据** `<install>\...\dsh-base\cordis.patch.yml:424-427`。
- 运行中可读压力：`ctx.tokenMeter.contextPressure(session)` → `{pressureTokens, contextWindow}`。**证据** `inspect: Service.tokenMeter`。

### 5.2 单次时长上限

| 项 | 值 | 证据 |
|---|---|---|
| `pwsh` 执行器默认超时 | **120000 ms（2 min）** | `...\@deepseek-ai\dsh-pwsh-local\lib\index.js:142`（`timeoutMs: z.number().default(12e4)`） |
| `pwsh` 单次可覆盖上限 | **600000 ms（10 min）** | 同上 `:143`（`maxTimeoutMs ... default(6e5)`） |
| `bash` 执行器超时 | 60000 ms（base 显式配置；Windows 上禁用） | `<install>\...\dsh-base\cordis.patch.yml:249-253` |
| 每流输出内存上限 | **64000 B** | pwsh-local `lib/index.js:144`（`maxOutputBytes ... default(64e3)`） |
| 每流 spill 文件上限 | **64 MiB** | pwsh-local `lib/index.js:104,145` |
| 终止宽限 `graceMs` | **3000 ms** | pwsh-local `lib/index.js:102,146` |
| 超时后行为（有 job 注册表） | 命令**转后台 job**并返回 jobId（不杀） | `...\dsh-tool-pwsh\lib\index.js:465-473`；描述见 `:506` |
| 超时后行为（无 job 注册表） | 直接 kill 并标 `timedOut` | 同上 `:506`（另一条描述分支） |
| `streamIdleTimeoutMs` | 默认 **300000 ms**；profile 的 magpie 两段设为 **600000 ms** | pi-ai `src/config.ts:47,460`；`C:\Users\29485\.dsh\profiles\web\cordis.patch.yml:113,196` |
| `tool-call-timeout-policy` | **无全局默认值配置**：仅强制各 `ToolDefinition.timeoutMs` 声明（未声明 = 无 deadline） | `tools.zh.md:63-70`；config-catalog 无其 Config 段（仅出现于依赖表） |
| 单次任务/单轮硬上限 | **未发现**；无 `maxTurns`/`maxSteps` 配置项 | 文档检索无命中（`grep maxTurns|maxSteps` 0 结果）→ 视为“无硬上限”，**未验证** |
| goal 自动续跑轮数 | 默认 **256** 轮；`blocked` 至少 **3** 轮才允许自报 | `...\dsh-goal\lib\index.js:589`（`defaultMaxGoalRounds: z.number().default(256)`）；`tool-catalog.zh.md:1666` |
| 会话总时长 | **无上限**（受 Host 进程存活 + 上下文压缩约束）；**推断** | — |

### 5.3 飞书消息能否无人值守唤醒会话（外部插件范例）

- **能**，前提：DSH Web Host 进程在跑（插件属于 Host 进程），且该会话已配对机器人。会话**不需要**在屏幕上打开。
- 机制：插件加载时异步 `restore` 绑定（长连接无需公网地址）；收到群 @ → 过滤阶梯（群/发送者/@判定/消息 ID 去重）→ 落盘任务 → 可选自动“已收到” → `sessionController.resolveAgent(sessionId)`（**可冷恢复未加载会话**）→ `Agent.followup(msg)`（默认，独占一个 turn，忙时排队）或 `Agent.steer(msg)`（下一步并入）。**证据** `E:\AII-DS-Plugin\DS-Feishu-Plugin\index.js:298-354`（restore 与 resolveAgent：315-326）；`lib/bridge.js:780-840`；`inspect: Service.sessionController.resolveAgent(sessionId): Promise<ApiSessionAgentResult>`（spill 1548-1553）；README.md:38-49。
- 串行/并发：同一会话的 turn 由 Agent driver 串行；`queue` 模式下多条消息依次排队各占一个 turn，`steer` 模式在步骤边界插入（README 实测 4 条并发消息并入同一回合）。
- 空闲/超时：插件自己**无会话空闲超时**；长连接断线按 **1s→60s 指数退避重连**，keepalive ping 默认 **120 s**；断线期间任务仍落盘，可手动重投（`deliveryError` 状态）。**证据** `lib/feishu/long-connection.js:34-39,120-126,149-153`。
- 已知边界：一个飞书 App ID 只能绑一个会话；只收群聊 @；不注册系统服务/开机自启（README.md:139-145）。

### 5.4 官方“长任务跨轮续跑”机制

- **goal**（同会话续跑）：持久 `goal/change` 事件 + `dsh-goal-round-driver`；仅当 agent **idle** 且有 active、已启用、仍有额度的 goal 时，排入一条 goal Round 提示（`<goal_round>`）；只有**进入步骤的 goal user/message** 消耗轮次；complete/pause/blocked/额度尽/持久写失败/取消/卸载都会停；额度尽记 `round-limit` blocker；**resume/fork 后不自动续跑，必须人明确 resume**。**证据** `...\dsh-goal-round-driver\README.zh.md`（“每轮做什么/何时停止续行/resume 或 fork 之后”）；`<install>/docs/subsystems/goal.zh.md:187-264`；`inspect: Service.goals`。
- **schedule**（定时唤醒）：Host 级持久任务，7 种时间类型（`after/at/every/daily/weekly/cron/rrule`），投递目标 `session` / `new_once` / `new`；单任务最小投递间隔 **60 s**；复用 Session 的任务会占执行槽直到目标 Agent 空闲（期间时点合并）；Host 必须运行。**证据** `<install>/docs/subsystems/schedule.zh.md:80-84,127-131,156-270`；`inspect: Service.schedule`。
- 组合建议（推断）：无人值守长活 = schedule 定时唤起 + goal 跨轮推进 + jobs 承载长命令 + 飞书/日程回报。

---

## 6. 结论对比表

| 能力 | 能否 | 用的接口 | 关键限制 |
|---|---|---|---|
| spawn 本机进程 | **能** | `node:child_process.execFile`（宿主直跑，实测可行）；`ctx.subprocess.spawn(spec)`；`ctx.subprocess.spawnTerminal(spec)` | 走 subprocess 时 spec 全显式、无默认值、无超时（自备 `AbortSignal`+`graceMs`）；`argv` 不经 shell |
| 长时进程（几十分钟） | **能** | 自管 `ctx.subprocess` 句柄；或 `ctx.jobs.start()` 托管；模型侧 `run_in_background` | 进程随 Host 存活；owner 并发 **10**；输出环 256KB（结算 16KB）；**无崩溃恢复** |
| 读任意路径 | **能** | `node:fs`（无 DSH 沙箱）；`ctx.fs.readText/readBytes/listDir` | `fs-sandbox` 只围栏写，读仍按本地文件系统；实际只有 OS ACL 限制 |
| 写任意路径 | **能** | `node:fs`（宿主代码）；`ctx.fs.writeText/editText` | 经 `ctx.fs` 时按 sandbox 模式；本机部署默认 `workspace-write`，`read-only` 全拒；会话预设可 `danger-full-access` |
| 调 LLM | **能** | `ctx.llm.stream(GenerateOptions)` + `BlockAssembler`（`inject: ['llm']`） | 无 `complete()`；一次调用=一次尝试（自建重试）；`streamIdleTimeoutMs` 默认 5min；**工具循环自写** |
| 起子 agent | **能** | `ctx.subagents.startActivation(spec)`（provider `spawn`/`fork`）；`ctx.agents.create/resume` | 子会话独立上下文/工具；深度与并发受配置（本会话 depth 上限 1）；结果经 `SubagentResult` |
| 后台队列 | **能** | `ctx.jobs`（`JobRegistry`：start/list/get/read/readAt/kill/wait/remove/events/attachController） | 进程内、非持久执行；owner 并发 10；取消需生产方 `done` 落实；`wait` 只等不杀 |
| 进度推送 | **能（有条件）** | `JobHandle.updateProgress` + `ctx.jobController.list/follow`（`@Remote stream`）；工具 `presentCall/presentResult`；PTY `attach` | job 进度只进 jobs 面板；自建 `@Remote` 流需配 client half 才会渲染 |
| 错误上报 | **能** | 工具 throw → `isError`+`ToolErrorInfo{name,code}`；job `status:'failed'`+`detail`；`ctx.logger`；`agent/error` 事件 | 插件 `apply()` 抛错的 UI 表现**未验证**；未捕获异常只进日志 |
| 定时唤醒 | **能** | `ctx.schedule`（7 种时间类型，投递 session/new_once/new）；外部飞书 = `sessionController.resolveAgent` + `Agent.followup/steer` | Host 必须运行；schedule 单任务最小间隔 60s；飞书一个 App 对一个会话、需配对 |

---

## 7. 文档没写清 / 需要实测的点

1. **插件 `apply()` 抛错的宿主表现**：Cordis loader 记为加载失败后，是否在 UI 弹错、是否连带停掉同 profile 其他 entry —— 未验证。
2. **插件直调 `ctx.shell` 的实际沙箱模式**：文档只说“低层调用回落部署策略”，未实测插件无 agent 上下文时是否真拿到 `workspace-write`。
3. **`ctx.subprocess.spawn` 是否完全绕过沙箱**：文档逻辑如此（沙箱只在消费方包 argv），但无显式声明 —— 建议用受控插件在 read-only 下写文件实测。
4. **自建 job kind 在 Web UI 的表现**：`JobKindMap` 可扩展，但 `dsh-client-ui-jobs` 是否按 kind 过滤/是否渲染自定义 job 未知。
5. **job 崩溃恢复边界**：硬退后 `job/settled` 缺失、执行实体丢失；能否靠会话日志重建任务台账（只读）未验证。
6. **`tool-call-timeout-policy` 的“全局默认”**：该插件无 Config，超时完全取决于每个工具自己声明的 `timeoutMs`；哪些内置工具声明了、值多少需逐个查/实测。
7. **模型侧 `run_in_background` 之外的“单轮/单会话”硬上限**：文档检索不到 `maxTurns`/`maxSteps`，需实测长跑是否会被别处截断（如遥测/检查点）。
8. **飞书唤醒在“完全无人值守 + Web 页面关闭”**下的可靠性：`resolveAgent` 冷恢复路径依赖 Web Session controller（`schedule/resolve-agent` 有同类 waterfall 后备），实测覆盖度未知。
9. **审批与插件的关系**：插件发起的高危操作若想走 UI 审批，需自己调 `ctx.approval.request`；该路径在 `danger-full-access`（approval=never）下会恒 rejected —— 未实测。
10. **PTY/终端上限**：`spawnTerminal`/`terminals.spawn` 的并发数与 scrollback 上限未在文档给出数字。
11. **`ctx.llm.stream` 直调的 purpose 路由**：`GenerateOptions.purpose` 是 merge-extensible，pi-ai 是否对未知 purpose 映射失败未验证。

---

## 附：证据索引（便于复核）

- 进程：`<install>/docs/subsystems/subprocess.zh.md`（全文）；`shell.zh.md`；`terminal.zh.md`；`sandbox.zh.md`；`approval.zh.md`；`permission-presets.zh.md`。
- 模型：`<install>/docs/subsystems/llm-streaming.zh.md`；`inspect: Service.llm`；`...\dsh-llm-pi-ai\src\config.ts`；`...\@earendil-works\pi-ai\dist\providers\data\opencode-go.json`。
- 文件：`<install>/docs/subsystems/filesystem.zh.md`；`...\dsh-fs-sandbox\README.zh.md`；`...\@deepseek-ai\dsh-base\cordis.patch.yml:540-543`。
- jobs：`<install>/docs/subsystems/jobs.zh.md`；`inspect: Service.jobs` / `Service.jobController`；`tool-catalog.zh.md:2384-2426`。
- 限制：`...\dsh-pwsh-local\lib\index.js:102-146`；`...\dsh-tool-pwsh\lib\index.js:418-489`；`<install>/docs/config-catalog.zh.md:790-846`；`<install>\...\dsh-web-app\presets\cordis.patch.yml:68-110`。
- 续跑/唤醒：`<install>/docs/subsystems/schedule.zh.md`；`goal.zh.md`；`...\dsh-goal-round-driver\README.zh.md`；`E:\AII-DS-Plugin\DS-Feishu-Plugin\{README.md,index.js,lib\bridge.js,lib\feishu\long-connection.js,lib\storage.js}`。
