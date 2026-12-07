# DSH Web UI 可扩展性调研（Breaking 科普短视频制作工作台）

- 调研对象：本机 DSH 0.2.2-rc.5，Web GUI `http://127.0.0.1:3080`
- 安装目录：`C:\Users\29485\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh`
- Profile：`web` → `C:\Users\29485\.dsh\profiles\web`（`DSH_PROFILE=web`、`DSH_HOME=C:\Users\29485\.dsh`，均为实测环境变量）
- 性质：**只读调研**。未安装/卸载插件、未改 profile、未改安装目录，只写了本报告文件。

## 标注约定

- **实测**：本次实际调用工具/读到安装目录源码或文档原文所得。
- **推断**：由实测事实外推、未直接验证。
- 文档行号均指「已安装版本自带」的 `dsh-doc` 技能文件，基目录
  `C:\Users\29485\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh\node_modules\@deepseek-ai\dsh-agent-preset\skills\dsh-doc`。

---

## 0. 本次实测边界（先说清楚哪些没测到）

| 探查 | 结果 |
|---|---|
| `cordis_inspect_list` | **实测**：共 10 个 Provider。host：`Service` / `Event` / `Config` / `Tool`；client：`Service` / `Event` / `Builtin` / `Slots` / `Theme`。client 侧声明了 `Slots.listSubTree`、`Theme.listTokens`、`Service.listService`、`Builtin.listBuiltins`、`Event.listEvents`。 |
| client `Slots.listSubTree`（拉实时 slot 树） | **实测失败**：连续 2 次 `timed out after 10000ms`（"Open or reconnect the Harness page, then retry"）。 |
| client `Theme.listTokens` | **实测失败**：超时（同因）。 |
| client `Service.listService` | **实测失败**：超时（同因）。 |
| host `Config.listConfigs` | **实测成功**：`total: 206`（一页 25 条，含 `plugin-manager`、`hmr`、`session`、`agent`、`jobs`、`settings` 等 Loader 条目）。 |
| host `Tool.listTools` | **实测成功**：返回本 agent 可调工具（`read/write/edit`、`pwsh`、`glob/grep`、`job_*`、`workflow`、`subagent*`、`present`、`schedule_*`、`skill`、`plugin_manager`、`team_task_*` 等）。 |
| 实时 slot 树 / 主题 token 的权威替代源 | **实测**：安装目录里的**客户端运行时静态目录**——`...\dsh-cordis-client-runner\src\client\slot-catalog.ts`（5870 行）与 `api-catalog.ts`。文件头自述为 "The compile-time contract of the shipped web bundle's slot surface, as `cordis_inspect what:"client"` serves it to the model"（slot-catalog.ts:1-14）。**结论：slot 清单来自安装版本源码，不是页面实时树；实时占用者（occupants）与本次页面状态可能有差异。** |

> 因此下文 ① 的 116 个 slot 是**实测（源码级）**；客户端"当前页面实际挂了哪些 occupant"未能实时确认，标注为推断。

---

## ① 实测到的 slot 清单

### 1.1 总览（实测）

`slot-catalog.ts` 中 `CLIENT_SLOT_API` 共 **116** 个 slot。分布（脚本解析统计，实测）：

| 维度 | 分布 |
|---|---|
| kind（基数） | `single` 45、`list` 44、`keyed` 20、`chain` 4、`hoc` 3 |
| scope（数据域） | `root` 57、`session` 54、`session-maybe` 5 |
| replaceRisk | `none` 60（纯增量）、`shadows-shipped-ui` 53（会顶掉原生 UI）、`wraps-owner-content` 3（包裹原生内容） |

注册选项的通用规律（实测，slot-catalog.ts 每条 + CLIENT_NOTES:72-79）：

| kind | 必填/可选注册选项 |
|---|---|
| `list` | `id`（必填）、`order`（可选，升序）、`label`（可选，`string \| () => string`，thunk 随语言刷新） |
| `keyed` | `key`（必填；占用已存在的 key = 替换该 occupant） |
| `single` | 无可选项（一个座位，注册即替换 `shadows-shipped-ui` 的原件） |
| `chain` | `select(owner) => unknown \| null`（纯路由选择器，第一个非 null 者胜出） |
| `hoc` | `id`（必填）+ `key`（可选，层键） |

三条硬规则（CLIENT_NOTES:72-79，实测原文要点）：
1. 必须 `inject: ['slots']`，否则座位不给你；
2. 注册必须包在 `ctx.slots.inject(key, () => ctx.slots.register(...))` 里——slot 只在声明它的条目挂载期间存在，向未声明的 slot 注册会抛错；`inject` 会在 owner 重挂时自动重装；
3. **不要传 `priority`**：浏览器侧 facade 自动分配一个**比所有出厂条目更低**的优先级，在 single/keyed 格里意味着"你渲染"（即你替换出厂件）。

### 1.2 工作台相关关键 slot 详表（实测自 slot-catalog.ts）

