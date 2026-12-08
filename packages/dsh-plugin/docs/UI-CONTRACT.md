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

---

# W4 新增契约（配音 / 时间线 / 素材 / 媒体预览）

## 5. 数据形状

```ts
type VoiceLine = {
  index: number
  key: string
  text: string
  silent: number | null          // 静音句的秒数
  durationSeconds: number | null
  fileExists: boolean
  status: 'ready' | 'pending' | 'silent'
  needRender: boolean            // 文案改过，需要重配
  url: string | null             // /video-workbench/media?... 可直接给 <audio src>
}

type VoiceDoc = {
  version: string | null
  voice: string | null           // 'zh-CN-YunjianNeural'
  rate: string | null            // '+6%'
  pitch: string | null           // '-2Hz'
  complete: boolean
  totalSeconds: number
  updatedAtLabel: string
  lines: VoiceLine[]
  pending: number                // 待配合数
}

type VoicePlan = {
  lang: string
  voice: string
  rate: string
  pitch: string
  lines: { index: number; key: string; text: string; silent: number | null; fileName: string; needRender: boolean; durationSeconds: number | null; status: string }[]
  todo: { key: string }[]
  totalSeconds: number
}

type TimelineScene = {
  index: number
  key: string
  start: number                  // 秒
  end: number
  duration: number
  silent: boolean
  text: string
  picture: string
  asset: string
  status: 'mapped' | 'unmapped'
  peaks: number[]                // 0..1，160 个桶，画波形用
  audioPath: string | null       // 服务器绝对路径（不要显示给用户）
}

type TimelineIssue = { type: 'overlap' | 'zero' | 'missing-asset' | 'unmapped'; at: number; message: string }

type TimelineDoc = {
  version: string | null
  fps: number                    // 30
  createdAtLabel: string
  scenes: TimelineScene[]
  issues: TimelineIssue[]
  totalSeconds: number
  ok: boolean
}

type AssetItem = {
  id: string
  file: string
  rel: string
  kind: 'video' | 'image' | 'audio'
  bytes: number
  modifiedAtLabel: string
  url: string                    // /video-workbench/media?...
}

type AssetsDoc = {
  items: AssetItem[]
  counts: { video: number; image: number; audio: number }
  total: number
  checks: { key: string; wanted: string; found: boolean }[]
  missing: string[]
  storyboardRows: number
  ok: boolean
}

type JobView = {
  id: string
  seq: number | null
  label: string
  stage: string | null
  kind: string
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled' | 'interrupted'
  attempts: number
  progress: { percent: number | null; line: string } | null
  startedAtLabel: string
  finishedAtLabel: string
  exitSummary: { code: number | null; durationMs: number; stdoutTail: string } | null
}
```

## 6. 新增路由

| 方法 | 路径 | 请求 | 响应 |
|---|---|---|---|
| GET | `/video-workbench/projects/<slug>/voice` | — | `{ voice: VoiceDoc, plan: VoicePlan }` |
| POST | `/video-workbench/projects/<slug>/voice` | `{ force?: boolean }` | `{ queued: boolean, job?: JobView, reason?, plan }`（**入队**，不在请求里跑 TTS） |
| GET | `/video-workbench/queue` | — | `{ summary, jobs: JobView[] }`（最近 40 条，最新在前） |
| GET | `/video-workbench/projects/<slug>/timeline?buckets=160` | — | `{ timeline: TimelineDoc }` |
| POST | `/video-workbench/projects/<slug>/timeline` | `{ mode: 'build' }` | `{ built: string, timeline }` |
| POST | `/video-workbench/projects/<slug>/timeline` | `{ scenes: {key,start,end}[], note? }` | `{ timeline }` |
| GET | `/video-workbench/projects/<slug>/assets` | — | `{ assets: AssetsDoc }` |
| GET | `/video-workbench/media?project=<slug>&rel=<rel>` | — | **字节流**（video/audio/image），可直接当 `<video src>` / `<audio src>` / `<img src>` |

## 7. W4 页面

