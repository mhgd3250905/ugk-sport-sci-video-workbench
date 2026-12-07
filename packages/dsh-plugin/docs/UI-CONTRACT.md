# 插件 UI 契约（W2）

Client 端与 Host 端之间只有这一份契约。改契约要同时改 `host/routes.js` 与这里。

## 1. 数据形状

```ts
type Counts = { todo: number; running: number; needs_review: number; done: number; failed: number }

type ProjectBrief = {
  slug: string            // 目录名，小写短横线
  title: string
  episode: string         // 'EP.05'
  createdAt: string       // ISO
  updatedAt: string
  progress: { done: number; total: number; counts: Counts }
  nextStage: { id: string; title: string } | null
}

type StageView = {
  id: string              // 'brief' | 'copy' | 'storyboard' | ... 共 14 个
  order: number           // 1..14
  title: string           // 中文名
  group: string           // '内容' | '素材' | '声音' | '画面' | '产出' | '收尾'
  gate: boolean           // 是否 🛑 开哥确认点
  state: 'todo' | 'running' | 'needs_review' | 'done' | 'failed'
  stateLabel: string      // '待定' | '进行中' | '待开哥确认' | '已定' | '失败'
  version: string | null  // 'v001'
  note: string
  ready: boolean
  blockedReason: string   // ready=false 时的中文原因
  dependsOn: string[]
}

type ProjectDetail = ProjectBrief & {
  dir: string
  spec: { width: number; height: number; fps: number; maxSec: number }
  stages: StageView[]
}

type Settings = {
  projectsRoot: string
  cacheRoot: string
  pythonPath: string
  ffmpegPath: string
  nodePath: string
  chromiumPath: string
  voiceZh: string          // 'zh-CN-YunjianNeural'
  voiceEn: string          // 'en-US-AndrewNeural'
  encoder: 'x264' | 'nvenc'
  width: number
  height: number
  fps: number
}
```

## 2. 路由

全部走 `ctx.webServer` 注册，前缀 `/video-workbench`，已过 connection 信任围栏。
响应统一 `{ ok: true, ... }` 或 `{ ok: false, code, message }`。

| 方法 | 路径 | 请求 | 响应 |
|---|---|---|---|
| GET | `/video-workbench/bootstrap` | — | `{ settings, projects, defaults }` |
| GET | `/video-workbench/projects` | — | `{ projects }` |
| POST | `/video-workbench/projects` | `{ title, episode, fromTemplate?, brief? }` | `{ project, seeded }` |
| GET | `/video-workbench/projects/<slug>` | — | `{ project: ProjectDetail, history }` |
| POST | `/video-workbench/projects/<slug>/approve` | `{ stage, note? }` | `{ project, history }` |
| POST | `/video-workbench/projects/<slug>/reject` | `{ stage, note }` | `{ project, history }` |
| POST | `/video-workbench/projects/<slug>/brief` | `{ audience?, thesis?, hook?, app?, structure?, research? }` | `{ project, brief: { version, markdown, checks } }` |
| GET | `/video-workbench/projects/<slug>/history?limit=` | — | `{ history }` |
| GET | `/video-workbench/settings` | — | `{ settings }` |
| POST | `/video-workbench/settings` | `Partial<Settings>` | `{ settings }` |
| GET | `/video-workbench/doctor` | — | `{ checks: { name, ok, detail, fix }[] }` |

`history` 条目：`{ at, atLabel, action, stage, version, note, by }`（`atLabel` 已按 +08:00 格式化）。

`defaults`：`{ episode: 'EP.06', projectsRoot }`，新建向导的初始值。

## 3. Client 端约定

- 入口 `client-src/index.jsx`（**已由宿主侧写好，不要改**）：把 `client-src/styles.css` 以 `<style>` 注入，并在 `sidebar.panellist` + `main` 两个 slot 挂同一个 `App`。
- `client-src/App.jsx` 默认导出 `App`（无 props 的 React 组件），自己用内部状态管理三个视图：项目列表 / 一期看板 / 设置。
- `client-src/api.js` 统一封装 `fetch`；**`window.__VWB_MOCK__` 存在时直接用 mock**（dev 预览页用）。
- `react` 在产物里是 **external**，运行时由 DSH 模块表提供；不要 import `react-dom`（不需要，也不允许）。
- 样式只用 `--dsw-alias-*` token（在 `styles.css` 顶部映射成 `--vwb-*` 语义变量，组件只用 `--vwb-*`）。禁止 `import '@deepseek-ai/dsh-client-*'`，禁止 iframe。
- 每个 slot 组件外层包 ErrorBoundary，出错显示中文兜底而不是白屏。
- 界面中文；时间显示一律用接口返回的 `atLabel`/`updatedAtLabel`（已 +08:00），不要在浏览器里自己算时区。

## 4. 页面（W2 四个）

1. **项目列表**：卡片网格；每张卡显示期号/标题/进度环（done/total）/下一个阶段/更新时间；空态引导新建；右上「新建一期」。
2. **新建向导**：3 步（① 期号+标题 ② 选题三件套四问：受众/核心论点/钩子/片尾 App ③ 确认）；第 3 步提交 `POST /projects`（带 `brief` 字段、`fromTemplate: true`）；提交中禁用按钮，失败显示中文错误；成功后进入看板。
3. **阶段看板**：14 阶段按 6 组（内容/素材/声音/画面/产出/收尾）分组卡片；每张卡显示状态色、版本号、阻塞原因、🛑 标记；**gate 阶段在 needs_review 时出现「通过 / 退回」按钮**（退回必须填原因）；顶部项目头（期号+标题+进度+目录路径）；底部「最近确认」列表（history）。
4. **设置**：路径（项目根/缓存根/python/ffmpeg/node/chromium）、音色（中/英）、编码器（x264/nvenc）、分辨率与帧率；保存后 toast；「运行环境自检」按钮调 `GET /doctor` 显示结果。

## 5. 状态色（UI-SPEC 第 2 节）

| 状态 | 颜色语义 | token |
|---|---|---|
| 待定 | 中性灰 | `--dsw-alias-label-secondary` |
| 进行中 | 信息蓝 | `--dsw-alias-brand-primary` |
| 待开哥确认 | 警告黄 | `--dsw-alias-state-warning-primary` |
| 已定 | 成功绿 | `--dsw-alias-state-success-primary` |
| 失败 | 错误红 | `--dsw-alias-state-error-primary` |

> token 名以安装版本 `Theme.listTokens` 实测为准；缺失时用 `--dsw-alias-label-primary` 兜底，并在 `styles.css` 顶部集中定义 `--vwb-*` 语义变量，组件只用 `--vwb-*`。
