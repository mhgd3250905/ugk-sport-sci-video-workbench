/**
 * dev 预览用 mock 数据（`window.__VWB_MOCK__`）。
 *
 * 形状对齐 `docs/UI-CONTRACT.md` §1 与 host/service.js 的映射结果：
 *  - 项目列表 = ProjectBrief（带 *Label 时间字段）
 *  - details[slug] = { project: ProjectDetail, history: {at,atLabel,action,stage,version,note,by}[] }
 *  - settings / defaults / doctor 与 Host 同形
 *
 * 数据按真实内容写：EP.05 手腕（已交付 14/14）、EP.06 俯卧撑+（做到分段渲染失败）、
 * EP.07 主动髋（刚建，空项目）。`stageDefs` 只给 api.js 补建空项目的阶段用。
 */

const STATE_LABEL = {
  todo: '待定',
  running: '进行中',
  needs_review: '待开哥确认',
  done: '已定',
  failed: '失败',
}

const PROJECTS_ROOT = 'E:\\AII-DeepSeek-Harness\\DS-Pose-Video-Worker\\projects'
const SPEC = { width: 1080, height: 1920, fps: 30, maxSec: 90 }

/** 与 packages/core/src/stages/index.js 的 14 阶段完全一致。 */
const STAGE_DEFS = [
  {
    id: 'brief',
    order: 1,
    title: '选题三件套',
    group: '内容',
    gate: true,
    dependsOn: [],
    description: '受众阶段、核心论点、钩子三件事写清，等开哥确认后再写稿。',
  },
  {
    id: 'copy',
    order: 2,
    title: '文案（口播稿）',
    group: '内容',
    gate: true,
    dependsOn: ['brief'],
    description: '写口播、数字数与时长、查禁词，定稿必须开哥确认。',
  },
  {
    id: 'storyboard',
    order: 3,
    title: '分镜素材表',
    group: '内容',
    gate: false,
    dependsOn: ['copy'],
    description: '每行场景 / 口播 / 画面 / 素材 / 时长，素材缺失要标出来。',
  },
  {
    id: 'asset-spec',
    order: 4,
    title: '3D 动作素材单',
    group: '素材',
    gate: true,
    dependsOn: ['storyboard'],
    description: '写给 Pose-Hub 机器人的一次性素材单；样帧必须先给开哥看。',
  },
  {
    id: 'scaffold',
    order: 5,
    title: '工程搭建',
    group: '素材',
    gate: false,
    dependsOn: ['storyboard'],
    description: '从 TEMPLATE 复制工程骨架，填 episode.json 与品牌资源。',
  },
  {
    id: 'voice',
    order: 6,
    title: '配音',
    group: '声音',
    gate: false,
    dependsOn: ['copy'],
    description: 'edge-tts 逐句合成（YunjianNeural +6%/−2Hz），再 tighten 压停顿。',
  },
  {
    id: 'timeline',
    order: 7,
    title: '时间线',
    group: '画面',
    gate: false,
    dependsOn: ['voice', 'asset-spec'],
    description: '把配音、场景块、字幕块排进同一时间轴，可拖拽改边界。',
  },
  {
    id: 'compose',
    order: 8,
    title: '画面合成',
    group: '画面',
    gate: false,
    dependsOn: ['timeline', 'scaffold'],
    description: 'Canvas 2D 确定性时间轴：index.html?t=秒 必出同一帧。',
  },
  {
    id: 'contact-sheet',
    order: 9,
    title: '关键帧自查',
    group: '画面',
    gate: false,
    dependsOn: ['compose'],
    description: '抽查关键帧拼图，避免整片渲完才发现画面错。',
  },
  {
    id: 'render',
    order: 10,
    title: '分段渲染',
    group: '产出',
    gate: false,
    dependsOn: ['contact-sheet'],
    description: 'Playwright 逐帧截图 + ffmpeg 分段编码，支持分块续跑。',
  },
  {
    id: 'mux',
    order: 11,
    title: '编码 mux',
    group: '产出',
    gate: false,
    dependsOn: ['render'],
    description: '拼接分段、混音、出母版：libx264 crf18 / yuv420p / bt709 / -bf 0。',
  },
  {
    id: 'qc',
    order: 12,
    title: '成片质检',
    group: '产出',
    gate: true,
    dependsOn: ['mux'],
    description: '规格、响度、时长、抽帧逐项判绿红，成片交开哥看。',
  },
  {
    id: 'en',
    order: 13,
    title: '英文版',
    group: '收尾',
    gate: false,
    dependsOn: ['qc'],
    description: 'AndrewNeural +4%，英文稿自审（开哥已授权），发布仍要问。',
  },
  {
    id: 'archive',
    order: 14,
    title: '交付归档',
    group: '收尾',
    gate: false,
    dependsOn: ['qc'],
    description: '归档到 3D-Pose-Hub video/breaking-sci 分支；不合 main、不发布。',
  },
]