| slot 名 | kind/scope | 用途（原文摘要） | 注册选项 | 风险 | 能否塞自定义 UI |
|---|---|---|---|---|---|
| `sidebar.panellist` | list/root | 全局面板图标；**每个 list id 对应一个 main 面板**，侧栏负责按钮与语言化标签 | id/order/label + ownerProps `{size, active}` | none | **能（整页入口的正解）** |
| `sidebar.panellist.actions` | list/root | 面板列表 "More" 菜单行（列表非空时才显示 More） | id/order/label | none | 能 |
| `main` | keyed/root | **中央面板，由侧栏条目 id 选择**；保留 key `conversation` 承载会话，其他 key 不绑定 session | key | shadows-shipped-ui | **能（整页工作台的正解）** |
| `main.conversation` | single/session-maybe | 会话外壳（在 main 的 conversation 条目下） | — | shadows | 不建议动 |
| `sidebar` | single/root | 整个左栏；文档明说"注册到这里是整体替换导航列，且它声明的座位随它消失" | — | shadows | 不建议 |
| `sidebar.workspaces` | single/root | 工作区/会话浏览区（分组、搜索、行） | — | shadows | 分组**只能整体替换**，不建议 |
| `sidebar.session.row.leading` / `.trailing` / `.hover` | list/root | 单个会话行的前置/后置图标、悬停卡区段 | id/order/label | none | 能（行级装饰） |
| `sidebar.workspaces.session.row.action` | list/root | 会话行尾部悬停按钮 | id/order/label | none | 能 |
| `sidebar.footer.action` | list/root | 侧栏页脚、Settings 旁的动作（ownerProps `{wide}`） | id/order/label | none | 能 |
| `sidebar.settings` | single/root | 侧栏页脚设置座位 | — | shadows | 不建议 |
| `settings.section` | list/root | **一个 list 条目 = 一个设置页**（id/order/label，label 用于导航） | id/order/label + ownerProps `{close}` | none | **能（设置页正解）** |
| `settings.section.icon` | list/root | 按 settings.section id 寻址的导航图标 | id/order/label | none | 能 |
| `settings.general.item` | list/root | General 区里的单条偏好行 | id/order/label | none | 能（轻量设置行/表单行） |
| `conversation.view` | list/session | 会话目标视图，一次渲染一个（出厂：`chat`、`trajectory`、`stats`）；ownerProps 含 `openView(view, focus)` | id/order/label | none | **能（在会话区加"时间线/分镜"视图页签）** |
| `conversation.session.header.views.actions` | list/root | View 页签行 "More" 菜单 | id/order/label | none | 能 |
| `conversation.chat.node` | keyed/session | Chat 行渲染器，key 受 `ChatNodeKind` 固定表约束（user/assistant-step/tool-call/turn-tail/…） | key | shadows | 能但会替换该 kind 的原生行 |
| `conversation.chat.toolview` → 实际 key 为 `tool.call.toolview` | keyed/session | **按工具 wire name 派发的工具视图**（含自定义工具），ownerProps 给 `{callId, toolName, cwd, args, openFile, loadImage, phase}` | key | shadows | **能（重活工具的进度卡正解）** |
| `tool.call.images` | single/session | 工具调用产出的持久图片渲染 | — | shadows | 一般够用 |
| `conversation.chat.turnTail` | list/session | 一个已完成 Turn 动作行之前的 feature 区（出厂：deliverables/plan/schedule/action-cards） | id/order/label + ownerProps `{turn, seq, openFile}` | none | **能（"本阶段产物/质检报告"卡）** |
| `conversation.chat.assistant-actions` | list/session | 已定稿 assistant 消息的附加动作（ownerProps `{messageId}`） | id/order/label | none | 能（"下一步/重跑本步"） |
| `conversation.composer.dock` | list/session | composer 卡片**下方**的常驻行（出厂：activity/usage 统计胶囊） | id/order/label | none | 能（进度条/状态条）；**fixed 浮层必须 portal 到 document.body** |
| `conversation.composer.bar` | single/session-maybe | composer 主体（含无 session 的惰性态） | — | shadows | 不建议 |
| `conversation.input.right` | list/session | composer 工具行、提交按钮之前的紧凑控件；**实测 occupants 为空** | id/order/label | none | **能（主按钮位）** |
| `conversation.input.left` | list/session | composer 工具行左侧紧凑控件 | id/order/label | none | 能 |
| `conversation.input.dock` | list/session | composer 卡片上方的全宽行 | id/order/label | none | 能 |
| `conversation.input.overlay` | list/session | composer 卡片内的浮动层 | id/order/label | none | 能（建议 portal） |
| `conversation.header.leading` | single/root | 会话标题前的全局导航（无 session 也在） | — | none | 能 |
| `conversation.session.header.actions` | list/session | 标题旁会话动作，按 order 排 | id/order/label | none | 能 |
| `conversation.session.header.utilities` | list/session | 右对齐会话工具 | id/order/label | none | 能 |
| `shell.overlay` | list/root | **全框架浮层**，在所有列之上、滚动容器之外；默认 click-through，条目需自行开 pointer-events | id/order/label | none | **能（渲染进度 toast / 全局状态）** |
| `shell.bottom` | single/root | 三列之下的全宽底部内容 | — | shadows | 不建议 |
| `rightbar` / `rightbar.session` | single/root、single/session | 右列容器（自身被右地下室占用） | — | shadows | 不建议直接注册 |
| `sidebar.right.pane.tab` | keyed/session | **右栏一个页签的 body**，按"当前生效的 tab 类型 id"派发；跨所有 pane（停靠/浮动） | key = tab 类型 id；hookContext `TabHookContext`、slotInject `SidebarRightTabInjected` | none | **能（可停靠/可浮动/可拆分的工作台面板）** |
| `sidebar.right.pane.tab.title` | keyed/session | 页签标题（文件类型图标位） | key | none | 能 |
| `sidebar.right.tab.document` | keyed/session | 文档预览 body，按注册的实现 id 派发 | key | none | 能（自定义文件预览类型） |
| `sidebar.right.tab.document.actions` | list/session | 预览工具栏、reload 之后的动作 | id/order/label | none | 能 |
| `sidebar.right.tab.document.unpreviewable` | list/session | "无法预览"空态里的贡献项 | id/order/label | none | 能 |
| `sidebar.right.tab.files.actions` | list/session | Files 页 reload 控件之后的目录动作 | id/order/label | none | 能（文件树/目录动作扩展点） |
| `sidebar.right.tab.guide.entry` | keyed/session | 指南页里一个提供方的卡片 | key | none | 能 |
| `sidebar.right.tab.menu.item` | list/session | 单个页签动作菜单末尾的额外项 | id/order/label | none | 能 |
| `deliverables.file.actions` | list/session | 通过已授权 session 事件坐标打开一个文件（成片文件动作位） | id/order/label | none | 能 |
| `tool.view.cordis` | keyed/session | 动态包在 `cordis_run` 结果里的自有交互区；**只接受 key `"self"`**，运行时绑定到本包 | key（受限） | none | 仅动态包 |
| `contextMenu.content` / `contextMenu.icon` | keyed/root | 右键菜单行/图标（已占用 key：`session`、`tab`、`open-in-app.application`、`sidebar.close`） | key | shadows | 能 |
| `plugins.detail.section` / `plugins.detail.badge` / `plugins.detail.actions` / `plugins.tab` / `plugins.item` / `plugins.row.config` / `plugins.bundle.config` / `plugins.add.actions` / `plugins.bundle.activation` | list/keyed root | 插件管理页的详情区段、标签、动作、行配置、安装后引导 | id/order/label 或 key | 多为 none | 能（但只对插件页有意义） |
| `workspace.picker.directoryFlow` / `conversation.hero.*` / `settings.models.*` / `shell.quota-notice` / `workspace.toast` / `sidebar.brand.*` / `sidebar.toggle.badge` / `settings.trigger` / `settings.header` / `settings.close` / `settings.launcher*` / `settings.onboarding` / `settings.plugins.tab` / `shell.leading` / `root` | 各处 | 品牌位、工作区选择器、模型设置、配额提示、开关徽标等 | 见目录 | 多为 shadows | 与工作台无关，一般不用 |

### 1.3 全量 116 slot 紧凑清单（实测；`用途` 取自编译期 summary）

> `risk`：`S` = shadows-shipped-ui（注册会替换原生件）｜`-` = none（纯增量）｜`W` = wraps-owner-content。
> 版本：0.2.2-rc.5 快照。**这是抗升级 diff 的基线，建议连同本表一起归档。**