### 7.1 配音 `#/p/<slug>/voice`
- 顶部：音色信息（`voice / rate / pitch`）、总时长、待配合数、`更新 {updatedAtLabel}`。
- 每句一行：序号、key 徽标、朗读文本、时长（`durationSeconds` 或「静音 2.6s」）、状态标记（已配/待配/静音）、播放按钮（`<audio src={url}>`，没有 url 就禁用）、「只重配这句」按钮（POST voice 带 `{ force: true, keys:[key] }`，服务端可忽略 keys → 退化为整批，UI 上要提示）。
- 底部主按钮「开始配音」：POST `/voice` → 拿到 `queued` 与 `job` → **轮询 `/queue`**（1.5s 一次，最多 5 分钟）展示该 job 的 status/progress；完成后刷新页面数据并 toast。
- `pending === 0` 时按钮文案变「全部已配（改过文案的句子会被重配）」，仍可点强制重配。

### 7.2 时间线 `#/p/<slug>/timeline`
- 顶部：总长（`totalSeconds` s，与 `fps` 换算帧数）、段数、issues 数量；「按配音重建」「保存新版本」两个按钮。
- 主区：每段一行——左侧 key 与起止秒数，右侧一条**波形条**（用 `peaks` 数组画 SVG path，或用 div 高度柱子）；静音段画成灰色斜纹。
- **拖拽**：每段右边界的拖拽柄，拖动改变该段 `end`，下一段 `start` 跟着走（保持首尾相接、不留空洞、不重叠）；实时更新显示总长；松手后标记 dirty，点「保存新版本」才 POST。
- 点击波形条：用该段 `<audio>` 播放（媒体 URL 通过 `.../media` 拿不到绝对路径，所以 VoiceDoc 的 `url` 复用；时间线里没有 url 时用 `/video-workbench/media?project=<slug>&rel=stages/voice/<version>/voice/zh/<NN>-<key>.wav` 拼——**这条由页面自己拼，contract 里给的就是这个规律**）。
- 有 issues 时顶部黄条列出（重叠/零时长/缺素材/未对齐分镜），点击可定位到对应段。

### 7.3 素材 `#/p/<slug>/assets`
- 顶部：素材总数与分类计数、「缺 M 个素材」红条（列 `missing`）。
- 网格：每个 `AssetItem` 一张卡——`video` 用 `<video src preload="metadata" muted>`，`image` 用 `<img>`，`audio` 用 `<audio controls>`；卡上显示 `id`、`kind`、大小 KB、`modifiedAtLabel`。
- 空态：说明「素材还没到，去素材单里派单」。

### 7.4 右栏媒体预览
- 由宿主侧实现（注册 `sidebarRightTabs` 类型 + `sidebar.right.pane.tab` body），页面只需要调用 `props.openMedia({ project, rel, kind, title })`；**App 会透传这个 prop**，`VoicePage`/`AssetsPage`/`TimelinePage` 用它在「预览」按钮里打开右栏。

---

# W5 新增契约（渲染队列 / 成片页 / 版本历史）

## 8. 数据形状

```ts
type FinalDoc = {
  exists: boolean
  file?: string                 // 'out/xxx.mp4'
  name?: string
  url?: string                  // /video-workbench/media?... 直接给 <video src>
  width?: number; height?: number; fps?: number; frames?: number
  durationSeconds?: number
  sizeBytes?: number
  mode?: string                 // 'placeholder-subtitles'
  note?: string                 // 占位画面说明
  createdAt?: string
  contactSheet?: string
  contactSheetUrl?: string
  mix?: { version: string|null; timelineVersion: string; lufs: number|null; truePeak: number|null; tightened: boolean }
}

type MixDoc =
  | { exists: false; timelineVersion: string|null; timelineSeconds: number }
  | {
      exists: true
      file: string; url: string; durationSeconds: number; sampleRate: number; channels: number
      voiceVersion: string|null; timelineVersion: string; tightened: boolean; tightenSavedSeconds: number
      lufs: number; truePeak: number; target: { lufs: number; truePeak: number }; placed: number
      createdAt: string; stale: boolean
    }

type QcCheckView = { id: string; label: string; group: string; ok: boolean; expected: string; actual: string; level: 'error'|'warn' }

type QcDoc =
  | { exists: false }
  | {
      exists: true; ok: boolean; passed: number; total: number
      errors: string[]; warnings: string[]; checks: QcCheckView[]; createdAt: string; url: string
    }

type VersionEntry = { id: string; current: boolean; createdAt: string|null; note: string; files: number; bytes: number }

type StageVersions = {
  id: string; order: number; title: string; gate: boolean
  state: string; stateLabel: string; current: string|null
  versions: VersionEntry[]
}

type HistoryEntry = { at: string; atLabel: string; action: string; stage: string; version: string|null; note: string; by: string }
```

