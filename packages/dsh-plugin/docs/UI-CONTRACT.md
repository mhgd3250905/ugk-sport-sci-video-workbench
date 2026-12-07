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
| GET | `/video-workbench/bootstrap` | — | `{ settings: Settings, projects: ProjectBrief[] }` |
| GET | `/video-workbench/projects` | — | `{ projects: ProjectBrief[] }` |
| POST | `/video-workbench/projects` | `{ title, episode }` | `{ project: ProjectBrief, seeded: boolean }` |
| GET | `/video-workbench/projects/<slug>` | — | `{ project: ProjectDetail }` |
| GET | `/video-workbench/settings` | — | `{ settings: Settings }` |
| POST | `/video-workbench/settings` | `Partial<Settings>` | `{ settings: Settings }` |

## 3. Client 端约定

- 入口 `client-src/entry.jsx`，由 `build.mjs` 打包成 `window.__ModuleLoader__.load({ id, factory(require){...} })` 形态的 `client.js`。
- `react` 必须在 bundle 里 **external**，运行时由 DSH 模块表提供。
- 数据层 `src/api.js`：统一 `fetch('/video-workbench/...')`；**如果 `window.__VWB_MOCK__` 存在就用它**（dev 预览页用）。
- 挂载点：`sidebar.panellist`（侧栏一个入口，id `pose-video`，label「出片工作台」）+ `main`（key `pose-video` 整页）。
- 样式：只用 `--dsw-alias-*` token；不 import 任何 `@deepseek-ai/dsh-client-*`；不用 iframe。
- 每个 slot 组件外层包 ErrorBoundary，出错显示中文兜底而不是白屏。
- 界面中文。

## 4. 页面（W2 四个）

1. **项目列表**：卡片网格；每张卡显示期号/标题/进度环（done/total）/下一个阶段/更新时间；空态引导新建；右上「新建一期」。
2. **新建向导**：3 步（① 期号与标题 ② 选题三件套四问：受众/核心论点/钩子/片尾 App ③ 确认）；第 3 步提交后建项目并跳到看板。提交中要禁用按钮，失败要显示中文错误。
3. **阶段看板**：14 阶段按 6 组（内容/素材/声音/画面/产出/收尾）分组卡片；每张卡有状态色、版本号、阻塞原因、🛑 标记；顶部项目头（期号+标题+进度+「打开目录」）；侧边「下一步」按钮（disabled 时说明为什么）。
4. **设置**：路径（项目根/缓存根/python/ffmpeg/node/chromium）、音色（中/英）、编码器（x264/nvenc）、分辨率与帧率；保存后 toast；「运行环境自检」按钮显示 doctor 结果（GET `/video-workbench/doctor`，W2 之后接）。

## 5. 状态色（UI-SPEC 第 2 节）

| 状态 | 颜色语义 | token |
|---|---|---|
| 待定 | 中性灰 | `--dsw-alias-label-secondary` |
| 进行中 | 信息蓝 | `--dsw-alias-brand-primary` |
| 待开哥确认 | 警告黄 | `--dsw-alias-state-warning-primary` |
| 已定 | 成功绿 | `--dsw-alias-state-success-primary` |
| 失败 | 错误红 | `--dsw-alias-state-error-primary` |

> token 名以安装版本 `Theme.listTokens` 实测为准；缺失时用 `--dsw-alias-label-primary` 兜底，并在 `styles.css` 顶部集中定义 `--vwb-*` 语义变量，组件只用 `--vwb-*`。
