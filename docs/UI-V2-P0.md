# UI v2 · P0 调研结论：插件页 ↔ DSH 对话框

> 2026-12-09 · DS-Win-Pose-Video · 依据 `docs/UI-V2.md` §8（58705c3）、`packages/core/prompts/skills/`（b335e1c）、
> DSH 0.2.2-rc.5 的 Host Service 目录（`cordis_inspect`）与本仓库插件现状。

## 1. 三条能力，DSH 提供到什么程度

### ① 按阶段换系统提示 / 技能 —— 可做，走 Host `skills` + `systemPrompt`
DSH Host 有这些服务（都要在**插件 host 半**注册，进度条/画布在 client 半）：

- `skills`：分层 Skill 注册表。`registerProvider(create) => disposer`、`register(skill)`、
  `list()/snapshot()/get(name)`。→ 我们可以把 `packages/core/prompts/skills/topic|script|storyboard|preview|produce.md`
  注册成 5 个 skill，名字如 `vwb-topic`…；DSH 对话里按当前阶段**只暴露对应 skill**。
- `systemPrompt`：`section(section)`、`context(context)`、`variable(name, provider)`、
  `suppressRuntimeContext()`、`assemble()`。→ 用它注入「当前项目 / 当前阶段 / 关卡状态」的上下文段，
  以及阶段变量（`{{vwb.stage}}`）。
- `commands`：`register(definition)` + `execute(agent, line)` → 可注册 `/vwb-stage topic` 之类的阶段切换命令，
  保证**关卡切换是显式动作**（开哥点或命令），AI 回复里的「切阶段」一律不生效。
- `sessions` / `agents` / `agentLoop`：拿当前 Session 与 Agent 身份，用于把「这个会话=这一期项目的哪个阶段」绑起来。