## 9. 新增路由

| 方法 | 路径 | 请求 | 响应 |
|---|---|---|---|
| GET | `/video-workbench/projects/<slug>/final` | — | `{ final: FinalDoc, mix: MixDoc, qc: QcDoc, placeholder: boolean }` |
| POST | `/video-workbench/projects/<slug>/mix` | — | `{ queued: true, job: JobView }`（入队跑 CLI mix） |
| POST | `/video-workbench/projects/<slug>/render` | — | `{ queued: true, job: JobView }`（入队跑 CLI render） |
| POST | `/video-workbench/projects/<slug>/qc` | — | `{ report: { ok, passed, total, checks, files… } }`（同步，几秒） |
| GET | `/video-workbench/projects/<slug>/versions` | — | `{ stages: StageVersions[], history: HistoryEntry[] }` |
| POST | `/video-workbench/projects/<slug>/versions` | `{ stage, version }` | `{ stage, current }`（只挪指针） |

## 10. W5 页面

### 10.1 成片页 `#/p/<slug>/final`
- 顶部四块指标：时长 / 帧数·fps / 响度 LUFS·真峰 / QC 通过数（`21/21` 或 `19/21`，不过时红色）。
- 主区：`<video controls src={final.url}>`（没有成片时给空态「还没渲染，去渲染队列」+ 按钮）。
- **占位画面提示**：`final.mode === 'placeholder-subtitles'` 时显示一条醒目但克制的横幅：
  「当前是占位画面（深色底 + 逐句字幕），3D 素材到位后同一管线替换为真实渲帧」，不要隐藏。
- QC 面板：逐项表格（期望 / 实际 / ✅⚠️❌），`errors` 红色、`warnings` 黄色；`url` 可打开 md 报告。
- 6 帧抽图：`contactSheetUrl` 一张图，可点开放大（用 `openMedia`）。
- 操作：`重新渲染`（POST render → 轮询 /queue 显示进度）、`跑质检`（POST qc → 直接刷新）。

### 10.2 渲染队列（成片页内的一块，不单开页）
- 顶部按钮「渲染成片」/「只混音」；点击 POST 对应接口，拿到 job 后**轮询 `/queue`**（1.5s，最多 15 分钟）。
- 展示：当前任务 label、status、progress.percent（没有就走 indeterminate）、最后一行日志（`exitSummary.stdoutTail`）、以及**队列里的其他任务**（最多 5 条，按 seq 倒序）。
- 完成后自动刷新 final 数据并 toast；失败显示红字 + `exitSummary.stdoutTail`。
- 支持「取消」（POST 没有取消接口 → 用 `/queue` 里 job.status 展示即可；若要做取消，调用方没有接口，**先不做**，UI 上写明「渲染开始后不支持取消（W6）」）。

### 10.3 版本历史 `#/p/<slug>/versions`
- 左侧：有版本的阶段列表（`StageVersions[]`，只列 `versions.length > 0`），显示阶段名 + 状态 + 当前版本。
- 右侧：选中阶段的版本列表：`v001 …` 每行显示 版本号 / 创建时间 / 备注 / 文件数 / 大小；`current` 高亮并标「当前」。
- 操作：非当前版本给「设为当前」（POST versions）→ 成功后刷新；点击某行展开该版本的文件清单（`versionReport` 里只有 files/bytes 计数，没有文件名列表 → 展开就显示计数即可）。
- 底部：最近操作时间线（`history`，用 `atLabel`）。
- 空态：「这个项目还没有任何版本」。

### 10.4 导航
`ProjectTabs` 二级导航扩到 8 项：看板 · 文案 · 分镜 · 配音 · 时间线 · 素材 · **成片** · **版本**。
`App` 加三条路由：`#/p/<slug>/final`、`#/p/<slug>/versions`；（渲染队列在成片页内，不占路由）。