/** 按 stage id 覆盖状态/版本/备注，再自动算 ready 与 blockedReason。 */
function makeStages(overrides = {}) {
  const stages = STAGE_DEFS.map((def) => {
    const override = overrides[def.id] ?? {}
    const stage = {
      id: def.id,
      order: def.order,
      title: def.title,
      group: def.group,
      gate: def.gate,
      description: def.description,
      dependsOn: [...def.dependsOn],
      state: 'todo',
      stateLabel: STATE_LABEL.todo,
      version: null,
      note: '',
      updatedAtLabel: '',
      ...override,
    }
    stage.stateLabel = STATE_LABEL[stage.state] ?? STATE_LABEL.todo
    return stage
  })
  const byId = new Map(stages.map((stage) => [stage.id, stage]))
  for (const stage of stages) {
    const missing = stage.dependsOn.filter((id) => byId.get(id)?.state !== 'done')
    stage.ready = missing.length === 0
    stage.blockedReason = stage.ready
      ? ''
      : `前置阶段未定：${missing
          .map((id) => `${id}(${STATE_LABEL[byId.get(id)?.state] ?? '待定'})`)
          .join('、')}`
  }
  return stages
}

function makeProject({ slug, title, episode, createdAt, createdAtLabel, updatedAt, updatedAtLabel, stages }) {
  const counts = { todo: 0, running: 0, needs_review: 0, done: 0, failed: 0 }
  for (const stage of stages) counts[stage.state] = (counts[stage.state] ?? 0) + 1
  const next = stages.find((stage) => stage.state !== 'done') ?? null
  return {
    slug,
    title,
    episode,
    createdAt,
    createdAtLabel,
    updatedAt,
    updatedAtLabel,
    progress: { done: counts.done, total: stages.length, counts },
    nextStage: next ? { id: next.id, title: next.title } : null,
    dir: `${PROJECTS_ROOT}\\${slug}`,
    spec: { ...SPEC },
    stages,
  }
}

function briefOf(project) {
  return {
    slug: project.slug,
    title: project.title,
    episode: project.episode,
    createdAt: project.createdAt,
    createdAtLabel: project.createdAtLabel,
    updatedAt: project.updatedAt,
    updatedAtLabel: project.updatedAtLabel,
    progress: project.progress,
    nextStage: project.nextStage,
  }
}

// ── EP.06 俯卧撑+：选题待确认 / 样帧待确认 / 渲染失败 ──────────────────────