| slot | kind/scope | risk | 用途 |
|---|---|---|---|
| `contextMenu.content` | keyed/root | S | 特定扩展位的右键菜单 React 行 |
| `contextMenu.icon` | keyed/root | S | 按动作 icon key 选中的业务图标 |
| `conversation.approval.detail` | single/session | S | 审批请求关联工具调用的可选详情 |
| `conversation.chat.assistant-actions` | list/session | - | 一条定稿 assistant 消息的有序动作 |
| `conversation.chat.commandview` | keyed/session | S | 按命令名寻址的命令行渲染 |
| `conversation.chat.flow` | single/session | S | Chat 有序行与本地回声（含视口可见性钩子） |
| `conversation.chat.markdown.fence` | hoc/session | W | Markdown 围栏的语言分层包裹 |
| `conversation.chat.message.images` | single/session | S | 一组持久消息图片的渲染 |
| `conversation.chat.node` | keyed/session | S | Chat 节点最终渲染器（按 ChatNodeKind） |
| `conversation.chat.reasoning.body` | single/session | S | 展开的推理正文（raw + display text） |
| `conversation.chat.text-interaction` | keyed/session | S | 区域内文本手势与浮层 |
| `conversation.chat.turnTail` | list/session | - | 已完成 Turn 动作行之前的 feature 区 |
| `conversation.chat.user.before` | chain/session | - | 用户消息体之上的来源装饰（选择器路由） |
| `conversation.chat.user.images` | single/session | S | 用户消息图片（含 pending/本地回声） |
| `conversation.composer` | chain/session | - | 当前 session composer 的选择器式替换 |
| `conversation.composer.bar` | single/session-maybe | S | 常驻 composer 主体 |
| `conversation.composer.dock` | list/session | - | composer 卡片下方的常驻行 |
| `conversation.header` | single/session-maybe | S | 常驻导航容器（无 session 也在） |
| `conversation.header.leading` | single/root | - | 会话标题前的全局导航 |
| `conversation.hero.agentPreset` | single/session-maybe | S | 新会话的 agent 预设控件 |
| `conversation.hero.brand.mark` | single/root | - | 空会话标题前的品牌标 |
| `conversation.hero.frame` | hoc/root | W | 包裹会话滚动体的分层 |
| `conversation.hero.options` | list/session | - | 新会话行右对齐的紧凑选项 |
| `conversation.hero.workspace` | single/root | S | 空会话 Hero 的工作区选择器 |
| `conversation.hero.workspace.directoryFlow` | single/root | S | 空态选择器下的目录流洞位 |
| `conversation.input.activity` | single/session | S | 模型选择器之后的紧凑动作 |
| `conversation.input.attachments` | single/session-maybe | S | 草稿附件轨与拖放目标 |
| `conversation.input.dock` | list/session | - | composer 卡片上方的全宽行 |
| `conversation.input.left` | list/session | - | composer 工具行左侧紧凑控件 |
| `conversation.input.model` | single/session | S | composer 工具行的模型选择器 |
| `conversation.input.model.label` | single/session | - | 非交互的内联模型标签 |
| `conversation.input.model.options` | list/session | - | 根菜单里模型/推理之后的会话选项 |
| `conversation.input.overlay` | list/session | - | 常驻 composer 卡片内的浮动条目 |
| `conversation.input.permission` | single/session | S | 当前会话权限控件 |
| `conversation.input.plan` | single/session | S | plan 控件 |
| `conversation.input.right` | list/session | - | 提交按钮之前的紧凑控件（**当前空**） |
| `conversation.plan-review.actions` | list/session | - | 被审阅 plan 的动作 |
| `conversation.session` | single/session | S | 严格的按会话 Conversation body |
| `conversation.session.header` | single/session | S | 按会话的标题/动作/View 导航 |
| `conversation.session.header.actions` | list/session | - | 标题旁的会话动作 |
| `conversation.session.header.actions.subagent.footer` | list/session | - | 根会话 subagent 树下方内容 |
| `conversation.session.header.corner` | single/session | S | 头部最右角 |
| `conversation.session.header.lineage` | single/session | S | 替换单条 session 面包屑标题 |
| `conversation.session.header.utilities` | list/session | - | 右对齐会话工具 |
| `conversation.session.header.views.actions` | list/root | - | View 页签行 More 菜单 |
| `conversation.trajectory.images` | single/session | S | Trajectory 账本里的记录图片组 |
| `conversation.user.text.node` | keyed/session | S | 纯 JSON 文本节点的业务内联渲染 |
| `conversation.view` | list/session | - | 已注册的 Conversation 视图（一次一个） |
| `deliverables.file.actions` | list/session | - | 通过授权 session 坐标打开文件 |
| `deliverables.review.file.actions` | list/session | - | 变更审查页里的同类文件动作 |
| `main` | keyed/root | S | 中央面板（由侧栏条目 id 选择） |
| `main.conversation` | single/session-maybe | S | main 面板下的会话外壳 |
| `plugins.add.actions` | list/root | - | 安装后的额外菜单行 |
| `plugins.bundle.activation` | keyed/root | S | 启用某 bundle 后的引导（按 npm 包名） |
| `plugins.bundle.config` | keyed/root | S | 某 bundle 自身配置（按包名） |
| `plugins.detail.actions` | list/root | - | 详情页头部控件 |
| `plugins.detail.badge` | list/root | - | 详情页标题旁标签 |
| `plugins.detail.section` | list/root | - | 详情页内容之后的区段 |
| `plugins.item` | list/root | - | 官方插件行 |
| `plugins.row.config` | keyed/root | - | 某 bundle 行的配置（`<包名>#<行 id>`） |
| `plugins.tab` | list/root | - | Installed 之后的页签（如 Discover） |
| `rightbar` | single/root | S | 右列：中央为它让轨，或什么都没有 |
| `rightbar.session` | single/session | S | 右列按会话内容 |
| `root` | single/root | S | 内建渲染树根洞（shell 唯一挂载点） |
| `settings.action` | list/root | - | 设置内容列头部、Close 之前的动作 |
| `settings.close` | single/root | S | 关闭按钮的隐藏标签文本 |
| `settings.general.item` | list/root | - | General 区里的一条偏好行 |
| `settings.header` | single/root | S | 设置面板标题文本位 |
| `settings.launcher` | single/root | S | 侧栏账户启动器 |
| `settings.launcher.notifications` | single/root | S | 账户菜单处的通知位 |
| `settings.models.footer` | list/root | - | 提供商行/添加控件之后的扩展区 |
| `settings.models.provider-card` | keyed/root | - | 某提供商卡片的适配扩展区 |
| `settings.models.sign-in` | single/root | S | 凭据编辑器之前的登录选择 |
| `settings.onboarding` | list/root | - | root 级 onboarding 步骤 |
| `settings.plugins.tab` | list/root | - | Plugins 设置区里的一个页面 |
| `settings.section` | list/root | - | **一个条目 = 一个设置页** |
| `settings.section.icon` | list/root | - | 设置导航图标（按 section id） |
| `settings.trigger` | single/root | S | 侧栏页脚触发行内容 |
| `shell.bottom` | single/root | S | 三列之下的全宽底部 |
| `shell.leading` | single/root | S | 框架左上窗口 chrome 位 |
| `shell.overlay` | list/root | - | **全框架浮层**（badge/toast/状态胶囊） |
| `shell.quota-notice` | chain/root | - | 全框架配额提示链 |
| `sidebar` | single/root | S | 整个左列 |
| `sidebar.brand.mark` | single/root | S | 侧栏品牌标 |
| `sidebar.brand.name` | single/root | S | 侧栏品牌名 |
| `sidebar.chat.conversation` | single/session | S | 侧栏 chat 页签承载的会话 |
| `sidebar.footer.action` | list/root | - | Settings 旁的动作 |
| `sidebar.panellist` | list/root | - | **全局面板图标（每 id 对应一个 main 面板）** |
| `sidebar.panellist.actions` | list/root | - | 面板列表 More 菜单行 |
| `sidebar.right.pane.tab` | keyed/session | - | **右栏页签 body（按 tab 类型 id）** |
| `sidebar.right.pane.tab.title` | keyed/session | - | 页签标题 |
| `sidebar.right.tab.document` | keyed/session | - | 文档预览 body（按实现 id） |
| `sidebar.right.tab.document.action` | keyed/session | - | 渲染器专用控件（reload 之前） |
| `sidebar.right.tab.document.actions` | list/session | - | 预览工具栏动作（reload 之后） |
| `sidebar.right.tab.document.office.pdf` | keyed/session | - | Office 转换后字节的 PDF 呈现 |
| `sidebar.right.tab.document.unpreviewable` | list/session | - | 无法预览空态贡献项 |
| `sidebar.right.tab.files.actions` | list/session | - | Files 页 reload 之后的目录动作 |
| `sidebar.right.tab.guide` | chain/session | - | 指南页 body |
| `sidebar.right.tab.guide.actions` | list/root | - | 指南 More 菜单行 |
| `sidebar.right.tab.guide.entry` | keyed/session | - | 一个提供方的指南卡 |
| `sidebar.right.tab.menu.item` | list/session | - | 页签动作菜单末尾额外项 |
| `sidebar.session.action` | hoc/root | W | 新会话行内容的 HOC 层 |
| `sidebar.session.row.hover` | list/root | - | 会话行悬停卡区段 |
| `sidebar.session.row.leading` | list/root | - | 会话行前置 16px 单元 |
| `sidebar.session.row.trailing` | list/root | - | 会话行时间标签后的非交互图标 |
| `sidebar.settings` | single/root | S | 侧栏页脚设置座位 |
| `sidebar.toggle.badge` | single/root | S | 折叠态展开按钮上的通知 |
| `sidebar.workspaces` | single/root | S | 工作区/会话浏览区 |
| `sidebar.workspaces.directoryFlow` | single/root | S | 浏览区下的目录流洞位 |
| `sidebar.workspaces.session.menu.item` | list/root | - | 旧式外部会话菜单行 |
| `sidebar.workspaces.session.row.action` | list/root | - | 会话行尾部悬停按钮 |
| `tool.call.images` | single/session | S | 已结算图片类工具调用的图片 |
| `tool.call.toolview` | keyed/session | S | **按工具 wire name 派发的工具视图** |
| `tool.view.cordis` | keyed/session | - | 动态包在 cordis_run 结果里的自有交互区（key 只能 `self`） |
| `workspace.picker.directoryFlow` | single/root | S | workspace.picker 工厂下的目录流洞位 |
| `workspace.toast` | keyed/root | S | 工作区提示（按既有业务判别键） |

