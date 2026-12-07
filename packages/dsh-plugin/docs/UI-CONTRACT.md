# W3 新增契约（文案编辑器 / 分镜表 / 模型阶段）

在 W2 契约基础上追加。只列增量，未列的沿用 W2。

## 1. 数据形状

```ts
type CopyLine = { key: string; text: string; silent?: number | null }

type CopyMetrics = {
  chars: number                 // 计字（汉字 1、英文词/数字 1）
  lines: number
  silentLines: number
  spokenSeconds: number
  demoActions: number
  demoSec: number
  estimatedSeconds: number
  maxSec: number                // 90
  maxChars: number              // 410
  ok: boolean
  overChars: number
  overSeconds: number
}

type CopyProblem = {
  key: string
  level: 'error' | 'warn'
  code: 'banned' | 'number' | 'long-line' | 'style'
  message: string               // 中文，可直接显示
}

type CopyDoc = {
  version: string | null        // 'v004'
  lines: CopyLine[]
  metrics: CopyMetrics
  problems: CopyProblem[]
  updatedAtLabel: string
}

type CopyVersion = {
  id: string                    // 'v001'
  current: boolean
  createdAtLabel: string
  chars: number
  lines: number
  ok: boolean
  note: string
}

type DiffRow = {
  key: string
  from: string | null           // 上一版该句文本（null = 新增）
  to: string | null             // 这一版文本（null = 删除）
  change: 'same' | 'changed' | 'added' | 'removed'
}

type StoryboardRow = {
  index: number
  scene: string                 // 场景
  copy: string                  // 对应口播（可空）
  picture: string               // 画面
  asset: string                 // 素材 id；空 = 缺
  seconds: number
}

type StoryboardDoc = {
  version: string | null
  rows: StoryboardRow[]
  missingAssets: string[]       // 素材为空的行号（'第 3 行'）
  totalSeconds: number
  updatedAtLabel: string
}

type ModelStatus = {
  available: boolean
  provider: string | null       // 'dsh' | 'deepseek' | 'openai-compatible'
  model: string | null
  reason: string                // 不可用时的中文原因
  actions: { id: string; label: string; description: string }[]
}
```

## 2. 新增路由

| 方法 | 路径 | 请求 | 响应 |
|---|---|---|---|
| GET | `/video-workbench/projects/<slug>/copy` | — | `{ copy: CopyDoc, versions: CopyVersion[] }` |
| POST | `/video-workbench/projects/<slug>/copy` | `{ lines: CopyLine[], note?: string }` | `{ copy: CopyDoc, versions: CopyVersion[] }`（**新建版本，绝不覆盖**） |
| POST | `/video-workbench/projects/<slug>/copy/analyze` | `{ lines: CopyLine[] }` | `{ metrics, problems }`（**不落盘**，编辑器实时用） |
| POST | `/video-workbench/projects/<slug>/copy/check` | — | `{ ok, report, files }`（跑 copy-check，写检查批次） |
| GET | `/video-workbench/projects/<slug>/copy/diff` | `?from=v003&to=v004` | `{ from, to, rows: DiffRow[], summary }` |
| GET | `/video-workbench/projects/<slug>/storyboard` | — | `{ storyboard: StoryboardDoc, versions }` |
| POST | `/video-workbench/projects/<slug>/storyboard` | `{ rows: StoryboardRow[], note?: string }` | `{ storyboard: StoryboardDoc, versions }` |
| GET | `/video-workbench/model` | — | `{ model: ModelStatus }` |
| POST | `/video-workbench/projects/<slug>/model` | `{ action: 'write-copy'\|'review-copy'\|'storyboard'\|'asset-spec', input?: object }` | `{ ok, action, text, usage, savedVersion? }`；不可用时 `{ ok:false, code:'model-unavailable', message }` |

## 3. 页面

### 3.1 文案编辑器（新页面，路由 `#/p/<slug>/copy`）

- 左侧：逐句编辑（每句一个 `textarea`，显示 key、字数、估算秒数）；可增删句、上下移动；静音句（`silent`）单独样式。
- 顶部：实时指标条 —— 总字数 / 口播秒 / 示范动作 n 个 × 2.5 s / 估算总长 vs 90 s / 是否超预算（超了变红）。
- 右侧栏：问题清单（禁词=红、数字=黄、长句=黄、风格=灰），点一条能跳到对应句并选中。
- 底部操作：`保存为新版本`（脏才可点）、`跑文案自检`、`版本`下拉（切换查看历史，只读）、`与上一版对比`（打开 diff 视图）。
- diff 视图：逐句显示上一版/这一版，changed 高亮，added/removed 用颜色区分，顶部给摘要（改了几句、增删各几）。
- 输入防抖 250ms 调 `analyze`；保存后 toast 并刷新版本列表。

### 3.2 分镜表（新页面，路由 `#/p/<slug>/storyboard`）

- 可编辑表格：场景 / 口播 / 画面 / 素材 / 时长（秒）。
- 行可增删、可上下移；`素材` 为空时整行左侧红条 + 行尾「缺素材」标记；顶部汇总「共 N 行 · 总时长 X s · 缺素材 M 行」。
- 单元格失焦即本地校验（时长必须数字，>0）。
- 保存为新版本；版本下拉只读查看历史。

### 3.3 模型阶段（看板内嵌面板，不新开页）

- 看板上方或右侧一个「模型助手」区：4 个动作按钮（写文案 / 审文案 / 写分镜表 / 写素材单）。
- 不可用（没有 key）时按钮禁用 + 一行中文说明，并提供「去设置里填 key」提示。
- 执行中显示进度行（流式文本只显示最后 400 字），完成后展示结果摘要与「已保存为 v00N」或「未保存（仅供参考）」。

## 4. 路由（hash）

| hash | 页面 |
|---|---|
| `#/projects` | 项目列表 |
| `#/p/<slug>` 或 `#/p/<slug>/board` | 看板 |
| `#/p/<slug>/copy` | 文案编辑器 |
| `#/p/<slug>/storyboard` | 分镜表 |
| `#/settings` | 设置 |

- 刷新保持；浏览器前进/后退可用；无效 hash 回落到 `#/projects`。
- 切换视图时同步更新 hash，不要在 hash 里放敏感信息。