const ep06 = makeProject({
  slug: 'ep06-pushup-plus',
  title: '俯卧撑+：顶端多推一下',
  episode: 'EP.06',
  createdAt: '2026-12-07T22:40:00+08:00',
  createdAtLabel: '2026-12-07 22:40',
  updatedAt: '2026-12-08T00:09:00+08:00',
  updatedAtLabel: '2026-12-08 00:09',
  stages: makeStages({
    brief: {
      state: 'needs_review',
      version: 'v003',
      note: '受众改为「还没压开的初学者」，论点压成一句；仅补充描述，已定文案不受影响，等开哥确认。',
      updatedAtLabel: '2026-12-08 00:06',
    },
    copy: {
      state: 'done',
      version: 'v004',
      note: '327 字 · 估 72.4 s · 禁词 0 处',
      updatedAtLabel: '2026-12-07 23:59',
    },
    storyboard: {
      state: 'done',
      version: 'v002',
      note: '12 行 · 3 个动作场景（pushup-plus / scap-push / plus-hold）',
      updatedAtLabel: '2026-12-07 23:40',
    },
    'asset-spec': {
      state: 'needs_review',
      version: 'v003',
      note: '样帧 4 张已出（q34 / side 各 2 帧）；等开哥看弓背幅度够不够明显。',
      updatedAtLabel: '2026-12-08 00:02',
    },
    scaffold: {
      state: 'done',
      version: 'v001',
      note: 'TEMPLATE 已复制，场景键换成 ep06 的 3 个',
      updatedAtLabel: '2026-12-07 23:20',
    },
    voice: {
      state: 'done',
      version: 'v003',
      note: '58 句 · 口播 61.8 s · tighten 0.26 s',
      updatedAtLabel: '2026-12-07 23:44',
    },
    timeline: {
      state: 'done',
      version: 'v003',
      note: '总长 74.9 s；6 个场景块，3 个动作都留了做完的时间',
      updatedAtLabel: '2026-12-07 23:47',
    },
    compose: {
      state: 'done',
      version: 'v002',
      note: 'index.html 已接 3 个动作，占位 0',
      updatedAtLabel: '2026-12-07 23:50',
    },
    'contact-sheet': {
      state: 'done',
      version: 'v002',
      note: '24 张关键帧已自查，2 处字体重叠已修',
      updatedAtLabel: '2026-12-07 23:55',
    },
    render: {
      state: 'failed',
      version: 'v002',
      note: '第 1043 帧渲染超时（Chromium 卡住）；已保留帧目录，自动续跑 1 次仍失败。',
      updatedAtLabel: '2026-12-08 00:09',
    },
  }),
})

const ep06History = [
  {
    at: '2026-12-08T00:09:00+08:00',
    atLabel: '2026-12-08 00:09',
    action: 'run',
    stage: 'render',
    version: 'v002',
    note: '分段渲染失败：第 1043 帧渲染超时（Chromium 卡住），已保留帧目录',
    by: 'hark',
  },
  {
    at: '2026-12-08T00:06:00+08:00',
    atLabel: '2026-12-08 00:06',
    action: 'run',
    stage: 'brief',
    version: 'v003',
    note: '受众描述改为「还没压开的初学者」，提交开哥确认',
    by: 'hark',
  },
  {
    at: '2026-12-08T00:02:00+08:00',
    atLabel: '2026-12-08 00:02',
    action: 'run',
    stage: 'asset-spec',
    version: 'v003',
    note: '样帧 4 张已出，等开哥看弓背幅度',
    by: 'hark',
  },
  {
    at: '2026-12-07T23:59:00+08:00',
    atLabel: '2026-12-07 23:59',
    action: 'approve',
    stage: 'copy',
    version: 'v004',
    note: '行，就这版，录吧',
    by: '开哥',
  },
  {
    at: '2026-12-07T23:58:00+08:00',
    atLabel: '2026-12-07 23:58',
    action: 'run',
    stage: 'copy',
    version: 'v004',
    note: '文案 v004：327 字 · 估 72.4 s · 禁词 0',
    by: 'hark',
  },
  {
    at: '2026-12-07T23:55:00+08:00',
    atLabel: '2026-12-07 23:55',
    action: 'run',
    stage: 'contact-sheet',
    version: 'v002',
    note: '关键帧 24 张自查通过',
    by: 'hark',
  },
  {
    at: '2026-12-07T23:31:00+08:00',
    atLabel: '2026-12-07 23:31',
    action: 'approve',
    stage: 'brief',
    version: 'v002',
    note: '可以，按这个来',
    by: '开哥',
  },
  {
    at: '2026-12-07T23:12:00+08:00',
    atLabel: '2026-12-07 23:12',
    action: 'reject',
    stage: 'copy',
    version: 'v003',
    note: '第二句太书面，改成口语；钩子直接说俯卧撑',
    by: '开哥',
  },
  {
    at: '2026-12-07T22:40:00+08:00',
    atLabel: '2026-12-07 22:40',
    action: 'create',
    stage: 'brief',
    version: null,
    note: '从 TEMPLATE 创建 ep06-pushup-plus',
    by: 'hark',
  },
]

// ── EP.05 手腕：已交付（14/14） ────────────────────────────────────────────