补充（实测）：catalog 之外还有若干 **Factory**（`ctx.slots.registerFactory`）作为声明者出现：`conversation.content`、`conversation.composer.bar`、`conversation.user.text`、`conversation.chat.user.content`、`sidebar.panel.icon`、`workspace.picker`、`conversation.approval.card`。左侧 `<pane>` 的 tab 正文即 `sidebar.right.pane.tab`（key = 生效类型 id）。

### 1.4 已占用 key 速查（实测自 keyDomain，防撞车）

- `main`：`conversation`（+ PluginManagerPage、Schedule TaskManagerPage 占用了其它 key，说明**非 conversation key 可自由新增面板**）。
- `sidebar.right.pane.tab`：**"none are taken yet"（文档原话：该 keyed 域当前无保留键）**，但 occupants 已列出 13 个已注册 tab 类型（deliverables/plan/schedule/browser/documentpreview/files/guide/terminal/subagent/forge×2/liveshare/session-inspector）——说明这些类型是**按各自 id 注册的类型**，你的新类型 id 只要唯一即可共存。
- `tool.call.toolview`：已占约 60 个工具名（`bash`/`read`/`write`/`edit`/`present`/`workflow`/`job_*`…）。用你自己的工具名注册即新增；复用已占 key 会替换原生行。
- `contextMenu.content`：`session`、`tab` 已占。
- `conversation.chat.node`：key 由 `ChatNodeKind` 固定表约束（user/tool-call/turn-tail/…），keyDomain 原文即"fixed by the owner's key table"。

---

## ② 逐项能力判定表

判定口径：**原生支持** = 有文档化 slot / 已接线 API；**受限** = 容器原生但控件要自写，或只有间接扩展点；**不支持** = 无此能力，只能整体替换（不推荐）。

| # | 能力 | 判定 | 依据（slot / API） | 说明 |
|---|---|---|---|---|
| 1a | 侧栏**新增入口** | **原生支持** | `sidebar.panellist`（list/root，id+order+label+图标）+ `main` key 同名 | 出厂先例：Plugins 页与定时任务页就是这么做的（client-ui-plugin-manager README:137「registers the `plugins` sidebar entry and its `main` panel through `ctx.slots.inject()`」；`main` 文档：「由侧栏条目 id 选择的中央面板，保留 key `conversation`，其他 key 不获得 Session 绑定」）。实测 |
| 1b | 侧栏**页脚按钮** | **原生支持** | `sidebar.footer.action`（list/root，ownerProps `{wide}`） | 实测；`sidebar.toggle.badge` 可放折叠态徽标（shadows，不建议） |
| 1c | 侧栏**新增分组**（在会话/工作区列表里切段） | **不支持（仅整体替换）** | 唯一容器 `sidebar.workspaces` 是 `single` 且 `shadows-shipped-ui`；行级只有 `sidebar.session.row.*`、`sidebar.workspaces.session.row.action` | 想要"分组"只能自写整个浏览区并顶掉原生（丢搜索/分组/pin）。**建议放弃分组，改用 panellist 里一个独立入口。** 实测 |
| 2a | 自定义面板（**整页/工作台**） | **原生支持** | `main`（keyed/root）+ `sidebar.panellist`；`ctx.layout.selectPanel(panelId)` 可编程切换（client api-catalog `layout` 服务：`selectPanel(panelId: MainPanelId \| null)`） | 非 conversation key 不绑定 session，适合全局工作台。实测 |
| 2b | 自定义面板（**右栏多栏/可停靠/可浮动页签**） | **原生支持** | `sidebar.right.pane.tab`（keyed/session）+ tab 类型注册 `ctx.sidebarRightTabs.register({id, kind, patterns?, priority?, canOpen?, title, guide?, keepMounted?, multiple?})`，导航 `ctx.sidebarRight.openTab / openResource` | 右栏本身由 dockkit 提供：支持拆分（20%–80% 两栏）、浮动面板、页签拖动；`multiple: true` 支持独立实例。**文档明说第三方走公开注册路径**（ui-sidebar-right README:83-88「the shipped guide type goes through exactly the same public path a type from another package does (ui-sidebar-documentpreview is the live proof)」）；服务由该包 `ctx.reflect.provide`（src/client/index.ts:182-183）。实测 |
| 2c | 自定义面板（**会话主区视图页签**） | **原生支持** | `conversation.view`（list/session，id+order+label） | 出厂 chat/trajectory/stats 同款；适合把"时间线/分镜"作为会话区的另一种视图。实测 |
| 2d | 面板**内部**多栏布局 | **受限（自写）** | 无布局组件可用；`practices.md:35` 禁止 require Harness client 包（含 primitives） | 自己写 CSS Grid/Flex + `--dsw-alias-*` token。实测 |
| 3 | 表单（输入控件：文本框/下拉/滑杆/校验） | **受限（自写）** | 无通用表单 slot；最接近的是 `settings.general.item`（General 区一条偏好行）与 `settings.section`（整页） | 输入要自己实现 React 受控组件 + `role`/`aria`；样式取 token。`practices.md:35` 要求自行复制原语的交互语义（Modal 焦点/Escape、`role="switch"`+`aria-checked`、Tooltip 定位）。实测 |
| 4a | **图片**预览 | **原生支持** | 出厂 `sidebar.right.tab.document` 文本预览含 PNG/JPEG/GIF/WebP/BMP/ICO/SVG（Blob URL + 缩放/拖拽）；消息图片 `conversation.chat.message.images`、`tool.call.images` | 字节经 host：`remote.workspaceFiles.readBytes(...)`。实测文档 |
| 4b | **视频**预览 | **受限（需自写渲染器）** | 出厂预览渲染器覆盖 Markdown/代码/PDF/HTML/图片/Office/表格，**不含视频**；无视频 slot | 两条自写路径：① 自写 `<video>`（src 用已认证 `/api/file` 路由或 readBytes→Blob URL）；② 用 `ctx.sidebarRightTabs.register({ patterns: ['*.mp4','*.mov'] })` 注册**优先级为 `extension`（最高）** 的预览类型，并在 `sidebar.right.pane.tab` 以该 id 提供 body。实测（documentpreview README:2,33,46,59） |
| 5 | 时间线（多轨/刻度/波形） | **不支持原生（容器原生，控件自写）** | 116 个 slot 中无任何时间线/波形类座位 | 只能在你自己的面板/右栏 tab 里写（或打包第三方库，见 ③）。**这不是 slot 的锅：任何第三方时间线库都得自己引。** 实测（清单穷举） |
| 6 | 文件树（目录浏览） | **原生支持（用出厂 Files）**，**定制受限** | 出厂右栏 `files` 页签：`remote.workspaceFiles.list(sessionId, 绝对路径)` 逐层列目录、根为会话 `cwd`、支持隐藏项与搜索（`remote.workspaceFiles.search`）；第三方扩展点仅 `sidebar.right.tab.files.actions`（reload 之后的目录动作） | 不能往树里插自定义节点/列；自建树 = 自写 + 走同一 `workspaceFiles` 远端命名空间。实测（sidebar-files README:44,59,80） |

**结论一句话**：**"位置"几乎全给（整页 + 右栏多页签/浮动 + 会话视图 + composer 按钮 + 设置页 + 全局浮层），"控件"基本自写（表单、时间线、视频、波形），"文件/进程"必须走 Host。**

---

## ③ 技术方式

### 3.1 Client 插件是怎么被加载的（实测）