**方案（推荐）**：插件 host 启动时注册 5 个 stage skill（内容就是 prompts/skills/*.md 原文，不重写）+ 1 个
`systemPrompt.context()`（把 `stage / project / refs 摘要 / 可用关卡动作` 注入系统提示）+ 1 个 `/vwb` 命令组。
界面切阶段 = 改项目状态 + 换当前 skill（下次对话前缀就给对应 skill 的「请加载」），不伪造系统提示。

### ② refs JSON 进上下文 —— 可做，两条路，建议「工具优先」
- **路 A（系统提示注入）**：`systemPrompt.context()` 的 provider 能做动态内容；把选中的 refs JSON
  （口播句/镜的当前候选 + 检查结果 + 关键帧路径）序列化注入系统提示。优点：AI 一定看得到；缺点：上下文膨胀、
  每轮都要刷新、refs 大时费 token。
- **路 B（工具优先，推荐）**：在 Host 用 `tools.register` 注册 2 个只读工具：
  - `vwb_refs(stage)` → 返回当前阶段 refs JSON（口播句列表/镜列表 + 每项 id、文本、检查结果、关键帧路径）；
  - `vwb_patch_apply(patch)` → 校验并应用 `{patches:[{id,before,after,why}]}`（服务端做 before 比对、
    只改 after、生成新版本）。
  界面把「选中的 refs 子集」写进项目状态（比如选中句 id 列表），AI 通过 `vwb_refs` 拉，或页面把 refs 作为
  对话附件/首条用户消息带进去。这套和 §8 的 ```vwb-patch 契约天然一致：AI 返回补丁，工具/页面解析应用。
- 关键点：**refs 的 id 一律用原 key**（S02 的 key、S03 的镜 id），界面显示的 L03/S07 只是展示——已写进 §8。
- 预览页给 AI 的数据（§8）：每镜检查结果 + 关键帧路径；缩略图有就给（media 路由），没有就只给结果。

### ③ 解析 AI 回复里的 ```vwb-patch —— 可做；优先「工具返回 + 页面兜底」
- AI 回 ```` ```vwb-patch {json} ````；两条解析：
  1. **工具路径（推荐）**：让 AI 用 `vwb_patch_apply` 工具应用补丁，服务端校验（id 存在、before 匹配、
     只改 after、key-stable/时间线不变）→ 返回补丁结果；页面只渲染「改前/改后 + 采用/不要/再改」。
  2. **页面兜底**：若 AI 只在文本里给代码块（没调工具），页面从对话消息文本里正则抽 ```vwb-patch，
     走同一个服务端校验接口（不信任客户端）。
- 同样方式处理 ```vwb-card（选题卡）：页面渲染卡片 + 「定题」按钮；按钮只调 `/approve` 类接口（人点）。
- **安全**：AI 回复里的关卡动作（通过/退回/切阶段/开渲）一律忽略——只认开哥在界面点的按钮/命令。

## 2. 客户端：画布在对话坞上方
DSH Client 有 `Slots` Inspect Provider（List live Slot/Factory tree），说明插件可以占 Slot 渲染。
UI v2 的「每阶段一页 = 画布 + 底部对话框」有两种落地：
- **A. 插件自己的页面**（现路径）：项目页里渲染画布，底部放「对话坞」；对话内容走插件自己的 host 路由
  调模型 + 解析补丁。优点：完全可控、能复用现有 ChatPage；缺点：不是 DSH 原生对话框（开哥可能更想用原生的）。
- **B. 占 DSH 的对话区 Slot**：把画布挂到对话上方 Slot，原生对话框不动；需要 P1 前确认 Slot 清单与
  props 契约（用 `cordis_inspect_query client Slots` 查 live tree，重启后已可用）。
**建议**：P1 先按 A 做（快、可控、复用已验证的 host/路由），同时把 B 作为「原生对话框接入」备选在 P1 期间
用轻量原型验证 Slot（`Slots` 查询已能列出当前 Slot 树）。

## 3. 已有 UI 代码可复用多少（暂停时未提交的 3 个文件）
- `pages/ChatPage.jsx`：对话流 + runModel + 采用并保存 + 让 AI 按意见改 → **可复用 ~70%**
  （换成 vwb-card/vwb-patch 渲染 + refs 选择上下文即可）。
- `components/ConfirmGates.jsx`：4 个确认点（选题/口播定稿/新素材样帧/成片）确认带 → **可复用 ~90%**。
- `components/RearProgress.jsx`：后段 8 步进度（只在失败露出问题）→ **可复用 ~90%**。
- 待新写：阶段条/StageLayout（画布+对话坞）、选中/多选/拖选模型、@ 标签、补丁对比采用、版本恢复、
  口播稿页/分镜页/分镜预览页/出片四子页（P1–P4）。
- 结论：**P1 不需要从零开始**，三个文件直接复用；缺的主要是「阶段化 + refs 选择 + 补丁应用」这条链。

## 4. 风险与需要在 P1 开头确认的三件事
1. `skills` / `systemPrompt` / `tools` 的**精确调用契约**（本轮只拿到目录签名，P1 用 `dsh-doc` skill 或
   DSH checkout 的 d.ts 核对；不猜）。
2. Slot 方案 B 的 Slot key 与 props（P1 用 client `Slots` 查询 live tree 确认）。
3. 补丁应用必须在**服务端**校验（before 匹配、key-stable、只改选中 id、上游影响范围），客户端不可信。

## 5. 建议的 P1 第一批（可当天交付）
1. host：注册 `vwb_refs` / `vwb_patch_apply` 两个工具 + `/vwb` 命令组（阶段切换、关卡通过只走人点）。
2. host：`skills.register` 5 个阶段技能（读 prompts/skills/*.md）+ `systemPrompt.context` 注入项目/阶段/refs 摘要。
3. client：项目页阶段条 + StageLayout（画布 + 对话坞）+ 选中/多选 → @ 标签 + 补丁对比采用（复用 ChatPage/
   ConfirmGates/RearProgress）。
4. 自测：mock 走「选题→口播稿」两阶段，AI 返回 vwb-card 与 vwb-patch，页面渲染并可「采用/不要/再改」。

## 6. 契约核对（P1 开始前，按 Hark 要求查 d.ts，不猜）

来源：DSH 0.2.2-rc.5 安装目录 `@deepseek-ai/dsh/node_modules/@deepseek-ai/{dsh-skill,dsh-system-prompt,dsh-tools}`。

- **skills**（`dsh-skill/lib/types/index.d.ts`）：`ctx.skills.register(skill: SkillRegistration): () => void`，
  `SkillRegistration = Omit<SkillDefinition,'invocation'|'provider'> & { invocation?: SkillInvocationPolicy; provider?: string }`，
  `SkillDefinition extends SkillSummary { content: string; metadata? }`，
  `SkillSummary = { name: kebab-case; description; whenToUse?; path?; invocation:{modelInvocable,userInvocable}; source; provider; resourceBase? }`。
  → 阶段技能按 `{name:'vwb-topic', description, content:<md 原文>, invocation:{modelInvocable:true,userInvocable:true}}` 注册即可；
  名字必须 kebab-case（`isSkillName` 校验）。
- **systemPrompt**（`dsh-system-prompt/lib/types/index.d.ts`）：`ctx.systemPrompt.context(ctx: PromptContext): () => void`；
  `PromptContext = { name(唯一，重复注册会 throw); order; text: string | ((assembly: AssembleContext) => string); interpolate?; required? }`。
  → 用 `context()`（不是 `section()`）注入「项目/阶段/关卡/选中 id」；`text` 用回调按 assembly 现算；
  回调拿不到项目参数，所以**项目/阶段/选中状态由插件自己的 state 提供**（界面打开项目时写），context 只读该 state。
- **tools**（`dsh-tools/lib/types/contracts.d.ts`）：`ctx.tools.register(definition: ToolDefinition, options?)`；
  `ToolDefinition extends ToolSchema { output: { schema, render(args,value): ContentBlock[] }; execute(args, exec): Promise<unknown> }`，
  `execute` 必须转发 `exec.signal`；`output.schema` 是 raw JSON Schema，`render` 把 canonical value 转成 ContentBlock。
  → `vwb_refs` / `vwb_patch_apply` 各写 `{name, description, parameters, output:{schema, render}, execute}`；
  **不在工具层提供「通过关卡」**（按要求）。
- **commands**（`dsh-commands` 包）：具体 handler 形状 P1 实现时再核（`dsh-commands/lib/types`），
  先只做 `/vwb` 的注册入口，handler 内部只做「读状态/切阶段/打开页面」，**不通过关卡**。

**结论**：P0 的三条方案与真实签名一致，无需改方案；P1 按上面形状实现，先 core 的 refs/patch 校验（纯 Node、可测），
再接 host 的 skills/context/tools，最后 client 画布与对话坞。