const ep05 = makeProject({
  slug: 'ep05-wrist',
  title: '手腕训练：三个动作练稳支撑',
  episode: 'EP.05',
  createdAt: '2026-12-06T21:10:00+08:00',
  createdAtLabel: '2026-12-06 21:10',
  updatedAt: '2026-12-07T18:20:00+08:00',
  updatedAtLabel: '2026-12-07 18:20',
  stages: makeStages({
    brief: {
      state: 'done',
      version: 'v002',
      note: '受众：练 1–2 年、开始练 powermove 的 bboy；片尾挂「手腕训练助手」',
      updatedAtLabel: '2026-12-06 22:05',
    },
    copy: {
      state: 'done',
      version: 'v012',
      note: '309 字 · 78.6 s · 禁词 0 · 含数字句 3 条都有出处',
      updatedAtLabel: '2026-12-07 10:20',
    },
    storyboard: {
      state: 'done',
      version: 'v002',
      note: '9 行 · 三个手腕动作（内旋 / 外旋 / 前压抬起）',
      updatedAtLabel: '2026-12-07 11:02',
    },
    'asset-spec': {
      state: 'done',
      version: 'v003',
      note: '3 个动作、6 个文件全部到货并抽查通过',
      updatedAtLabel: '2026-12-07 12:30',
    },
    scaffold: {
      state: 'done',
      version: 'v001',
      note: 'TEMPLATE 复制，场景键 ex1–ex3',
      updatedAtLabel: '2026-12-07 12:40',
    },
    voice: {
      state: 'done',
      version: 'v003',
      note: '58 句 · 口播 61.8 s · 只重配了改动的 2 句',
      updatedAtLabel: '2026-12-07 17:40',
    },
    timeline: {
      state: 'done',
      version: 'v003',
      note: '总长 78.6 s · 2391 帧 · 满足 MINAFTER',
      updatedAtLabel: '2026-12-07 17:44',
    },
    compose: {
      state: 'done',
      version: 'v002',
      note: '9 个场景，占位 0，字体子集覆盖全部画面字',
      updatedAtLabel: '2026-12-07 17:48',
    },
    'contact-sheet': {
      state: 'done',
      version: 'v002',
      note: '24 张关键帧自查通过',
      updatedAtLabel: '2026-12-07 17:52',
    },
    render: {
      state: 'done',
      version: 'v004',
      note: '2391 帧分 9 段，全部完成',
      updatedAtLabel: '2026-12-07 18:01',
    },
    mux: {
      state: 'done',
      version: 'v002',
      note: 'v2.2 · 78.60 s · −14.4 LUFS · H.264 yuv420p bt709',
      updatedAtLabel: '2026-12-07 18:04',
    },
    qc: {
      state: 'done',
      version: 'v001',
      note: '规格 9 项全过；6 帧拼图已出',
      updatedAtLabel: '2026-12-07 18:20',
    },
    en: {
      state: 'done',
      version: 'v001',
      note: '英文成片 76.9 s；英文稿自审通过（开哥 12-03 授权）',
      updatedAtLabel: '2026-12-07 18:12',
    },
    archive: {
      state: 'done',
      version: 'v001',
      note: '已推 3D-Pose-Hub video/breaking-sci 分支；不合 main、不发布',
      updatedAtLabel: '2026-12-07 18:20',
    },
  }),
})

const ep05History = [
  {
    at: '2026-12-07T18:20:00+08:00',
    atLabel: '2026-12-07 18:20',
    action: 'approve',
    stage: 'qc',
    version: 'v001',
    note: '看过了，可以归档。发布我自己来',
    by: '开哥',
  },
  {
    at: '2026-12-07T18:12:00+08:00',
    atLabel: '2026-12-07 18:12',
    action: 'run',
    stage: 'qc',
    version: 'v001',
    note: '质检：规格 9 项全过；响度 −14.4 LUFS；6 帧拼图已出',
    by: 'hark',
  },
  {
    at: '2026-12-07T18:05:00+08:00',
    atLabel: '2026-12-07 18:05',
    action: 'approve',
    stage: 'mux',
    version: 'v002',
    note: '母版规格核对通过',
    by: '开哥',
  },
  {
    at: '2026-12-07T18:01:00+08:00',
    atLabel: '2026-12-07 18:01',
    action: 'run',
    stage: 'render',
    version: 'v004',
    note: '2391 帧分 9 段，全部完成',
    by: 'hark',
  },
  {
    at: '2026-12-07T17:55:00+08:00',
    atLabel: '2026-12-07 17:55',
    action: 'run',
    stage: 'en',
    version: 'v001',
    note: '英文版 58 句校对完，自审通过',
    by: 'hark',
  },
  {
    at: '2026-12-07T17:40:00+08:00',
    atLabel: '2026-12-07 17:40',
    action: 'run',
    stage: 'voice',
    version: 'v003',
    note: '配音：58 句，只重配改动的 2 句',
    by: 'hark',
  },
  {
    at: '2026-12-07T10:20:00+08:00',
    atLabel: '2026-12-07 10:20',
    action: 'approve',
    stage: 'copy',
    version: 'v012',
    note: '可以，按这版录',
    by: '开哥',
  },
  {
    at: '2026-12-06T21:10:00+08:00',
    atLabel: '2026-12-06 21:10',
    action: 'create',
    stage: 'brief',
    version: null,
    note: '从 TEMPLATE 创建 ep05-wrist',
    by: 'hark',
  },
]