1. **包声明**（`package.json`，模板 `templates/decoration/package.json:13-20`）：

```json
"exports": { ".": "./index.js", "./client": "./client.js", "./locale/*.json": "./locale/*.json" },
"dsh": {
  "bundle": { "patch": "./cordis.patch.yml" },
  "client": { "platform": "web", "immediately": true, "inject": ["@deepseek-ai/dsh-client-ui-conversation"] }
}
```

   `DshClientManifest` 精确字段（实测 `dsh-package-manifest/src/types.ts:87-100`）：
   - `platform: string` — Web 消费者认 `web`；
   - `inject?: string[]` — "Informational package-name dependencies, **not** Cordis service injection"（只影响加载顺序，**不是** module import）；
   - `immediately?: boolean` — 引导第一阶段的注册屏障，缺省随共享应用 batch；
   - `external?: string[]` — 超出内建基线的**精确模块请求**（含 `<pkg>/client` 子路径）；缺省只有基线。

2. **Host 侧装配与投递**（`dsh-client-modules/README.md`）：Host 扫描已启用 Loader 条目 → 组合 boot graph → 通过 `/plugins` 提供**已构建**的 bundle（combo 批 + 单资源 chunk，带 `?rev=`）。实测 README:34,43,59。
   > README:59 原文：「The host serves built client bundles, so `pnpm run build` must have produced each `lib/client.js` before launch」→ **DSH 不会替第三方包编译 client 端**，你必须交付构建产物。

3. **浏览器侧模块加载器**（模板 `templates/decoration/client.js:1-22`）：

```js
window.__ModuleLoader__.load({
  id: '@local/my-decoration',
  factory(require) {
    const React = require('react');
    return { inject: ['slots'], apply(ctx) { /* ctx.slots.inject(...) */ } };
  },
});
```

   机制（README:43,77）：执行 bundle **只注册工厂**；模块体副作用（含 CSS 注入）都在 factory 闭包里，首次物化才跑；`factory(require)` → exports 记忆化；`require.async('./client.<name>.js')` 支持分包（`import()` 被 tsdown 编译成分包），但**分包必须自包含**（entry/chunk 之间不能同步 require）。

4. **是否需要打包器**：需要。**必须**产出 lazy-CJS factory 形态的 `client.js`。DSH 自身用 tsdown 的 `clientBundle(...)` 预设；第三方用 rollup/esbuild/tsdown 均可，只要最终文件长成上面那段（`window.__ModuleLoader__.load`）。**没有 vite 依赖，也不是"随便一个 ESM 文件"**。开发期热替换需要 `pnpm run dev:web` 起的 watcher（HMR README:32），第三方包通常"重装/重启后再刷新页面"更稳（推断）。

5. **注册 UI**（`references/ui-plugin.md:11`、`practices.md:36`）：

```js
ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register(
  { name: 'conversation.composer.dock', id: 'my-entry', order: 100, label: 'My entry' },
  Component,
));
```

   规则：必须 `inject: ['slots']`；注册放进 `ctx.slots.inject(ownerKey, …)`（owner 重挂自动重装）；清理用 `ctx.effect`/`ctx.on`；**不要替换 app root、不要往 `document.body` 追加、不要读别的插件的 DOM**（ui-plugin.md:13）。

### 3.2 Host ↔ Client 通信（实测）

**结论：有，且是类型化的 Remote（RPC）+ 流；但"命名空间集合在构建期固定"，第三方不能新开顶层命名空间。**

- 机制（`dsh-api-remotes/README.md`）：Client 侧是 BFF——`ctx.remote`（`TypertClientRemote` + `$stream` + `$host`）通过 `ctx.remote.$mount()` 挂载生成好的 `/remote` 贡献；Gateway 负责端点、载体、取消、重连（README:14,32）。
- **可用命名空间（本装配实测列举，README:32）**：Office 转换、**Commands**、Agent Teams、凭据、settings、Goal、Schedule、动态 Cordis、文件与 Session 引用、只读 Host 插件清单、插件安装注册表、消息反馈、权限预设、Session Controller、subagent、web provider 列表、Workspace Controller；另有文件树用的 `workspaceFiles`（`remote.workspaceFiles.list/readBytes/search`，files/documentpreview README 实测）。
- **硬限制**（README:77-79）：「The capability set is fixed by explicit build-time value imports; the Client does not discover the Host's active Services or Remote definitions at runtime. Additional capabilities require an explicit `/remote` value import and mount in this assembly.」→ **第三方插件无法往 shipped 装配里加新命名空间。**
- **所以"UI 触发 Host 自定义操作"的正解**（`references/user-actions.md:7-9` 原文）：
  1) 操作只实现一次，作为 **Host service 方法**；
  2) UI 经**已存在的 Client 可调用入口**调用——文档点名「such as a session command that `ctx.remote.commands.execute()` runs」；
  3) 同一方法再暴露成 **agent tool**，参数与语义一致。
- Host 侧注册命令：`ctx.commands.register({ name, description, input?, handler })`（`dsh-commands/README.md:32-35`）；执行产生 durable 的 `command/run` / `command/done` 事件（README:91）。Client 侧派发路径实测提到 `command.execute` RPC（`dsh-client-ui-commands/README.md:82`）。
- **流式/长任务**：`ctx.remote.$stream({...})`（`RemoteStream`，AsyncIterable + AbortSignal + 重连，api-catalog.ts:859-874）；Host 侧长任务用 jobs（`ctx.jobs.kill`、roster stream 实测于 ui-jobs README:38），agent 侧工具为 `job_list/job_output/job_kill`、`workflow`、`subagent*`（实测 Tool.listTools）。
- **能不能让 client 触发 host 长任务**：能——但走"命令/远端方法 → Host 起 job → client 订阅进度"的模式；**不能**让浏览器直接跑 Node 任务。

### 3.3 能力上限：React / 第三方库 / 沙箱 / 文件

| 问题 | 结论 | 依据 |
|---|---|---|
| 能用 React 吗 | **能，而且是首选**。React 来自浏览器模块表，`require('react')` 即可，不要重复安装/CDN/UMD | ui-plugin.md:9；模板 client.js:4 实测 |
| 能引第三方 npm 包（播放器/波形/时间线库）吗 | **能，但必须打进你自己的 client bundle**（或把精确模块请求写进 `dsh.client.external`，且该请求必须由某个动态包行或静态表键提供）。出厂先例：Excel 预览把 FortuneSheet + ExcelJS + SheetJS + PapaParse 打进分包（documentpreview README:89）。**不能**上 CDN / `<script>` 外链 / 在页面里另起一套应用 | 实测：client-modules README:55（frozen `PLATFORM_MODULES` + external 语义）、ui-plugin.md:9、practices.md:33-35；documentpreview README:89 |
| 能用 Harness 的 UI 组件库吗（primitives） | **禁止**。`practices.md:35`：「Do not `require('@deepseek-ai/dsh-client-ui-primitives')` or load any other Harness Client package as a module」，且抛异常会让整个 slot 条目白屏（console: `slot entry crashed in '<slot>'`） | 实测原文 |
| 沙箱/权限限制 | 分两层：**bundle 插件**拿到真实 client ctx（可 inject 各包 provide 的服务），限制是**纪律性**的（不碰 registry、不碰别人 DOM、不改 root）；**动态 cordis 包**（`cordis_define`）另有一层 facade 白名单——只有 `effect/on/once/provide` + timer 动词 + 已声明服务，且服务目录只列 8 个（layout/locale/sessions/slots/theme/timer/uiWorkspace/workspaces）。guard 文件自述「This is API discipline, **not a security boundary**: a dynamic package's code is as trusted as the host process that accepted its definition」 | 实测：`dsh-cordis-client-runner/src/client/guard.ts:12-13,22-25,194-239`；`api-catalog.ts:84,118,180,236,261,296,333,397` |
| 能直接读本机文件吗 | **不能。浏览器没有 FS，必须经 Host**：① `ctx.remote.workspaceFiles.readBytes(sessionId, path, {}, signal)` 取字节（受 Host `maxFileBytes` 上限），② 已认证的 `/api/file` 路由给 `<img>/<video>` 直接当 src，③ `remote.workspaceFiles.list` 列目录 | 实测：documentpreview README:46,59；sidebar-files README:59 |
| 样式怎么改 | **走 token，不写裸色**：`--dsw-alias-*`（实测约 130 个 alias 名，light 在 `design-platform.css:177-307`，dark 从 `:329` 起一一对应；`--dsw-alias-bg-base/-bg-layer-1/-label-primary/-border-l2/-brand-primary/-state-success-primary` 等，`requiresLightAndDark: true`）。想新增自己的 token 用 `ctx.theme.overrideTokens('任意字符串', { '--dsw-alias-x': { light, dark } })`，**source 会被强制改成你的包 id**（防冒名/防逐出）。裸色只允许在 artwork/icon 里 | 实测：client-ui-theme `src/client/index.ts:154-166`、`styles/design-platform.css`；`guard.ts:154-184`；practices.md:34 |

---

## ④ 升级风险与抗覆盖建议

### 4.1 会被升级动到 / 不会被动到的位置（实测 + 文档）

| 位置 | 升级时 | 说明 |
|---|---|---|
| `%APPDATA%\npm\node_modules\@deepseek-ai\dsh\**`（安装目录，含全部出厂 client 包、`docs/upgrade-guide`） | **整体替换** | 所以**绝不能**把插件写进安装目录，否则升级即被覆盖 |
| `C:\Users\29485\.dsh\`（`DSH_HOME`：会话、存储、profiles） | **用户数据，保留** | 实测目录存在；profile 是独立目录 |
| `~/.dsh/profiles/web/package.json` | **保留** | 实测内容：`dsh.profile.bundles = [dsh-base, dsh-web-app, @local/dsh-feishu, @local/zz-hello-test]`；`dependencies` 里两个 `link:E:\...` 本地目录依赖 → **本次工作台应同样以 link/bundle 方式装在这里** |
| `~/.dsh/profiles/web/cordis.patch.yml` | **保留（文档明确）** | `practices.md:22`：「用户的 patch 层在升级中保留」；实测该文件含主题/模型/llm-pi-ai 等覆盖 |
| `~/.dsh/profiles/web/node_modules`（第三方 bundle 实体） | **保留** | 实测目录存在（2 项）；升级 DSH 不动它 |
| 页面已加载的客户端模块 | **不自动换** | 实测 client-modules README:51：每个 graph 带 `release`（版本 + 源码 commit），页面**只应用它 boot 的那个 release 的 graph**；Host 换了 release 时页面什么都不应用，只发 `releaseChange`，**只有刷新页面才能加载新版本**。→ **升级后必须刷新页面** |

### 4.2 真正的风险点（按严重度）

1. **slot 契约会变**（最高危）。slot key、kind、注册选项、ownerProps 都是"shipped web bundle 的编译期契约"。实测有先例：升级指引 `v0.2.1-rc.4/reasoning-body-props` 明确改了 `conversation.chat.reasoning.body` 的 props（新增 `rawText`、`text` 语义改变），要求扩展方重建。本机共 16 个版本目录的升级指引可查（`docs/upgrade-guide/README.md`）。
2. **release 边界**：跨 release 不热更，必须刷新；HMR 只在小版本内做代码替换，且**替换后插件内 React state 全丢**（HMR README:48,116），失败**不回滚**（:74,117）。
3. **构建产物陈旧**：HMR 只重建它 watch 的包；第三方包若只改源码不重建 `client.js`，页面永远是旧代码（client-modules README:43 + HMR README:62——按 entry 工件的 mtime/ctime/size 判版本，**不看内容哈希**）。→ 只要 mtime/size 没变的"同尺寸改写"可能被判为未变（README:85 提到用 status-change time 区分，但仍是启发式）。
4. **profile 里的 `link:` 依赖**：实测你的 `zz-hello-test` 就是 `link:E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\plugins\zz-hello-test`。**目录被移动/删除/改包名 → 该插件静默失效**（npm link 语义，推断）。
5. **包名/声明冲突**：两个已启用 Loader 源解析到同一个包名会被拒绝（client-modules README:81）。
6. **engines 声明不强制**：`dsh-package-manifest/README.md:96` 明说「Current installers and loaders do not enforce `dsh.manifestVersion` or `engines.dsh`」；但 `plugin_manager` 工具描述说"未满足 DSH 版本要求（engines.dsh，否则 DSH peer 依赖）会阻止安装与激活"。**两者不一致；本次只读无法实测装机报错**，建议按"声明了更安全、但不要指望它拦住坏版本"理解（推断）。

### 4.3 抗升级实践建议（给实施阶段）

1. **装成 profile 里的 bundle**（`plugin_manager` `install_bundle`，本地目录），**绝不**写进 DSH 安装目录。安装后行为"跨重启存活"（plugin-development.md:3）。
2. **只依赖文档化面**：`ctx.slots` / `ctx.theme` / `ctx.locale` / `ctx.layout` / `ctx.sessions` / `ctx.workspaces` / `ctx.remote` / `ctx.sidebarRight(Tabs)` / `ctx.commands`(Host) / `ctx.jobs`。不 require 任何 `@deepseek-ai/dsh-client-*`，不读别人 DOM，不用 primitives。
3. **样式全 token 化**：只用 `--dsw-alias-*`；自定义 token 走 `ctx.theme.overrideTokens` 并同时给 light/dark。token 改名只会掉外观，不会崩（practices.md:34）。
4. **注册方式抗重挂**：一律 `ctx.slots.inject(ownerKey, () => ctx.slots.register(...))`；所有资源用 `ctx.effect`/`ctx.on` 返回清理。
5. **防白屏**：每个 slot 组件包一层 ErrorBoundary + 兜底 UI。一个组件抛错会让**整个 slot 条目**白屏（practices.md:35）。
6. **参数外置**：所有可调项进插件 `Config`（`cordis.patch.yml`），代码不写死；patch 层升级保留（practices.md:22）。
7. **声明兼容**：`engines.dsh`（+ `dsh.bundle.platforms: ["win32"]` 之类）写清，别指望强制，但能挡住明显不兼容的安装（文档冲突见 4.2-6）。
8. **建立升级冒烟清单**：每次 DSH 升级 → ① 刷新页面；② 复核本报告 1.3 表（116 个 key 是否变、`conversation.chat.reasoning.body` 这类 props 是否变）；③ 冒烟 6 个接触点（侧栏入口、工作台页、右栏预览 tab、工具卡片、composer 按钮、设置页）；④ 看 Plugins 页的页面级同步错误。**把 1.3 表当快照 diff 是成本最低的预警。**
9. **开发迭代**：改源码 → 重建 `client.js` → 重装 bundle → **刷新页面**。不要依赖 `pnpm run dev:web`（那是 DSH 源码 checkout 的开发链，第三方包不在其 watch 列表里，推断）。
10. **把重活放 Host**：UI 越薄，升级越不容易坏。渲染/合成/质检这些逻辑放 Host service + agent tool，UI 只做参数与进度（见 ⑤）。

---

## ⑤ 本次「Breaking 科普短视频制作工作台」的结构建议

链路：选题→文案→分镜素材表→3D 动作素材→配音→时间线→逐帧渲染→混音→成片质检。

### 5.1 落位方案（基于实测 slot）

```
                        ┌──────────────────────────────────────────────┐
  sidebar.panellist ──▶ │ main key = 'pose-video'  ← 整页工作台（自写）  │
  (一个图标 + label)     │  左：九阶段导航   中：当前阶段表单/编辑区      │
                        │  右：预览（video/waveform）+ 产物清单          │
                        └──────────────────────────────────────────────┘
  contextMenu / row.*     会话内：composer.input.right「▶ 开始/继续」
                          composer.dock：当前阶段进度条
                          tool.call.toolview：每个重活工具一张进度卡
                          chat.turnTail：本阶段产物卡（成片/质检报告）
                          chat.assistant-actions：「下一步 / 重跑本步」
  sidebarRightTabs ──────▶ 右栏可停靠/可浮动的「预览」页签（视频/音频/波形）
  settings.section ──────▶ 设置页：TTS 音色、分辨率、模型、ffmpeg 路径
  shell.overlay ─────────▶ 渲染进度 toast / 全局状态胶囊