// ── EP.07 主动髋：刚建的空项目（0/14） ────────────────────────────────────

const ep07 = makeProject({
  slug: 'ep07-active-hip',
  title: '主动髋：开胯不塌腰',
  episode: 'EP.07',
  createdAt: '2026-12-08T01:02:00+08:00',
  createdAtLabel: '2026-12-08 01:02',
  updatedAt: '2026-12-08T01:02:00+08:00',
  updatedAtLabel: '2026-12-08 01:02',
  stages: makeStages(),
})

const ep07History = [
  {
    at: '2026-12-08T01:02:00+08:00',
    atLabel: '2026-12-08 01:02',
    action: 'create',
    stage: 'brief',
    version: null,
    note: '从 TEMPLATE 创建 ep07-active-hip',
    by: 'hark',
  },
]

// ── 设置 / 环境自检 ────────────────────────────────────────────────────────

const settings = {
  projectsRoot: PROJECTS_ROOT,
  cacheRoot: 'E:\\AII-DeepSeek-Harness\\DS-Pose-Video-Worker\\.cache',
  pythonPath: 'C:\\Python314\\python.exe',
  ffmpegPath: 'D:\\ffmpeg-master-latest-win64-gpl\\bin\\ffmpeg.exe',
  nodePath: 'E:\\Apps\\nodejs\\node.exe',
  chromiumPath: 'E:\\DevCaches\\playwright',
  voiceZh: 'zh-CN-YunjianNeural',
  voiceEn: 'en-US-AndrewNeural',
  encoder: 'x264',
  width: 1080,
  height: 1920,
  fps: 30,
}

/** 5 项：4 过 1 需处理——故意留一项失败，用来验证 ✗ 与修复建议的显示。 */
const doctor = {
  checks: [
    { name: 'node', ok: true, detail: 'v24.15.0', fix: '' },
    { name: 'python', ok: true, detail: 'Python 3.14.2', fix: '' },
    { name: 'ffmpeg', ok: true, detail: 'ffmpeg version N-113753-ga3f69cdec7-20240221', fix: '' },
    {
      name: 'chromium',
      ok: true,
      detail: 'E:\\DevCaches\\playwright（chromium-1243）',
      fix: '',
    },
    {
      name: '项目盘余量',
      ok: false,
      detail: '8.4 GB 可用（低于 20 GB 安全线）',
      fix: '清理 E:\\DevCaches\\playwright 里的旧浏览器版本，或把项目根换到更大的盘',
    },
  ],
}

// ── 导出 ───────────────────────────────────────────────────────────────────

export const mock = {
  defaults: {
    episode: 'EP.08',
    projectsRoot: PROJECTS_ROOT,
  },
  settings,
  // Project.list 按 createdAt 倒序，这里保持同样顺序。
  projects: [briefOf(ep07), briefOf(ep06), briefOf(ep05)],
  details: {
    [ep06.slug]: { project: ep06, history: ep06History },
    [ep05.slug]: { project: ep05, history: ep05History },
    [ep07.slug]: { project: ep07, history: ep07History },
  },
  doctor,
  // api.js 给没有 detail 的项目补建阶段时用（形状同 core 的 STAGES 子集）。
  stageDefs: STAGE_DEFS,
}

export const STAGES = STAGE_DEFS
export const STATE_LABELS = STATE_LABEL

export default mock