```

| 区域 | 用哪个 slot | 判定 | 备注 |
|---|---|---|---|
| 工作台整页 | `main`（key `pose-video`）+ `sidebar.panellist`（id `pose-video`, order ≈ 50, label「出片工作台」） | 原生，**必用** | 出厂先例：Plugins / 定时任务页。`ctx.layout.selectPanel('pose-video')` 可编程跳转 |
| 页内三段布局 | 自写 React + CSS Grid + token | 自写 | 无布局组件可用 |
| 九阶段导航 | 自写（左侧 rail） | 自写 | 可复用 `conversation.session.header.views.actions` 只用于会话区，不适配 |
| 阶段表单（文案/分镜表/参数） | 自写受控组件 | 自写 | 或用 `settings.general.item` 只承载"全局偏好"类小项 |
| 分镜/时间线轨道 | 自写（或打包第三方 timeline 库） | **自写** | 116 slot 里没有时间线；这是本项目最大的 UI 工作量 |
| 视频预览 | 自写 `<video>`；**同时**注册右栏预览类型（`ctx.sidebarRightTabs.register({id:'@local/.../pose-preview', kind:'pose-preview', patterns:['*.mp4','*.mov'], priority:'extension', title})` + `sidebar.right.pane.tab` key=同 id） | 受限→推荐双路 | patterns 命中后，用户在文件/会话里点 `.mp4` 也进你的播放器（extension band 最高优先，documentpreview README:88） |
| 音频/波形预览 | 同上（`patterns:['*.wav','*.mp3']`，wavesurfer 之类打进 bundle） | 受限 | 波形 = 自写 + 第三方库 |
| 产物/成片文件列表 | 优先复用出厂 Files 页签（kind `files`）+ `sidebar.right.tab.files.actions` 加动作 | 原生 | 自建成片清单可放工作台右侧栏 |
| 成片交付 | `deliverables.file.actions`（文件动作）+ `present` 工具 | 原生 | `present` 已在 slot 占用表里 |
| 渲染进度（会话内） | `tool.call.toolview`，key 用你自己的工具名（如 `pose_render`、`pose_tts`、`pose_mix`、`pose_qc`） | 原生 | 天然按工具名派发；进度条/日志折叠/取消按钮都在卡片内自写 |
| 每阶段结果卡 | `conversation.chat.turnTail`（id `pose-video.tail`） | 原生 | 出厂 deliverables/plan 同款 |
| 快捷主按钮 | `conversation.input.right`（**实测该 list 当前为空**）、`conversation.input.left` | 原生 | fixed 浮层必须 portal 到 body |
| 全局进度/通知 | `shell.overlay`（list/root） | 原生 | 默认 click-through，条目自己开 pointer-events |
| 配置页 | `settings.section`（id `pose-video`）+ `settings.section.icon` | 原生 | 比自建更"像 DSH" |
| 文件树 | **用出厂 Files 页签，不自建** | 原生 | 自建要自己调 `remote.workspaceFiles.list` 递归，收益低 |

### 5.2 哪些**必须靠 agent tool / Host**，而不是 UI

浏览器侧没有 FS、没有进程、没有 CPU/GPU，所以：

| 环节 | 归属 | 理由 |
|---|---|---|
| 选题、文案、分镜表生成 | **Agent tool（LLM）** | 需要模型；UI 只给参数与编辑 |
| 3D 动作素材生成 | **Host 长任务（job/workflow）** | 重计算；UI 订阅进度 |
| TTS 配音、逐帧渲染、混音、成片质检 | **Host 长任务** | ffmpeg/GPU/文件写入；UI 只发起+看进度+看结果 |
| 读写工程文件（`project.json`、分镜表、素材） | **Host**（`fs`/`workspaceFiles` 只读给浏览器） | 浏览器不能写盘 |
| 模型/密钥、路径等配置 | **Host Config**（`cordis.patch.yml`） | patch 层升级保留 |
| 纯 UI 交互（切阶段、展开、播放、拖动时间线） | **Client** | 不需要 tool（user-actions.md:3「Pure view interactions … do not need tools」） |

### 5.3 推荐的"一条逻辑两处调用"骨架（这是本次调研最重要的落地模式）

1. **Host 插件**：一个 `PoseWorkbenchService`，方法如 `create(project)`, `advance(stage)`, `rerun(stage)`, `status()`, `cancel()`；内部起 jobs。
2. **Host 命令**：`ctx.commands.register({ name: 'pose', description: '…', handler })`（或按阶段注册多个），handler 调同一个 service 方法。
3. **Client**：工作台按钮 → `ctx.remote.commands.execute({...})` → 拿回结果/失败并展示；进度用 `ctx.remote.$stream`（或 jobs roster + `ctx.jobs`）。
4. **Agent tool**：同样的参数与语义，调同一个 service 方法，把结果作为 tool result 返回。
5. **`wire.view`**：会话派生数据别在客户端 fold 事件，Host 投影里声明 `wire.view`，算好再送到 Client（practices.md:38）。

### 5.4 分阶段落地（建议顺序，风险从低到高）

- **P0（1 天级）**：`sidebar.panellist` + `main` 整页，只读展示九阶段与产物（数据先用假/静态）；验证整页与侧栏入口在明暗主题下的观感。
- **P1**：Host 命令桥 + `conversation.input.right` 主按钮 + `conversation.composer.dock` 进度条。
- **P2**：`tool.call.toolview` 进度卡（每个重活工具一张）+ `chat.turnTail` 产物卡。
- **P3**：`ctx.sidebarRightTabs` 视频/音频预览 tab（extension band + patterns）+ 时间线自写。
- **P4**：`settings.section` 配置页、`shell.overlay` 全局 toast、`deliverables.file.actions` 成片动作。

### 5.5 明确**不要做**（会踩坑或白做）

- ❌ 注册 `root` / `sidebar` / `rightbar` / `conversation.session` / `conversation.composer.bar` 等 `shadows-shipped-ui` 的单座——会整块顶掉原生 UI（含它声明的座位）。
- ❌ 用 iframe 从 Host 提供自己的 HTML 页面——拿不到主题 token / 明暗切换 / `ctx.locale`（practices.md:33）。
- ❌ require `@deepseek-ai/dsh-client-ui-primitives` 或任何 Harness client 包（practices.md:35）。
- ❌ 往 `document.body` 追加节点、替换 app root、读别的插件 DOM（ui-plugin.md:13）。
- ❌ 用 `cordis_define` 动态包来做这个工作台：它是进程内、重启即失（且动态 client 半只有 8 个服务）；**要做成 bundle 装进 profile**。
- ❌ 把插件写进 DSH 安装目录（升级即覆盖）。
- ❌ 指望"侧栏会话列表里加分组"——没有这个扩展点，只有整块替换。

---

## 附录 A：证据索引

**本次实测的 inspect 返回**
- `cordis_inspect_list`：10 provider（host: Service/Event/Config/Tool；client: Service/Event/Builtin/Slots/Theme）。
- `Config.listConfigs`：`total: 206`（首页含 `plugin-manager`、`hmr`、`session-log-deepseek`、`agent-default-model`、`jobs` 等，多为 `schema`/`absent` 状态）。
- `Tool.listTools`：`read/write/edit`、`pwsh`、`glob/grep`、`job_list/job_output/job_kill`、`workflow`、`subagent/subagent_fork`、`present`、`schedule_*`、`skill`、`plugin_manager`、`team_task_*`、`ask_user_question`、`todo_write`、`create_goal/update_goal` 等。
- client `Slots.listSubTree` ×2、`Theme.listTokens`、`Service.listService`：全部 `timed out after 10000ms` → 实时树未确认。

**安装目录源码 / 文档（行号为实测文件行号）**
- `...\dsh-cordis-client-runner\src\client\slot-catalog.ts`：1-14（编译期契约自述）、72-79（CLIENT_NOTES 六条铁律）、86+（116 条目；`main` 约 86-129 区段、`sidebar.panellist` / `sidebar.right.pane.tab` / `tool.call.toolview` / `settings.section` / `shell.overlay` / `conversation.view` 等）。
- `...\dsh-cordis-client-runner\src\client\guard.ts`：12-13（非安全边界）、22-25（ctx 白名单动词）、96-143（slots 座位：自动 priority + 账本）、119-124（`tool.view.cordis` 只允许 `self`）、154-184（theme override source 强制为包 id）、194-239（facade）。
- `...\dsh-cordis-client-runner\src\client\api-catalog.ts`：83-117（`layout` 服务含 `selectPanel`）、118-119（locale）、236-260（slots）、261-295（theme）、296-332（timer）、333-396（uiWorkspace/workspaces）、442-470（client 事件：`connection/reset`、`locale/change`、`slots/changed`、`theme/change`）、479-880（类型：`ClientRemote`、`RemoteStream`、`ConnectionRpc` 等）。
- `...\dsh-package-manifest\src\types.ts`：87-100（`DshClientManifest`）；`README.md:55,56,96`（platforms / engines.dsh / 不强制）。
- `...\dsh-client-modules\README.md`：34（`dsh.client` 声明与 `/plugins` 投递）、43（浏览器加载什么）、47（活插件组合）、51（release 身份，跨 release 必须刷新）、55（冻结模块表 + external）、59（必须先构建好 `lib/client.js`）、77（惰性工厂 + `require.async` 分包）、81（同名包冲突）。
- `...\dsh-client-hmr\README.md`：32（`pnpm run dev:web`）、48（state 丢失）、74（失败不回滚）、116-118（限制）。
- `...\dsh-client-ui-sidebar-right\README.md`：83-88（tab 类型两段式注册 + `priority` band + `patterns`）、95-101（`openTab/openResource/destination`）、114（close handler）、125（`multiple: true`）；`src/client/index.ts:182-183`（`ctx.reflect.provide('sidebarRightTabs'/'sidebarRight')`）。
- `...\dsh-client-ui-plugin-manager\README.md`：137（`plugins` 侧栏条目 + `main` 面板经 `ctx.slots.inject()`）、141（`pluginNavigation.openList()`）、151（页面声明子 slot）。
- `...\dsh-client-ui-sidebar-files\README.md`：44（`sidebar.files.navigator` factory 的 `FileNavigatorInput`）、59（`remote.workspaceFiles.list`）、80（`remote.workspaceFiles.search`）。
- `...\dsh-client-ui-sidebar-documentpreview\README.md`：2（渲染器清单）、33（`ctx.sidebarRightTabs.register` + fallback band）、46（`/api/file`）、59（`remote.workspaceFiles.readBytes` + `maxFileBytes`）、89（第三方库打进分包）。
- `...\dsh-client-ui-commands\README.md`：12（四种派发）、58（`CommandDirectory`、`command.execute`）、82（Host `command.execute` RPC）。
- `...\dsh-commands\README.md`：32-35（`ctx.commands.register`）、62（`execute(agent, line, attachments, signal)`）、91（`command/run` / `command/done`）。
- `...\dsh-api-remotes\README.md`：14（BFF 与 `ctx.remote.$mount()`）、32（Client 装配的命名空间清单）、77-79（命名空间构建期固定、流式恢复语义）。
- `...\dsh-client-ui-jobs\README.md`：38（`ctx.jobs.kill`、roster stream）。
- `...\dsh-client-ui-theme\src\client\index.ts`：154-166（token 目录与 `requiresLightAndDark`）；`src/styles/design-platform.css`：177-307（light alias）、329+（dark alias）。
- `...\docs\upgrade-guide\README.md`：85（`reasoning-body-props`：slot props 变更先例）；`docs\upgrade-guide\v0.2.1-rc.4\reasoning-body-props\guide.md:12`（原文）。

**dsh-doc 技能文档（行号）**
- `references/ui-plugin.md`：3（`dsh.client` + `./client` 导出）、5（`composer.dock` / `shell.overlay` 场景）、9（React 来自模块表、`external`）、11（`ctx.slots.inject`+`register`，按 `Slots.listSubTree` 看 props/options）、13（工厂无副作用、`ctx.effect` 清理、不替换 root、不读 DOM）。
- `references/practices.md`：7-9（session log 唯一真相/注册归属 effect）、22（Config 与 patch 层抗升级）、26-29（projection/性能）、33（不要 iframe）、34（只用 token）、35（禁 primitives；抛错白屏）、36（slot 注册与清理）、37（Chat 行：`ctx.uiConversation.events.register()` + `conversation.chat.node`）、38（`wire.view`）。
- `references/user-actions.md`：7-9（一个操作两处调用；命令 + tool）。
- `references/verification.md`：3（无浏览器控制时的验证边界）、5（token/无 crash/明暗对比）。
- `templates/decoration/package.json:13-20`、`client.js:1-22`、`index.js:1-2`。
- `references/plugin-development.md`：3（bundle 跨重启存活）、5（不要手写 profile）、24-26（`DSH_PROFILE_DIR` 等）。

## 附录 B：本机 profile 实测快照

```
C:\Users\29485\.dsh\profiles\web\
  .plugin-manager/  node_modules/  cordis.patch.yml  cordis.patch.yml.bak
  cordis.yml  package.json  pnpm-lock.yaml  pnpm-workspace.yaml

package.json:
  dsh.profile.bundles = ["@deepseek-ai/dsh-base","@deepseek-ai/dsh-web-app",
                         "@local/dsh-feishu","@local/zz-hello-test"]
  dependencies: @local/dsh-feishu  = link:E:/AII-DS-Plugin/DS-Feishu-Plugin
                @local/zz-hello-test = link:E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/plugins/zz-hello-test
node_modules 顶层目录数: 2
```

> 结论：本机已经有"本地 link 安装"的先例（`zz-hello-test`）。**本次工作台应沿用同一条路**：workspace 里写 bundle → `plugin_manager install_bundle` → 装进 profile → 刷新页面。这样升级 DSH 只换安装目录，插件与 patch 层都留着。

## 附录 C：未能验证 / 需在实施阶段确认的事项

1. **页面实时 slot 树与主题 token 实时列表**：client inspect 全部超时。本报告的 116 slot 与 token 名来自安装版本源码；**若页面当前有插件额外注册 slot（动态工厂），本清单不含**。
2. **`ctx.remote` 在本插件上下文的可用命名空间的确切集合**：README 列举了装配项，但未逐个给出方法签名；实施时应对 `commands` / `workspaceFiles` 做一次真实调用验证。
3. **jobs 的客户端可见面**：实测有 `client-ui-jobs` 与 `ctx.jobs.kill`，但其数据面来自哪个 namespace 未逐字确认（推断为 jobs 相关 remote + roster 流）。
4. **`engines.dsh` 是否真的在安装时被强制**：文档两处说法冲突（manifest README:96 vs `plugin_manager` 工具描述），只读调研无法通过一次真实失败安装验证。
5. **第三方包在 profile 内被修改后 HMR 是否自动热替换**：HMR 按 entry 工件 stat 判版本（推断可热替换），但第三方一般不在 `dev:web` 的 watch 列表；建议按"重建→重装→刷新"流程走。
