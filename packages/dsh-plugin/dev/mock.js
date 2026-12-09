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

/**
 * 模板段落元数据（同 GET /template 的返回，顺序与中文段名照 core.template-scenes 的兜底表）。
 * 演示环境不读 TEMPLATE/src/index.html，直接写死这 13 段（与真模板 renderAt() 的调用顺序一致）。
 */
const TEMPLATE_SRC = 'E:\\AII-DeepSeek-Harness\\DS-Pose-Video-Worker\\workbench\\TEMPLATE\\src'
const TEMPLATE_SCENES = Object.freeze([
  { key: 'hook', name: '开头钩子', fn: 'sceneHook' },
  { key: 'load', name: '为什么重要', fn: 'sceneLoad' },
  { key: 'gap', name: '问题缺口', fn: 'sceneGap' },
  { key: 'kit', name: '场地与器械', fn: 'sceneKit' },
  { key: 'setup', name: '准备姿势', fn: 'sceneSetup' },
  { key: 'ex1', name: '动作一', fn: 'sceneEx' },
  { key: 'ex2', name: '动作二', fn: 'sceneEx' },
  { key: 'ex3', name: '动作三', fn: 'sceneEx' },
  { key: 'dose', name: '节奏与剂量', fn: 'sceneDose' },
  { key: 'broom', name: '替代器械', fn: 'sceneBroom' },
  { key: 'app', name: 'App 演示', fn: 'sceneApp' },
  { key: 'outro', name: '收尾', fn: 'sceneOutro' },
  { key: 'tag', name: '片尾', fn: 'sceneTag' },
])
const TEMPLATE_INFO = Object.freeze({
  src: TEMPLATE_SRC,
  keys: TEMPLATE_SCENES.map((scene) => scene.key),
  scenes: TEMPLATE_SCENES,
})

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
      // 同 Host detail：每个阶段都带 stale（默认没过期）；过期演示态在文件末尾统一打补丁。
      stale: { stale: false },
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
    // 全部过期阶段（Host 的 project.stale 同形）：没演示开关时为空对象。
    stale: {},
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
      note: '284 字 · 估 71.2 s · 12 句 · 3 个示范动作',
      updatedAtLabel: '2026-12-07 10:20',
    },
    storyboard: {
      state: 'done',
      version: 'v002',
      note: '12 行 · 总长 67.7 s · 三个手腕动作（内旋 / 外旋 / 前压抬起）',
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
      state: 'needs_review',
      version: 'v014',
      note: '规格 9 项全过；6 帧拼图已出；等开哥点「成片通过」',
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

// ── W3：文案 / 分镜 / 模型（形状对齐 docs/UI-CONTRACT.md「W3 新增契约」）────

/**
 * 文案规则：与 `packages/core/src/stages/copy-check.js` 逐条对齐（禁词表 / 警告表 / 计字 / 时长）。
 * mock 里也照算一遍，好处是每句字数、总指标、问题清单都不是写死的数字，改文案后界面仍自洽。
 */
const COPY_OPTIONS = Object.freeze({
  cps: 5,
  maxSec: 90,
  tag: 3,
  maxChars: 410,
  pause: 0.35,
  maxLineChars: 45,
  demoSec: 2.5,
})

const BANNED_WORDS = Object.freeze([
  '医疗', '医学', '治疗', '疗效', '治愈', '根治', '康复', '复健', '理疗', '缓解', '止痛', '镇痛', '消炎',
  '防伤', '预防受伤', '防止受伤', '避免受伤', '预防损伤', '修复损伤', '诊断', '处方', '药物', '保证有效', '包治',
])

const STYLE_WARNINGS = Object.freeze({
  横叉: 'bboy 语境说「开胯」，不说横叉/一字马',
  一字马: 'bboy 语境说「开胯」，不说横叉/一字马',
  研究表明: '研究/引用段最先删；保留时必须有出处且数字核实',
  据统计: '同上：数字必须有出处',
  众所周知: '套话，删',
  值得注意的是: '书面腔，删或改口语',
  总而言之: '书面腔，删',
  综上: '书面腔，删',
  进化: '夸张修辞，确认开哥是否接受',
  秒懂: '营销腔',
  拉满: '营销腔',
  吃饱: '比喻含糊，能直说就直说',
  叫醒: '比喻含糊，能直说就直说',
  往左: '动作名必须用标准名；往左/往右/往前只当方向提示',
  往右: '同上',
  '——': '破折号读出来不自然，改逗号或拆句',
  '！': '感叹号多了显得喊，确认',
})

/** 计字：汉字 1、拉丁词/数字串 1，标点与 `|` `^` 不计（与 core 完全一致）。 */
function countCopyChars(text) {
  const cleaned = String(text ?? '').replace(/[|^]/g, '')
  const han = (cleaned.match(/[\u4e00-\u9fff]/g) ?? []).length
  const latin = (cleaned.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+(?:\.\d+)?/g) ?? []).length
  return han + latin
}

function round1(value) {
  return Math.round(value * 10) / 10
}

function clone(value) {
  if (value === undefined) return undefined
  if (typeof structuredClone === 'function') return structuredClone(value)
  return JSON.parse(JSON.stringify(value))
}

/** 规整行：补 key、silent 只留正数（同 core.normalizeLines）。 */
function normalizeCopyLines(raw) {
  if (!Array.isArray(raw)) return []
  return raw.map((item, index) => {
    const source = item && typeof item === 'object' ? item : { text: item }
    const key = typeof source.key === 'string' && source.key.trim() !== '' ? source.key.trim() : `L${index + 1}`
    return {
      key,
      text: typeof source.text === 'string' ? source.text : '',
      silent: typeof source.silent === 'number' && source.silent > 0 ? source.silent : null,
    }
  })
}

/**
 * 实时分析：返回 { rows, metrics, problems }。
 * metrics / problems 的字段名以 core.analyzeCopy 的实际返回为准。
 */
export function analyzeMockCopy(rawLines) {
  const lines = normalizeCopyLines(rawLines)
  const rows = []
  const problems = []
  let failed = false
  let totalChars = 0
  let spokenSeconds = 0
  let spokenLines = 0
  let silentLines = 0

  for (const line of lines) {
    if (line.silent) {
      silentLines += 1
      rows.push({ key: line.key, chars: 0, seconds: line.silent, problems: [], silent: line.silent })
      continue
    }
    const chars = countCopyChars(line.text)
    const seconds = chars / COPY_OPTIONS.cps
    totalChars += chars
    spokenLines += 1
    spokenSeconds += seconds
    const found = []
    for (const word of BANNED_WORDS) {
      if (line.text.includes(word)) {
        found.push(`禁词「${word}」`)
        failed = true
      }
    }
    for (const [word, why] of Object.entries(STYLE_WARNINGS)) {
      if (line.text.includes(word)) found.push(`注意「${word}」：${why}`)
    }
    if (/\d/.test(line.text)) found.push('含数字：确认有出处且核实过')
    if (chars > COPY_OPTIONS.maxLineChars) {
      found.push(`单句 ${chars} 字偏长（>${COPY_OPTIONS.maxLineChars}），听感容易绕，考虑拆句`)
    }
    rows.push({ key: line.key, chars, seconds, problems: found, silent: null })
    for (const message of found) {
      if (message.includes('禁词')) problems.push({ key: line.key, level: 'error', code: 'banned', message })
      else if (message.includes('含数字')) problems.push({ key: line.key, level: 'warn', code: 'number', message })
      else if (message.includes('偏长')) problems.push({ key: line.key, level: 'warn', code: 'long-line', message })
      else problems.push({ key: line.key, level: 'warn', code: 'style', message })
    }
  }

  const demoActions = lines.filter((line) => /^(ex|demo)[-_]?\d*/i.test(line.key)).length
  const estimatedSeconds =
    spokenSeconds + spokenLines * COPY_OPTIONS.pause + COPY_OPTIONS.tag + demoActions * COPY_OPTIONS.demoSec
  if (totalChars > COPY_OPTIONS.maxChars) failed = true
  if (estimatedSeconds > COPY_OPTIONS.maxSec) failed = true

  const metrics = {
    chars: totalChars,
    lines: spokenLines,
    silentLines,
    spokenSeconds: round1(spokenSeconds),
    demoActions,
    demoSec: COPY_OPTIONS.demoSec,
    estimatedSeconds: round1(estimatedSeconds),
    maxSec: COPY_OPTIONS.maxSec,
    maxChars: COPY_OPTIONS.maxChars,
    ok: !failed,
    overChars: Math.max(0, totalChars - COPY_OPTIONS.maxChars),
    overSeconds: round1(Math.max(0, estimatedSeconds - COPY_OPTIONS.maxSec)),
  }
  return { rows, metrics, problems }
}

const CN_NUM = Object.freeze(['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'])

/**
 * 段名序列：与 core/chat.js 的 sectionNamesFor 逐字一致（**保序连续切分**，不按 key 跨位归组）。
 *  - 第一句 = 开场钩子；
 *  - tag/end/outro/close/ending 或最后一句 = 结尾；
 *  - ex1/ex2/… 开一个「动作一/二/…」段，后面的普通句延续到下一个段头为止；
 *  - 其余句沿用当前段名。
 * @param {{id: string}[]} items
 * @returns {string[]}
 */
export function sectionNamesFor(items) {
  const list = Array.isArray(items) ? items : []
  let current = '开场钩子'
  return list.map((item, index) => {
    const key = String(item?.id ?? '').toLowerCase()
    if (index === 0) return (current = '开场钩子')
    if (index === list.length - 1 || /^(tag|end|outro|close|ending)/.test(key)) return (current = '结尾')
    const action = /^ex(\d+)/.exec(key)
    if (action) current = `动作${CN_NUM[Number(action[1]) - 1] || action[1]}`
    return current
  })
}

/**
 * 段分组：与 core/chat.js 的 buildSections 同口径——相邻同段名合并成一段，
 * 只有一段时返回空数组（界面按「全稿」一段展示）。
 * @param {{id: string, seconds?: number}[]} items
 */
export function buildCopySections(items) {
  const list = Array.isArray(items) ? items : []
  const names = sectionNamesFor(list)
  const out = []
  for (let index = 0; index < list.length; index += 1) {
    const name = names[index]
    const last = out[out.length - 1]
    if (last && last.name === name) {
      last.ids.push(list[index].id)
      last.seconds = round1(last.seconds + Number(list[index].seconds || 0))
    } else {
      out.push({ name, ids: [list[index].id], seconds: round1(Number(list[index].seconds || 0)) })
    }
  }
  return out.length > 1 ? out : []
}

/**
 * 口播稿 refs 的「检查口径」补充字段（core.checkCopy + core.chat.scriptRefs 的 mock 版）：
 *  - 每句：seconds（字数/5，服务端口径，不含停顿）、chars、problems、section（段名）；
 *  - sections：保序连续切分的段分组（段名 / 句 key / 段估时），只有一段时为空；
 *  - metrics：总估时（口播 + 每句 0.35 停顿 + Tag 3s + 示范动作 2.5s/个）、上限 90s、字数、pause 等。
 * `|` `^` 不计字数（同 core.countChars：汉字按字、拉丁/数字串各计 1、标点不计）。
 *
 * @param {{key: string, text: string, silent?: number|null}[]} rawLines
 */
export function copyRefExtras(rawLines) {
  const analysis = analyzeMockCopy(rawLines)
  const rows = analysis.rows.map((row) => ({
    id: row.key,
    seconds: round1(Number(row.seconds || 0)),
    chars: row.chars,
    problems: row.problems,
  }))
  const names = sectionNamesFor(rows)
  const items = rows.map((row, index) => ({ ...row, section: names[index] }))
  const sections = buildCopySections(items)
  const metrics = {
    chars: analysis.metrics.chars,
    lines: analysis.metrics.lines,
    estimatedSeconds: analysis.metrics.estimatedSeconds,
    spokenSeconds: analysis.metrics.spokenSeconds,
    demoActions: analysis.metrics.demoActions,
    maxSec: analysis.metrics.maxSec,
    maxChars: analysis.metrics.maxChars,
    overChars: analysis.metrics.overChars,
    overSeconds: analysis.metrics.overSeconds,
    cps: COPY_OPTIONS.cps,
    pause: COPY_OPTIONS.pause,
    demoSec: COPY_OPTIONS.demoSec,
  }
  return { items, sections, metrics }
}

/** 逐句对比（同 core.diffCopyVersions 的 key 对齐规则）。 */
export function diffMockCopy(fromRaw, toRaw) {
  const from = normalizeCopyLines(fromRaw)
  const to = normalizeCopyLines(toRaw)
  const fromMap = new Map(from.map((line) => [line.key, line.text]))
  const toMap = new Map(to.map((line) => [line.key, line.text]))
  const keys = to.map((line) => line.key)
  for (const line of from) if (!toMap.has(line.key)) keys.push(line.key)
  const rows = keys.map((key) => {
    const before = fromMap.has(key) ? fromMap.get(key) : null
    const after = toMap.has(key) ? toMap.get(key) : null
    let change = 'same'
    if (before === null && after !== null) change = 'added'
    else if (before !== null && after === null) change = 'removed'
    else if (before !== after) change = 'changed'
    return { key, from: before, to: after, change }
  })
  const summary = {
    total: rows.length,
    changed: rows.filter((row) => row.change === 'changed').length,
    added: rows.filter((row) => row.change === 'added').length,
    removed: rows.filter((row) => row.change === 'removed').length,
    same: rows.filter((row) => row.change === 'same').length,
  }
  return { rows, summary }
}

/** EP.05「手腕」的 v004：12 句真实口播（含 1 句静音、3 个示范动作 key）。 */
const EP05_COPY_V4 = [
  { key: 'L1', text: '手腕一撑地就咔咔响，很多人第一反应是「我是不是废了」，先别自己吓自己。' },
  { key: 'L2', text: '先别慌，多数时候不是关节坏了，是支撑角度不对、前臂没锁住，压力全压在了手腕上。' },
  { key: 'L3', text: '我是开哥，跳了十年 breaking，手腕这个位置的坑，我踩过太多次。' },
  { key: 'L4', text: '今天三个动作，把支撑练稳——内旋、外旋、前压抬起。' },
  { key: 'ex1', text: '第一个，内旋压腕。手掌撑地，前臂固定，慢慢把重心压到拇指根部。' },
  { key: 'L5', text: '做 10 次，每次停 2 秒，手腕内侧有拉伸感就对了，别压到疼。' },
  { key: 'ex2', text: '第二个，外旋。手背贴地，肘伸直，肩慢慢往前送。' },
  { key: 'pause1', text: '（示范：外旋，镜头特写小臂外侧发力）', silent: 4 },
  { key: 'ex3', text: '第三个，前压抬起。跪坐，手背贴地，指尖朝前，用体重慢慢压。' },
  { key: 'L6', text: '这三个动作，预防受伤的效果比单纯拉伸好。' },
  { key: 'L7', text: '研究表明，练两周就能改善，每天 5 分钟就够，别一次练太狠。' },
  {
    key: 'L8',
    text: '如果你已经在做 powermove，手腕支撑的时间会更长，这个动作能帮你在换手撑地的时候少走弯路，也顺便练到前臂耐力。',
  },
]

const EP05_COPY_V3 = [
  ...EP05_COPY_V4.filter((line) => line.key !== 'L8').map((line) =>
    line.key === 'L1' ? { ...line, text: '手腕一撑地就响，好多人以为自己废了。' } : { ...line },
  ),
  { key: 'L9', text: '总之，先练稳，再上难度。' },
]

const EP05_COPY_V2 = EP05_COPY_V3.map((line) => {
  if (line.key === 'L2') return { ...line, text: '先别慌，多数时候不是关节坏了，是手腕在代偿。' }
  if (line.key === 'L5') return { ...line, text: '做 8 次，每次停 3 秒，手腕内侧有拉伸感就对了。' }
  return { ...line }
})

const EP05_COPY_V1 = EP05_COPY_V2.slice(0, 8)

const EP05_COPY_LABELS = {
  v001: '2026-12-07 21:40',
  v002: '2026-12-07 22:31',
  v003: '2026-12-07 23:58',
  v004: '2026-12-08 00:10',
}

const EP05_COPY_NOTES = {
  v001: '初稿：只写了钩子和动作预告',
  v002: '首版完整结构：钩子 → 三动作 → 数据 → 收尾',
  v003: '按开哥退回意见改：第二句口语化、钩子直说',
  v004: '开哥：钩子直接说手腕响；片尾补跟练入口',
}

/** 由历史版本表生成一个项目入口（doc 用分析结果现算，不写死数字）。 */
function makeCopyEntry({ history, labels = {}, notes = {} }) {
  const ids = Object.keys(history).sort()
  const entry = { doc: null, versions: [], history, labels, notes }
  entry.versions = ids
    .slice()
    .reverse()
    .map((id) => {
      const analysis = analyzeMockCopy(history[id])
      return {
        id,
        current: id === ids[ids.length - 1],
        createdAtLabel: labels[id] ?? '',
        chars: analysis.metrics.chars,
        lines: analysis.metrics.lines,
        ok: analysis.metrics.ok,
        note: notes[id] ?? '',
      }
    })
  entry.doc = makeCopyDoc(entry, ids[ids.length - 1] ?? null)
  return entry
}

function makeCopyDoc(entry, version) {
  const analysis = analyzeMockCopy(entry.history[version] ?? [])
  return {
    version,
    lines: clone(entry.history[version] ?? []),
    metrics: analysis.metrics,
    problems: analysis.problems,
    updatedAtLabel: entry.labels[version] ?? '',
  }
}

/** EP.06 的文案：同 12 句但把禁词那句改干净（看板备注里是「禁词 0」）。 */
const EP06_COPY_V4 = EP05_COPY_V4.map((line) =>
  line.key === 'L6' ? { ...line, text: '这三个动作，能让撑地更稳，比单纯拉伸管用。' } : { ...line },
)
const EP06_COPY_V3 = EP06_COPY_V4.map((line) =>
  line.key === 'L8' ? { ...line, text: '如果你已经在做 powermove，这个动作能帮你换手撑地时少走弯路。' } : { ...line },
)

const ep05Copy = makeCopyEntry({
  history: { v001: EP05_COPY_V1, v002: EP05_COPY_V2, v003: EP05_COPY_V3, v004: EP05_COPY_V4 },
  labels: EP05_COPY_LABELS,
  notes: EP05_COPY_NOTES,
})

const ep06Copy = makeCopyEntry({
  history: { v003: EP06_COPY_V3, v004: EP06_COPY_V4 },
  labels: { v003: '2026-12-07 23:20', v004: '2026-12-07 23:59' },
  notes: { v003: '第二版：去掉禁词、钩子缩短', v004: '定稿：327 字 · 估 72.4 s · 禁词 0' },
})

const emptyCopy = makeCopyEntry({ history: {} })

const copy = {
  [ep05.slug]: ep05Copy,
  [ep06.slug]: ep06Copy,
  [ep07.slug]: emptyCopy,
}

/** 版本对比示例：v003 → v004（changed / added / removed 各至少一条）。 */
const copyDiff = {
  from: 'v003',
  to: 'v004',
  ...diffMockCopy(ep05Copy.history.v003, ep05Copy.history.v004),
}

/**
 * 分镜表：12 行，其中第 3、第 10 行素材为空（缺素材）。
 * 时长按真实节奏给，总长 67.7 s，配 90 s 预算还有余量。
 */
const EP05_STORYBOARD_V2 = [
  { scene: '开场钩子', copy: '手腕一撑地就咔咔响，很多人第一反应是「我是不是废了」。', picture: '手腕撑地特写，关节轻响的动画波纹', asset: 'scene-hook', seconds: 4.2 },
  { scene: '常见误区', copy: '先别慌，多数时候不是关节坏了，是支撑角度不对。', picture: '骨骼示意图，标注「不是关节问题」', asset: 'scene-myth', seconds: 6.5 },
  { scene: '自我介绍', copy: '我是开哥，跳了十年 breaking，手腕的坑我踩过太多次。', picture: '开哥出镜，训练馆背景', asset: '', seconds: 3.5 },
  { scene: '三动作预告', copy: '今天三个动作，把支撑练稳。', picture: '三个动作缩略图依次点亮成九宫格', asset: 'scene-intro', seconds: 5 },
  { scene: '动作一 内旋', copy: '第一个，内旋压腕。手掌撑地，前臂固定，慢慢把重心压到拇指根部。', picture: '内旋压腕示范，侧面机位，手腕角度高亮', asset: 'clip-pronation', seconds: 8 },
  { scene: '次数提示', copy: '做 10 次，每次停 2 秒。', picture: '数字字卡：10 次 × 2 秒', asset: 'card-reps-1', seconds: 4 },
  { scene: '动作二 外旋', copy: '第二个，外旋。手背贴地，肘伸直，肩慢慢往前送。', picture: '外旋示范，顶视角，手背贴地', asset: 'clip-supination', seconds: 8 },
  { scene: '静音示范', copy: '', picture: '小臂外侧慢镜头特写，无口播只留动作声', asset: 'clip-forearm-close', seconds: 4 },
  { scene: 'tag', copy: '', picture: '片尾 Tag 卡：打开 App 跟着练', asset: 'tag-card', seconds: 2.4 },
  { scene: '动作三 前压', copy: '第三个，前压抬起。跪坐，手背贴地，指尖朝前，用体重慢慢压。', picture: '前压抬起示范，正面机位', asset: 'clip-extensor', seconds: 8.5 },
  { scene: '错误示范', copy: '塌腕、耸肩，这两个错最容易把压力全压在关节上。', picture: '错误姿势对比，红色叉号标注塌腕与耸肩', asset: '', seconds: 5 },
  { scene: '进度对比', copy: '研究表明，练两周就能改善。', picture: '两周前后对比：各 3 秒支撑画面并排', asset: 'clip-progress', seconds: 6 },
  { scene: '收尾', copy: '片尾「手腕训练助手」有跟练版。', picture: '片尾 App 卡片 + 跟练入口二维码', asset: 'card-cta', seconds: 5 },
]

const EP05_STORYBOARD_V1 = EP05_STORYBOARD_V2.slice(0, 10).map((row, index) =>
  index === 5 ? { ...row, asset: '', seconds: 3.5 } : { ...row },
)

/** 汇总（缺素材行号与总时长都按 core.analyzeStoryboard 的口径算）。 */
function makeStoryboardEntry({ history, labels = {}, notes = {} }) {
  const ids = Object.keys(history).sort()
  const entry = { doc: null, versions: [], history, labels, notes }
  entry.versions = ids
    .slice()
    .reverse()
    .map((id) => {
      const analysis = analyzeMockStoryboard(history[id])
      return {
        id,
        current: id === ids[ids.length - 1],
        createdAtLabel: labels[id] ?? '',
        rows: analysis.rows.length,
        seconds: analysis.totalSeconds,
        missing: analysis.missingAssets.length,
        note: notes[id] ?? '',
      }
    })
  entry.doc = makeStoryboardDoc(entry, ids[ids.length - 1] ?? null)
  return entry
}

function analyzeMockStoryboard(rawRows) {
  const rows = (Array.isArray(rawRows) ? rawRows : []).map((row, index) => ({
    index: index + 1,
    scene: String(row?.scene ?? '').trim(),
    copy: String(row?.copy ?? '').trim(),
    picture: String(row?.picture ?? '').trim(),
    asset: String(row?.asset ?? '').trim(),
    seconds: Number.isFinite(Number(row?.seconds)) && Number(row?.seconds) > 0 ? Math.round(Number(row.seconds) * 100) / 100 : 0,
  }))
  const missingAssets = rows
    .filter((row) => row.asset === '')
    .map((row) => `第 ${row.index} 行（${row.scene || '未命名'}）`)
  const totalSeconds = Math.round(rows.reduce((sum, row) => sum + row.seconds, 0) * 100) / 100
  return { rows, missingAssets, totalSeconds }
}

function makeStoryboardDoc(entry, version) {
  const analysis = analyzeMockStoryboard(entry.history[version] ?? [])
  return {
    version,
    rows: clone(analysis.rows),
    missingAssets: [...analysis.missingAssets],
    totalSeconds: analysis.totalSeconds,
    updatedAtLabel: entry.labels[version] ?? '',
  }
}

const ep05Storyboard = makeStoryboardEntry({
  history: { v001: EP05_STORYBOARD_V1, v002: EP05_STORYBOARD_V2 },
  labels: { v001: '2026-12-07 11:02', v002: '2026-12-07 11:40' },
  notes: { v001: '初版：10 行，动作三还没拆', v002: '补错误示范与进度对比，12 行' },
})

const ep06Storyboard = makeStoryboardEntry({
  history: { v002: EP05_STORYBOARD_V2 },
  labels: { v002: '2026-12-07 23:40' },
  notes: { v002: '12 行 · 3 个动作场景' },
})

const emptyStoryboard = makeStoryboardEntry({ history: {} })

const storyboard = {
  [ep05.slug]: ep05Storyboard,
  [ep06.slug]: ep06Storyboard,
  [ep07.slug]: emptyStoryboard,
}

/** 模型动作：与 host/service.js 的 MODEL_ACTIONS 一致（id 不能改）。 */
const MODEL_ACTIONS = [
  { id: 'write-copy', label: '写文案', description: '按选题三件套写一版口播（草稿，不自动保存）' },
  { id: 'review-copy', label: '审文案', description: '逐句挑问题，不重写整篇' },
  { id: 'storyboard', label: '写分镜表', description: '把定稿口播拆成分镜素材表' },
  { id: 'asset-spec', label: '写素材单', description: '把需新做的素材写成派单' },
]

/**
 * UI v2 对话坞的动作（P2）：动作条按阶段过滤后，每颗按钮一个 id。
 * 这些 id 只在本坞里用（不发给 Host：`/chat/ai` 只收 stage/requirement/selected），
 * 但 mock 的 `mockChatModel` 会校验 action 在 `model.actions` 里，所以这里并进可用动作表；
 * 前 4 条仍是与 host 一致的那一组，改 id 会破坏真机 parity。
 */
const CHAT_DOCK_ACTIONS = [
  { id: 'topic-card', label: '给我一张选题卡', description: '按题目出一张选题卡（人点「定题」才过关卡）' },
  { id: 'topic-audience', label: '聊聊受众', description: '聊受众 / 钩子 / 论点，先不落盘' },
  { id: 'keyframe', label: '看关键帧', description: '逐镜看关键帧 / 样帧，要改就只改被引用那一镜' },
  { id: 'produce-status', label: '看出片进度', description: '后段 8 步跑到哪一步、哪一步失败' },
  { id: 'produce-qc', label: '看 QC 摘要', description: '成片质检摘要与失败项，不改上游' },
]

/** GET /model 的可用动作：4 个宿主动作 + 5 个对话坞动作（mock 里都要能用）。 */
const MOCK_MODEL_ACTIONS = [...MODEL_ACTIONS, ...CHAT_DOCK_ACTIONS]

/** 可用态：预览默认用它。 */
const modelAvailable = {
  available: true,
  provider: 'dsh',
  model: 'deepseek-v4.1-flash',
  reason: '',
  actions: MOCK_MODEL_ACTIONS.map((item) => ({ ...item })),
}

/** 不可用态：`preview.html?model=off` 时切到这一套，用来验证禁用态。 */
const modelUnavailable = {
  available: false,
  provider: null,
  model: null,
  reason: '没有可用的模型：宿主 DSH 没挂模型供应商，或会话里还没配置模型。',
  actions: MOCK_MODEL_ACTIONS.map((item) => ({ ...item })),
}

const wantsUnavailableModel = (() => {
  if (typeof window === 'undefined' || !window.location) return false
  try {
    return new URLSearchParams(window.location.search).get('model') === 'off'
  } catch {
    return false
  }
})()

const model = wantsUnavailableModel ? modelUnavailable : modelAvailable

// ── W4 mock 数据（配音 / 时间线 / 素材 / 队列）────────────────────────────
//
// 形状对齐 docs/UI-CONTRACT.md §5 与 host/service.js 的映射结果：
//  - voice[slug]    = { doc: VoiceDoc, plan: VoicePlan }
//  - timeline[slug] = { doc: TimelineDoc }
//  - assets[slug]   = AssetsDoc
//  - queue          = { summary, jobs: JobView[] }（最新在前）
// 数据照 EP.05 手腕那一期写：13 句（1 句静音、2 句待重配）、13 段时间线（2 条 issues）、
// 6 个素材（缺 2 个）、1 个 running 的配音任务。

const VOICE_VERSION = 'v003'
const TIMELINE_VERSION = 'v003'
const VOICE_PAUSE_SEC = 0.35

function round3(value) {
  return Math.round(value * 1000) / 1000
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

/** 与 host 的 /media 路由同形：rel 必须整体 URL 编码（里面有 `/`）。 */
function mockMedia(project, rel) {
  return `/video-workbench/media?project=${encodeURIComponent(project)}&rel=${encodeURIComponent(rel)}`
}

/**
 * 13 句配音源数据。`duration` 是上一次配音量到的时长；
 * `ready:false` 的两句是改过文案、需要重配的（VoiceDoc 里 durationSeconds 给 null，
 * 和 core.planVoice 的口径一致），`silent` 的那句只占时长、不合成音频。
 */
const EP05_VOICE_SOURCE = [
  { key: 'hook', text: '手腕一撑地就咔咔响，很多人第一反应是「我是不是废了」。', duration: 4.82 },
  { key: 'load', text: '先别慌，多数时候不是关节坏了，是支撑角度不对、前臂没锁住。', duration: 5.46 },
  { key: 'gap', text: '我是开哥，跳了十年 breaking，手腕这个位置的坑，我踩过太多次。', duration: 5.11 },
  { key: 'kit', text: '今天三个动作，把支撑练稳——内旋、外旋、前压抬起。', duration: 4.28 },
  { key: 'ex1', text: '第一个，内旋压腕。手掌撑地，前臂固定，慢慢把重心压到拇指根部。', duration: 6.34 },
  { key: 'dose', text: '做 10 次，每次停 2 秒，手腕内侧有拉伸感就对了，别压到疼。', duration: 5.02 },
  { key: 'ex2', text: '第二个，外旋。手背贴地，肘伸直，肩慢慢往前送。', duration: 4.66 },
  { key: 'demo', text: '（示范：外旋，镜头特写小臂外侧发力）', silent: 2.6 },
  { key: 'ex3', text: '第三个，前压抬起。跪坐，手背贴地，指尖朝前，用体重慢慢压。', duration: 5.88 },
  { key: 'rev', text: '这三个动作，能让撑地更稳，比单纯拉伸管用。', duration: 4.55, ready: false },
  { key: 'myth', text: '研究表明，练两周就能改善，每天 5 分钟就够，别一次练太狠。', duration: 6.12 },
  { key: 'mistake', text: '塌腕、耸肩，这两个错最容易把压力全压在关节上。', duration: 4.44 },
  { key: 'cta', text: '练完记得放松，片尾「手腕训练助手」有跟练版。', duration: 4.95, ready: false },
]

/** 每个 key 对应的画面与素材（时间线段用它；mistake 故意没素材、cta 故意没对齐分镜）。 */
const EP05_SCENE_META = {
  hook: { picture: '手腕撑地特写 + 关节轻响的波纹', asset: 'scene-hook' },
  load: { picture: '前臂锁住慢放，红圈跟撑地手腕', asset: 'clip-pronation' },
  gap: { picture: '骨骼示意图，标注「不是关节问题」', asset: 'scene-myth' },
  kit: { picture: '三个动作缩略图依次点亮成九宫格', asset: 'scene-intro' },
  ex1: { picture: '内旋压腕，侧面机位，手腕角度高亮', asset: 'clip-pronation' },
  dose: { picture: '数字字卡：10 次 × 2 秒', asset: 'card-reps-1' },
  ex2: { picture: '外旋顶视角，手背贴地', asset: 'clip-supination' },
  demo: { picture: '小臂外侧慢镜头，只留动作声', asset: 'clip-forearm-close' },
  ex3: { picture: '前压抬起，正面机位', asset: 'clip-extensor' },
  rev: { picture: '两周前后对比各 3 秒并排', asset: 'clip-progress' },
  myth: { picture: '两周数据字卡 + 每日 5 分钟提示', asset: 'card-data' },
  mistake: { picture: '错误姿势红叉对比（塌腕 / 耸肩）', asset: '' },
  cta: { picture: '片尾 App 卡片 + 跟练入口二维码', asset: 'card-cta', unmapped: true },
}

/**
 * 造 160 个 0..1 的峰值，形状像人声：句首起音、句尾收声、中间按音节起伏。
 * 用确定性伪随机（同一个 key 每次画出来一样），截图不会抖。
 */
function makePeaks(seedText, count = 160) {
  const seed = String(seedText ?? '')
  let hash = 2166136261
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619) >>> 0
  }
  let state = hash || 1
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const peaks = []
  for (let bucket = 0; bucket < count; bucket += 1) {
    const ratio = bucket / Math.max(1, count - 1)
    const attack = Math.min(1, ratio / 0.05)
    const release = Math.min(1, (1 - ratio) / 0.09)
    const syllables = 0.52 + 0.48 * Math.abs(Math.sin(ratio * Math.PI * 7.3 + random() * 0.9))
    const wobble = 0.78 + random() * 0.22
    const value = Math.max(0.035, Math.min(1, attack * release * syllables * wobble))
    peaks.push(Math.round(value * 1000) / 1000)
  }
  return peaks
}

/** VoiceLine[]（fileName 的 `NN-key.wav` 规律与 core.planVoice 完全一致）。 */
function makeVoiceLines(project, version, source) {
  return source.map((line, index) => {
    const fileName = `${pad2(index + 1)}-${line.key}.wav`
    const silent = typeof line.silent === 'number' && line.silent > 0 ? line.silent : null
    const ready = line.ready !== false && !silent
    return {
      index: index + 1,
      key: line.key,
      text: line.text,
      silent,
      durationSeconds: silent ?? (ready ? line.duration : null),
      fileExists: ready,
      status: silent ? 'silent' : ready ? 'ready' : 'pending',
      needRender: !silent && !ready,
      url: ready ? mockMedia(project, `stages/voice/${version}/voice/zh/${fileName}`) : null,
    }
  })
}

/** VoiceDoc：totalSeconds / pending / complete 都按行现算，不写死数字。 */
function makeVoiceDoc(lines, version, updatedAtLabel) {
  const totalSeconds = round3(lines.reduce((sum, line) => sum + (line.durationSeconds ?? 0), 0))
  return {
    version,
    voice: 'zh-CN-YunjianNeural',
    rate: '+6%',
    pitch: '-2Hz',
    complete: lines.every((line) => line.silent || line.status === 'ready'),
    totalSeconds,
    updatedAtLabel,
    lines,
    pending: lines.filter((line) => line.needRender).length,
  }
}

/** VoicePlan：与 core.planVoice 同形（todo 里带 key，服务端可忽略 keys）。 */
function makeVoicePlan(doc) {
  return {
    lang: 'zh',
    voice: doc.voice,
    rate: doc.rate,
    pitch: doc.pitch,
    lines: doc.lines.map((line) => ({
      index: line.index,
      key: line.key,
      text: line.text,
      silent: line.silent,
      fileName: `${pad2(line.index)}-${line.key}.wav`,
      needRender: line.needRender,
      durationSeconds: line.durationSeconds,
      status: line.status,
    })),
    todo: doc.lines.filter((line) => line.needRender).map((line) => ({ key: line.key, index: line.index })),
    totalSeconds: doc.totalSeconds,
  }
}

const ep05VoiceLines = makeVoiceLines(ep05.slug, VOICE_VERSION, EP05_VOICE_SOURCE)
const ep05VoiceDoc = makeVoiceDoc(ep05VoiceLines, VOICE_VERSION, '2026-12-08 06:55')
const ep05VoicePlan = makeVoicePlan(ep05VoiceDoc)

/**
 * W8：`preview.html?voice=stale` 复现真实用户遇到的矛盾态——
 * 逐句全部 ready，但服务端 `pending` 还停在 2、`plan.todo` 也还留着 2 句。
 * 界面必须以逐句状态为准：只显示「全部已配」，不能同时出现「待配 2 / 还差 2 句」。
 */
const wantsStaleVoice = (() => {
  if (typeof window === 'undefined' || !window.location) return false
  try {
    return new URLSearchParams(window.location.search).get('voice') === 'stale'
  } catch {
    return false
  }
})()

const ep05VoiceDocUsed = wantsStaleVoice
  ? (() => {
      const lines = ep05VoiceDoc.lines.map((line, index) =>
        line.silent
          ? { ...line, status: 'silent', needRender: false }
          : {
              ...line,
              status: 'ready',
              needRender: false,
              fileExists: true,
              durationSeconds: line.durationSeconds ?? 5,
              url:
                line.url ??
                mockMedia(
                  ep05.slug,
                  `stages/voice/${VOICE_VERSION}/voice/zh/${pad2(index + 1)}-${line.key}.wav`,
                ),
            },
      )
      return {
        ...ep05VoiceDoc,
        lines,
        // 故意留一个过期的 pending：界面要用逐句状态把它纠正成 0。
        pending: 2,
        complete: true,
        updatedAtLabel: '2026-12-08 15:12',
      }
    })()
  : ep05VoiceDoc

const ep05VoicePlanUsed = wantsStaleVoice
  ? {
      ...makeVoicePlan(ep05VoiceDocUsed),
      todo: [
        { key: 'rev', index: 10 },
        { key: 'cta', index: 13 },
      ],
    }
  : ep05VoicePlan

/** 按配音排时间线（与 core.buildTimeline 同口径：句间留 pause，静音句用它自己的秒数）。 */
function buildTimelineScenes(source) {
  let cursor = 0
  return source.map((line, index) => {
    const silent = Boolean(line.silent)
    const duration = silent ? line.silent : line.duration
    const start = round3(cursor)
    const end = round3(start + duration)
    cursor = end + (silent ? 0 : VOICE_PAUSE_SEC)
    const meta = EP05_SCENE_META[line.key] ?? {}
    return {
      index: index + 1,
      key: line.key,
      start,
      end,
      duration: round3(duration),
      silent,
      text: line.text,
      picture: meta.picture ?? '',
      asset: meta.asset ?? '',
      status: meta.unmapped ? 'unmapped' : 'mapped',
      // 静音段没有音频文件，所以没有波形（界面上画灰斜纹）。
      peaks: silent ? [] : makePeaks(line.key, 160),
      audioPath: null,
    }
  })
}

/** 同 core.analyzeTimeline：重叠 / 零时长 / 缺素材 / 未对齐分镜。 */
export function analyzeMockTimeline(rawScenes) {
  const scenes = (Array.isArray(rawScenes) ? rawScenes : [])
    .slice()
    .sort((a, b) => a.start - b.start)
  const issues = []
  let previousEnd = 0
  for (const scene of scenes) {
    if (!(scene.end > scene.start)) {
      issues.push({ type: 'zero', at: round3(scene.start), message: `「${scene.key}」时长为 0` })
    }
    if (scene.start < previousEnd - 1e-6) {
      issues.push({
        type: 'overlap',
        at: round3(scene.start),
        message: `「${scene.key}」与前一段重叠 ${round3(previousEnd - scene.start)}s`,
      })
    }
    if (scene.asset === '') {
      issues.push({ type: 'missing-asset', at: round3(scene.start), message: `「${scene.key}」没有素材` })
    }
    if (scene.status === 'unmapped') {
      issues.push({ type: 'unmapped', at: round3(scene.start), message: `「${scene.key}」在分镜表里没有对应行` })
    }
    previousEnd = Math.max(previousEnd, scene.end)
  }
  return {
    issues,
    totalSeconds: round3(scenes.reduce((max, scene) => Math.max(max, scene.end), 0)),
    ok: issues.length === 0,
  }
}

const ep05TimelineScenes = buildTimelineScenes(EP05_VOICE_SOURCE)
const ep05TimelineAnalysis = analyzeMockTimeline(ep05TimelineScenes)
const ep05TimelineDoc = {
  version: TIMELINE_VERSION,
  fps: SPEC.fps,
  createdAtLabel: '2026-12-08 07:02',
  scenes: ep05TimelineScenes,
  issues: ep05TimelineAnalysis.issues,
  totalSeconds: ep05TimelineAnalysis.totalSeconds,
  ok: ep05TimelineAnalysis.ok,
}

/** 素材清单：6 个原生文件 + 缺 2 个（scene-myth / clip-progress），URL 与 host 同形。 */
const EP05_ASSET_ITEMS = [
  { id: 'clip-supination', file: 'clip-supination.mp4', rel: 'assets/clip-supination.mp4', kind: 'video', bytes: 3_842_112, modifiedAtLabel: '2026-12-07 09:42' },
  { id: 'clip-extensor', file: 'clip-extensor.mov', rel: 'assets/clip-extensor.mov', kind: 'video', bytes: 4_915_456, modifiedAtLabel: '2026-12-07 10:18' },
  { id: 'scene-hook', file: 'scene-hook.png', rel: 'assets/scene-hook.png', kind: 'image', bytes: 842_176, modifiedAtLabel: '2026-12-07 08:55' },
  { id: 'card-reps-1', file: 'card-reps-1.png', rel: 'assets/card-reps-1.png', kind: 'image', bytes: 128_512, modifiedAtLabel: '2026-12-07 09:03' },
  { id: 'clip-pronation', file: 'clip-pronation.wav', rel: 'media/clip-pronation.wav', kind: 'audio', bytes: 2_114_688, modifiedAtLabel: '2026-12-07 11:26' },
  { id: 'scene-intro', file: 'scene-intro.mp4', rel: 'assets/scene-intro.mp4', kind: 'video', bytes: 6_201_344, modifiedAtLabel: '2026-12-07 12:41' },
]

const ep05AssetsDoc = (() => {
  const items = EP05_ASSET_ITEMS.map((item) => ({
    ...item,
    url: mockMedia(ep05.slug, item.rel),
  }))
  const counts = { video: 0, image: 0, audio: 0 }
  for (const item of items) counts[item.kind] += 1
  const checks = [
    { key: 'hook', wanted: 'scene-hook', found: true },
    { key: 'load', wanted: 'clip-supination', found: true },
    { key: 'gap', wanted: 'scene-myth', found: false },
    { key: 'kit', wanted: 'scene-intro', found: true },
    { key: 'ex1', wanted: 'clip-pronation', found: true },
    { key: 'dose', wanted: 'card-reps-1', found: true },
    { key: 'ex3', wanted: 'clip-extensor', found: true },
    { key: 'rev', wanted: 'clip-progress', found: false },
  ]
  const missing = checks.filter((check) => !check.found).map((check) => check.wanted)
  return {
    items,
    counts,
    total: items.length,
    checks,
    missing,
    storyboardRows: EP05_STORYBOARD_V2.length,
    ok: missing.length === 0,
  }
})()

// ── W5 mock 数据（成片 / 混音 / 质检 / 版本历史 / 渲染队列）────────────────
//
// 形状对齐 docs/UI-CONTRACT.md §8 与 host/service.js 的映射结果：
//  - final[slug]    = { final: FinalDoc, mix: MixDoc, qc: QcDoc, qcAfterRun: QcDoc }
//  - versions[slug] = { stages: StageVersions[], history: HistoryEntry[] }
//  - queue          = { summary, jobs: JobView[] }（最新在前；成片页与配音页共用同一队列）
//
// 演示数据里没有真实 mp4/jpg：url 用「会静默失败」的 data URI 占位，
// 页面加载失败后显示「预览不可用」占位，不会往控制台丢 ERR_FILE_NOT_FOUND。

const MOCK_VIDEO_PLACEHOLDER = 'data:video/mp4;base64,'
const MOCK_IMAGE_PLACEHOLDER = 'data:image/png;base64,'
const EP05_FINAL_BASE = 'breaking-sci-ep05-zh-1080x1920-2026-12-08-08-25'

/** 21 项 QC 检查（id / 期望 / 实际照真机 ep05 的 out/check/*-qc.json 抄）。 */
const EP05_QC_CHECKS = [
  { id: 'video-width', label: '画面宽度', group: 'video', expected: '1080', actual: '1080', level: 'error' },
  { id: 'video-height', label: '画面高度', group: 'video', expected: '1920', actual: '1920', level: 'error' },
  { id: 'video-fps', label: '帧率', group: 'video', expected: '30 fps', actual: '30', level: 'error' },
  { id: 'video-codec', label: '视频编码', group: 'video', expected: 'h264', actual: 'h264', level: 'error' },
  { id: 'video-profile', label: 'H.264 profile', group: 'video', expected: 'High', actual: 'High', level: 'error' },
  { id: 'video-level', label: 'H.264 level', group: 'video', expected: '4.1', actual: '4.1', level: 'error' },
  { id: 'video-pixfmt', label: '像素格式', group: 'video', expected: 'yuv420p', actual: 'yuv420p', level: 'error' },
  { id: 'video-bframes', label: 'B 帧', group: 'video', expected: '0', actual: '0', level: 'error' },
  { id: 'video-colorspace', label: '色彩空间', group: 'video', expected: 'bt709', actual: 'bt709', level: 'warn' },
  { id: 'video-colorrange', label: '色彩范围', group: 'video', expected: 'tv', actual: 'tv', level: 'warn' },
  { id: 'audio-codec', label: '音频编码', group: 'audio', expected: 'aac', actual: 'aac', level: 'error' },
  { id: 'audio-samplerate', label: '音频采样率', group: 'audio', expected: '48000 Hz', actual: '48000', level: 'error' },
  { id: 'audio-bitrate', label: '音频码率', group: 'audio', expected: '≥ 160 kbps（目标 192）', actual: '172 kbps', level: 'warn' },
  { id: 'loudness', label: '整体响度 −14 LUFS（±1）', group: 'audio', expected: '−14 ±1 LUFS', actual: '-14.3 LUFS', level: 'error' },
  { id: 'true-peak', label: '真峰 ≤ −1.0 dBTP', group: 'audio', expected: '≤ −1.0 dBTP', actual: '-4.1 dBTP', level: 'error' },
  { id: 'duration-max', label: '总时长 ≤ 90 s', group: 'file', expected: '≤ 90s', actual: '77.17s', level: 'error' },
  { id: 'duration-timeline', label: '时长与时间线一致（±0.35s）', group: 'file', expected: '77.15s', actual: '77.17s', level: 'error' },
  { id: 'frames-fps', label: '帧数 ≈ 时长 × 帧率', group: 'file', expected: '2315 帧', actual: '2315 帧', level: 'warn' },
  { id: 'file-exists', label: '成片文件存在', group: 'file', expected: '> 0 字节', actual: '2232940 字节', level: 'error' },
  { id: 'contact-sheet', label: '抽帧图存在', group: 'file', expected: 'out/check/…-frames.jpg', actual: `out/check/${EP05_FINAL_BASE}-frames.jpg`, level: 'warn' },
  { id: 'timeline-clean', label: '时间线无遗留问题', group: 'timeline', expected: '0 个问题', actual: '0 个', level: 'warn' },
]

/** 复制 21 项检查（默认全部通过），`patches` 按 id 覆盖（跑质检时把 2 项改成提醒）。 */
function makeQcChecks(patches = {}) {
  return EP05_QC_CHECKS.map((check) => {
    const patch = patches[check.id]
    return patch ? { ...check, ok: true, ...patch } : { ...check, ok: true }
  })
}

/** 汇总成 QcDoc：errors / warnings 按 level 分，passed 现算。 */
function makeQcDoc(checks, createdAt) {
  const errors = checks.filter((check) => !check.ok && check.level === 'error').map((check) => check.id)
  const warnings = checks.filter((check) => !check.ok && check.level === 'warn').map((check) => check.id)
  return {
    exists: true,
    ok: errors.length === 0,
    passed: checks.filter((check) => check.ok).length,
    total: checks.length,
    errors,
    warnings,
    checks,
    createdAt,
    url: mockMedia(ep05.slug, `out/check/${EP05_FINAL_BASE}-qc.md`),
  }
}

/** 初始读数：21/21 全绿（成片页第一次打开时看到的就是这一版）。 */
const EP05_QC_GREEN = makeQcDoc(makeQcChecks(), '2026-12-08 08:28:31')

/**
 * 「跑质检」的返回：21 项里 2 项提醒（音频码率偏低、时间线 2 个遗留问题），
 * 比全绿更像一次真实复检；提醒不改变结论（ok 仍为 true）。
 */
const EP05_QC_RUN = makeQcDoc(
  makeQcChecks({
    'audio-bitrate': { ok: false, actual: '152 kbps（低于 160）' },
    'timeline-clean': {
      ok: false,
      actual: '2 个（「mistake」没有素材；「cta」在分镜表里没有对应行）',
    },
  }),
  '2026-12-08 08:41:02',
)

const ep05FinalDoc = {
  exists: true,
  createdAt: '2026-12-08 08:25',
  file: `out/${EP05_FINAL_BASE}.mp4`,
  name: `${EP05_FINAL_BASE}.mp4`,
  width: SPEC.width,
  height: SPEC.height,
  fps: SPEC.fps,
  frames: 2315,
  durationSeconds: 77.2,
  mode: 'placeholder-subtitles',
  note: '占位画面：深色底 + 逐句字幕 + 段落标记；3D 素材到位后替换为 index.html 渲帧',
  mix: { version: 'v011', timelineVersion: 'v011', lufs: -14.3, truePeak: -1.5, tightened: true },
  contactSheet: `out/check/${EP05_FINAL_BASE}-frames.jpg`,
  subtitles: 'out/subs-zh.ass',
  url: MOCK_VIDEO_PLACEHOLDER,
  contactSheetUrl: MOCK_IMAGE_PLACEHOLDER,
  sizeBytes: 2_232_940,
}

const ep05MixDoc = {
  exists: true,
  createdAt: '2026-12-08 08:25',
  file: 'out/mix-zh.wav',
  url: mockMedia(ep05.slug, 'out/mix-zh.wav'),
  durationSeconds: 77.151,
  sampleRate: 48_000,
  channels: 1,
  voiceVersion: 'v002',
  timelineVersion: 'v012',
  tightened: true,
  tightenSavedSeconds: 0.42,
  lufs: -14.3,
  truePeak: -1.5,
  target: { lufs: -14, truePeak: -1.5 },
  placed: 12,
  stale: false,
}

/**
 * W6：`preview.html?final=imported` 时把成片模式切成「导入的真画面」，
 * 用来对照两种横幅文案（默认仍然是占位画面）。
 *
 * 成片页没有做「用导入真画面渲染」勾选：Host 的 startRender 不读 body.picture
 * （host/service.js 的 enqueue 参数里没有 --picture），所以界面上不摆这个假开关。
 */
const wantsImportedFinal = (() => {
  if (typeof window === 'undefined' || !window.location) return false
  try {
    return new URLSearchParams(window.location.search).get('final') === 'imported'
  } catch {
    return false
  }
})()

const ep05FinalDocImported = {
  ...ep05FinalDoc,
  mode: 'imported-run-video',
  note: '画面来自渲染机已导出的 run（video-only.mp4，真画面已自带字幕）；音轨用工作台自己的混音',
}

/**
 * W8-fix2（EP.103 #7）：`preview.html?recomposed=1` 时让 ep05 的 final 带上
 * `recomposed: true`（core 的 template-render 发现 tl 与混音时长不一致、自动重排画面时会写它），
 * 用来截图成片页的「配音已更新，已按新配音重排画面」黄条。
 */
const wantsRecomposed = (() => {
  if (typeof window === 'undefined' || !window.location) return false
  try {
    return new URLSearchParams(window.location.search).get('recomposed') === '1'
  } catch {
    return false
  }
})()

const ep05FinalDocUsed = {
  ...(wantsImportedFinal ? ep05FinalDocImported : ep05FinalDoc),
  // 自动重排演示：时间线被自动写成新版本（v011 → v012），成片 meta 里的混音时间线版本跟着变。
  ...(wantsRecomposed
    ? {
        recomposed: true,
        mix: { ...ep05FinalDoc.mix, timelineVersion: 'v012' },
      }
    : {}),
}

const finalDemo = {
  [ep05.slug]: {
    final: ep05FinalDocUsed,
    mix: ep05MixDoc,
    qc: EP05_QC_GREEN,
    qcAfterRun: EP05_QC_RUN,
  },
}

/**
 * 版本历史：4 个有版本的阶段（copy 5 版 / voice 4 版 / timeline 4 版 / mux 4 版）。
 * versions 按 id 倒序（最新在前），current 只是指针，和 core 的「永不覆盖」一致；
 * `createdAt` 照 core.versionReport 给 ISO（界面自己按上海时间格式化）。
 * timeline 的 current 故意停在旧版 v002：用来验证「清理时 current 永远保留」。
 */
const ep05VersionStages = [
  {
    id: 'copy',
    order: 2,
    title: '文案（口播稿）',
    gate: true,
    state: 'done',
    stateLabel: '已定',
    current: 'v005',
    versions: [
      { id: 'v005', current: true, createdAt: '2026-12-07T10:20:00.000Z', note: '定稿：327 字 · 估 72.4 s · 禁词 0', files: 3, bytes: 18_432 },
      { id: 'v004', current: false, createdAt: '2026-12-07T09:16:00.000Z', note: '按开哥意见收尾：删研究段、补出处', files: 3, bytes: 18_176 },
      { id: 'v003', current: false, createdAt: '2026-12-07T06:02:00.000Z', note: '拆长句、补出处、删研究段', files: 3, bytes: 17_920 },
      { id: 'v002', current: false, createdAt: '2026-12-07T03:15:00.000Z', note: '第二版：去掉禁词、钩子缩短', files: 3, bytes: 17_408 },
      { id: 'v001', current: false, createdAt: '2026-12-06T21:20:00.000Z', note: '首版草稿（模型写稿）', files: 2, bytes: 16_384 },
    ],
  },
  {
    id: 'voice',
    order: 6,
    title: '配音',
    gate: false,
    state: 'running',
    stateLabel: '进行中',
    current: 'v004',
    versions: [
      { id: 'v004', current: true, createdAt: '2026-12-07T22:55:00.000Z', note: '13 句：12 句已配 + 1 句静音', files: 15, bytes: 9_437_184 },
      { id: 'v003', current: false, createdAt: '2026-12-07T14:30:00.000Z', note: '整批重配（换 +6% 语速）', files: 15, bytes: 9_301_248 },
      { id: 'v002', current: false, createdAt: '2026-12-07T11:40:00.000Z', note: '整批重配 + tighten 压停顿', files: 15, bytes: 9_216_000 },
      { id: 'v001', current: false, createdAt: '2026-12-07T04:08:00.000Z', note: '首版：13 句全配', files: 14, bytes: 9_003_008 },
    ],
  },
  {
    id: 'timeline',
    order: 7,
    title: '时间线',
    gate: false,
    state: 'running',
    stateLabel: '进行中',
    current: 'v002',
    versions: [
      { id: 'v004', current: false, createdAt: '2026-12-08T00:02:00.000Z', note: '按配音重建：13 段 / 67.99 s', files: 2, bytes: 42_752 },
      { id: 'v003', current: false, createdAt: '2026-12-07T23:02:00.000Z', note: '按配音重建：13 段 / 67.99 s', files: 2, bytes: 42_496 },
      { id: 'v002', current: true, createdAt: '2026-12-07T12:16:00.000Z', note: '手工拖边界：修 2 段重叠', files: 2, bytes: 41_984 },
      { id: 'v001', current: false, createdAt: '2026-12-07T05:40:00.000Z', note: '首版时间线', files: 2, bytes: 41_472 },
    ],
  },
  {
    id: 'mux',
    order: 11,
    title: '编码 mux',
    gate: false,
    state: 'done',
    stateLabel: '已定',
    current: 'v004',
    versions: [
      { id: 'v004', current: true, createdAt: '2026-12-08T00:25:00.000Z', note: '成片 77.2 s / 2315 帧（占位画面）', files: 3, bytes: 2_232_940 },
      { id: 'v003', current: false, createdAt: '2026-12-08T00:23:00.000Z', note: '上一版成片 77.2 s', files: 3, bytes: 2_149_376 },
      { id: 'v002', current: false, createdAt: '2026-12-08T00:21:00.000Z', note: '第一版成片 77.2 s', files: 3, bytes: 2_118_656 },
      { id: 'v001', current: false, createdAt: '2026-12-08T00:18:00.000Z', note: '试渲：只到 20 s，用来量码率', files: 2, bytes: 601_088 },
    ],
  },
]

/** 最近操作：通过绿 / 退回红 / 执行蓝 / 播种灰（时间从新到旧）。 */
const ep05HistoryW5 = [
  {
    at: '2026-12-08T08:28:31+08:00',
    atLabel: '2026-12-08 08:28',
    action: 'approve',
    stage: 'qc',
    version: 'v002',
    note: '开哥确认成片：占位画面先看节奏，可以交付',
    by: '开哥',
  },
  {
    at: '2026-12-08T08:25:12+08:00',
    atLabel: '2026-12-08 08:25',
    action: 'run',
    stage: 'qc',
    version: 'v002',
    note: '质检通过 21/21',
    by: '工作台',
  },
  {
    at: '2026-12-08T08:24:40+08:00',
    atLabel: '2026-12-08 08:24',
    action: 'run',
    stage: 'mux',
    version: 'v002',
    note: '成片 77.2 s / 2315 帧（占位画面）',
    by: '工作台',
  },
  {
    at: '2026-12-08T07:12:00+08:00',
    atLabel: '2026-12-08 07:12',
    action: 'run',
    stage: 'timeline',
    version: 'v003',
    note: '按配音重建：13 段 / 67.99 s',
    by: '工作台',
  },
  {
    at: '2026-12-07T14:02:00+08:00',
    atLabel: '2026-12-07 14:02',
    action: 'reject',
    stage: 'copy',
    version: 'v003',
    note: '第 10 句有硬禁词，改完再定',
    by: '开哥',
  },
  {
    at: '2026-12-06T21:12:00+08:00',
    atLabel: '2026-12-06 21:12',
    action: 'seed',
    stage: 'brief',
    version: 'v001',
    note: '从 TEMPLATE 播种选题三件套',
    by: '工作台',
  },
]

const versionsDemo = {
  [ep05.slug]: { stages: ep05VersionStages, history: ep05HistoryW5 },
}

// ── W6 mock 数据（run 素材导入）─────────────────────────────────────────────
//
// 形状对齐 host/service.js 的 getImportedRun → { run }（同 core.readImportedRun）：
//  - importedRuns[slug] = manifest（importedAt / source / lang / copied / sourceMeta / note）
//  - 默认一个都没导入（素材页要点「导入 run 素材…」才会出现 chip 与 run 文件）；
//  - 没有 manifest 的项目 → api.js 的 mock 返回 { run: { exists: false } }。
//
// 演示口径：导入成功后会往 assets/run-zh/ 追加 video-only.mp4 与参考成片两条素材。

const importedRuns = {}

// ── W8 mock 数据（从渲染机导入 RGB-alpha 素材）──────────────────────────────
//
// 形状对齐 host/service.js 的 importAssets → { report, assetsDir } 与
// getImportedAssets → { assetsDir, exists, ids, actions }：
//  - clip 条目：{ frames, fps: 15, step: 2, box: [x0,y0,x1,y1]（0..1）, revision }
//  - ep05 已经导入过 3 个 clip（GET 有态），其它项目没导过（空态）。
//  - POST 导入在 api.js 的 mock 层里按 state.importPoseClips 造 report（2–3 个 clip）。
const importPoseClips = {
  'intro-handstand-A': {
    frames: 96,
    fps: 15,
    step: 2,
    box: [0.128, 0.052, 0.861, 0.938],
    revision: 'fd841453',
  },
  'intro-sanjiaocheng-A': {
    frames: 120,
    fps: 15,
    step: 2,
    box: [0.094, 0.031, 0.902, 0.947],
    revision: 'fd841453',
  },
  'intro-thomas-A': {
    frames: 108,
    fps: 15,
    step: 2,
    box: [0.112, 0.044, 0.877, 0.951],
    revision: 'fd841453',
  },
}

const importedAssets = {
  [ep05.slug]: {
    assetsDir: `${PROJECTS_ROOT}\\${ep05.slug}\\src\\template\\assets`,
    ids: Object.keys(importPoseClips),
    actions: clone(importPoseClips),
  },
}

/** 队列：一个 running 的渲染任务 + 两条已完成历史（最新在前，seq 倒序）。 */
const QUEUE_RENDER_RUNNING = {
  id: 'j-w5demo02',
  seq: 45,
  label: '渲染成片 ep05-wrist',
  stage: 'render',
  kind: 'stage',
  status: 'running',
  attempts: 1,
  progress: { percent: 62, line: 'ffmpeg 编码 1432/2315 帧…' },
  startedAt: null,
  startedAtLabel: '2026-12-08 08:33',
  finishedAt: null,
  finishedAtLabel: '',
  exitSummary: null,
}

const QUEUE_MIX_DONE = {
  id: 'j-w5demo01',
  seq: 44,
  label: '混音 ep05-wrist',
  stage: 'mux',
  kind: 'stage',
  status: 'completed',
  attempts: 1,
  // W8-fix2（EP.103 #11）：完成的任务 progress 故意停在 6%（真实队列就是这样），
  // 界面必须按状态显示 100%，不能跟着这个旧百分比走。
  progress: { percent: 6, line: '完成：-14.3 LUFS / 真峰 -1.5 dB' },
  startedAt: null,
  startedAtLabel: '2026-12-08 08:24',
  finishedAt: null,
  finishedAtLabel: '2026-12-08 08:25',
  exitSummary: { code: 0, durationMs: 38_400, stdoutTail: '混音完成：-14.3 LUFS / 真峰 -1.5 dB' },
}

const QUEUE_RENDER_DONE = {
  id: 'j-w5demo00',
  seq: 43,
  label: '渲染成片 ep05-wrist（上一版）',
  stage: 'render',
  kind: 'stage',
  status: 'completed',
  attempts: 1,
  // 同 #11：完成但 progress 停在 0% —— 界面按 completed 显示 100%。
  progress: { percent: 0, line: '完成：成片 77.2 s / 2315 帧' },
  startedAt: null,
  startedAtLabel: '2026-12-08 08:21',
  finishedAt: null,
  finishedAtLabel: '2026-12-08 08:22',
  exitSummary: { code: 0, durationMs: 61_500, stdoutTail: '成片已写入 out/，抽帧图 6 张' },
}

/**
 * W8：失败任务（P0-1 要能看到原因 + 重试）。
 * `error` 是队列自己写的原因，`exitSummary.stderrTail/stdoutTail` 是 CLI 最后几十行。
 */
const QUEUE_RENDER_FAILED = {
  id: 'j-w5demo04',
  seq: 47,
  label: '渲染成片 ep06-pushup-plus',
  stage: 'render',
  kind: 'stage',
  status: 'failed',
  attempts: 2,
  progress: { percent: 62, line: 'ffmpeg 编码中断：第 1043 帧渲染超时' },
  startedAt: null,
  startedAtLabel: '2026-12-08 00:07',
  finishedAt: null,
  finishedAtLabel: '2026-12-08 00:09',
  error: '分段渲染失败：第 1043 帧渲染超时（Chromium 卡住）；已保留帧目录，自动续跑 1 次仍失败。',
  exitSummary: {
    code: 1,
    durationMs: 112_400,
    stdoutTail: [
      '[render] 段 2/9 起：帧 860–1290',
      '[render] frame 1000/2315  ok',
      '[render] frame 1043/2315  timeout after 20000ms',
      '[render] 重试 1/1：frame 1043',
      '[render] frame 1043/2315  timeout after 20000ms',
    ].join('\n'),
    stderrTail: [
      'Error: page.screenshot: Timeout 20000ms exceeded.',
      '    at PlaywrightRunner.capture (src/frames.mjs:118:22)',
      '    at async FrameLoop.run (src/frames.mjs:74:11)',
      '  --- Chromium stderr ---',
      '[chromium] GPU process crashed (exit code 139)',
      '[chromium] received signal 11, dumping stack…',
    ].join('\n'),
  },
}

/** W8：被取消的任务 → 黄色「已取消」，不跟失败混在一起。 */
const QUEUE_MIX_CANCELLED = {
  id: 'j-w5demo03',
  seq: 46,
  label: '混音 ep06-pushup-plus',
  stage: 'mux',
  kind: 'stage',
  status: 'cancelled',
  attempts: 1,
  progress: { percent: 18, line: '当前 ffmpeg 已收尾，已产出的文件保留' },
  startedAt: null,
  startedAtLabel: '2026-12-08 00:05',
  finishedAt: null,
  finishedAtLabel: '2026-12-08 00:06',
  error: 'cancelled',
  exitSummary: {
    code: null,
    durationMs: 21_300,
    stdoutTail: '任务被取消：当前 ffmpeg 已收尾，已产出的文件保留',
    stderrTail: '',
  },
}

const queue = {
  summary: { counts: { failed: 1, cancelled: 1, running: 1, completed: 2 }, total: 5 },
  jobs: [QUEUE_RENDER_FAILED, QUEUE_RENDER_RUNNING, QUEUE_MIX_CANCELLED, QUEUE_MIX_DONE, QUEUE_RENDER_DONE],
}

// ── W8 mock 数据（素材单 / 样帧查看）───────────────────────────────────────
//
// 形状对齐 host/service.js 的 getAssetSpec → { version, spec, review }：
//  - spec 由 api.js 的 mock 层按「分镜 + 素材对账」现算（同 core.buildAssetSpec 口径）；
//  - review = core 的 sample-review.json：{ by, at, version, note, samples }；
//  - ep05 样帧已看（approve 能过）；ep06 样帧没人看过（approve 会被 core 拦住，界面要禁用+提示）。
const assetSpecDemo = {
  [ep05.slug]: {
    version: 'v003',
    review: {
      by: '开哥',
      at: '2026-12-07 12:28:05 +08:00',
      version: 'v003',
      note: '内旋那帧手腕角度清楚，可以派单；外旋补一个顶视角',
      samples: ['media/f000.png', 'media/f001.png', 'media/f002.png', 'media/f003.png'],
    },
  },
  [ep06.slug]: { version: 'v003', review: null },
  [ep07.slug]: { version: null, review: null },
}

// ── W8 第二轮演示开关（dev 预览专用；真实 Host 不会带这些 query）────────────

const previewParams = (() => {
  if (typeof window === 'undefined' || !window.location) return new URLSearchParams()
  try {
    return new URLSearchParams(window.location.search)
  } catch {
    return new URLSearchParams()
  }
})()

/**
 * `preview.html?stale=1`：EP.05 处于真实用户撞过的矛盾演示态——
 * 文案改过 → voice/timeline/compose/contact-sheet/render/qc 全部过期；
 * 配音里 hook / load 两句文件还在（status=ready）但文案改过（needRender=true），
 * 界面必须只显示一个「需重配」，不能同时显示「已配」（#9）。
 */
const wantsStaleDemo = previewParams.get('stale') === '1'
if (wantsStaleDemo) {
  const reason = '文案已改（v005），需要重新通过并重配'
  const at = '2026-12-08T09:12:00.000Z'
  for (const stageId of ['voice', 'timeline', 'compose', 'contact-sheet', 'render', 'qc']) {
    const stage = ep05.stages.find((item) => item.id === stageId)
    if (!stage) continue
    stage.stale = { stale: true, reason, since: 'v005', at }
    ep05.stale[stageId] = { reason, since: 'v005', at }
  }
  const voiceDoc = ep05VoiceDocUsed
  const lines = voiceDoc.lines.map((line) =>
    line.key === 'hook' || line.key === 'load' ? { ...line, needRender: true } : line,
  )
  const stalePlan = makeVoicePlan({ ...voiceDoc, lines })
  voiceDoc.lines = lines
  voiceDoc.pending = lines.filter((line) => line.needRender).length
  voiceDoc.complete = false
  ep05VoicePlanUsed.lines = stalePlan.lines
  ep05VoicePlanUsed.todo = stalePlan.todo
  ep05VoicePlanUsed.totalSeconds = stalePlan.totalSeconds
}

/**
 * `preview.html?badkeys=1`：EP.07 手动新建了 3 句，键还是 L1/L2/L3（模板不认），
 * 05/08/09 已做过 → 成片页「模板渲染成片」能点，点下去 Host 返回 400，界面必须原样显示
 * 「模板需要这些段落键… / 你现在的文案键…」的多行红条；文案页同时显示未知键黄条 + 键下拉。
 */
const wantsBadKeysDemo = previewParams.get('badkeys') === '1'
if (wantsBadKeysDemo) {
  copy[ep07.slug] = makeCopyEntry({
    history: {
      v001: [
        { key: 'L1', text: '手腕一撑地就响，你是不是也以为自己废了。' },
        { key: 'L2', text: '多数时候不是关节坏了，是支撑角度不对。' },
        { key: 'L3', text: '今天三个动作，把支撑练稳。' },
      ],
    },
    labels: { v001: '2026-12-08 09:20' },
    notes: { v001: '手动新建：3 句，段落键仍是 L1/L2/L3' },
  })
  const patchStage = (stageId, extra) => {
    const stage = ep07.stages.find((item) => item.id === stageId)
    if (stage) Object.assign(stage, extra)
  }
  patchStage('copy', {
    state: 'running',
    stateLabel: STATE_LABEL.running,
    version: 'v001',
    updatedAtLabel: '2026-12-08 09:20',
  })
  patchStage('scaffold', {
    state: 'done',
    stateLabel: STATE_LABEL.done,
    version: 'v001',
    note: '从 TEMPLATE 复制工程骨架',
    updatedAtLabel: '2026-12-08 09:22',
  })
  patchStage('compose', {
    state: 'done',
    stateLabel: STATE_LABEL.done,
    version: 'v001',
    note: '写 assets/tl-zh.json',
    updatedAtLabel: '2026-12-08 09:24',
  })
  patchStage('contact-sheet', {
    state: 'done',
    stateLabel: STATE_LABEL.done,
    version: 'v001',
    note: '模板抽帧 6 张',
    updatedAtLabel: '2026-12-08 09:26',
  })
  ep07.updatedAtLabel = '2026-12-08 09:26'
}

// ── W9：流水线工位（14 站）───────────────────────────────────────────────
//
// 形状对齐 host/service.js 的 getStations() → { stations, summary } 与 getStation()
// → { ...station, stationMd, example, task, versions }；api.js 的 mock 层直接读写这里。
//
// 注意：station.json 里的 checksSpec 只是「检查项在 STATION.md 合格标准一节」的指针，
// 界面**不读卡里的检查列表**；检查项一律来自交件 / 跑检查返回的 {id, ok, msg, fix}。
// 下面 STATION_CHECKS 就是检查器结果的演示替身。
//
// 场景（dev 预览用）：
//  - EP.05 已推到成片质检：S01–S12 通过，S13 英文版进行中（可领工位 / 交件），
//    S14 归档因 S12 出了新版本过期（整行黄条）。
//  - `preview.html?pipeline=confirm`：EP.05 的 S12 切成「待开哥确认」，S13/S14 过期，
//    用来演示确认点的「通过 / 退回 + 备注」。
//  - EP.06 停在配音：S01–S05 通过、S06 进行中、其余待接（演示下游被上游挡住）。
//  - EP.07 新建：14 站全待接（演示领工位生成任务包）。
// 交互（领工位 / 交件 / 跑检查 / 通过 / 退回 / 运行）会修改 `mock.pipeline.state`，
// 刷新预览页即恢复初始场景。

const STATION_CARDS = Object.freeze([
  { id: 'S01-brief', number: '01', name: '选题三件套', kind: 'model', confirm: true, deps: [], downstream: ['S02-script', 'S03-storyboard'], inputs: ['开哥的题目'], outputs: ['brief.json'] },
  { id: 'S02-script', number: '02', name: '口播稿', kind: 'model', confirm: true, deps: ['S01-brief'], downstream: ['S03-storyboard', 'S06-voice'], inputs: ['brief.json', '上一版 script.json + 开哥意见'], outputs: ['script.json'] },
  { id: 'S03-storyboard', number: '03', name: '分镜', kind: 'model', confirm: false, deps: ['S01-brief', 'S02-script'], downstream: ['S04-assets', 'S07-timeline', 'S08-shots'], inputs: ['script.json', 'PoseHub 动作目录', 'brief.json'], outputs: ['storyboard.json'] },
  { id: 'S04-assets', number: '04', name: '素材选取与新做单', kind: 'model', confirm: 'only-if-new', deps: ['S03-storyboard'], downstream: ['S05-import'], inputs: ['storyboard.json', 'PoseHub catalog（带版本）'], outputs: ['assets.json', 'asset-spec.md'] },
  { id: 'S05-import', number: '05', name: '素材导入', kind: 'auto', confirm: false, deps: ['S04-assets'], downstream: ['S06-voice', 'S08-shots'], inputs: ['assets.json', 'PoseHub 通道 / 新做素材交付分支'], outputs: ['media/index.json', 'src/assets/pose/'] },
  { id: 'S06-voice', number: '06', name: '配音', kind: 'auto', confirm: false, deps: ['S02-script', 'S05-import'], downstream: ['S07-timeline'], inputs: ['script.json（已定稿）'], outputs: ['voice/zh/NN-key.wav + .words.json'] },
  { id: 'S07-timeline', number: '07', name: '时间线', kind: 'auto+model', confirm: false, deps: ['S06-voice', 'S03-storyboard'], downstream: ['S08-shots', 'S11-mix'], inputs: ['voice/zh', 'storyboard.json', 'timing.json（可选）'], outputs: ['timing.json', 'assets/tl-zh.json'] },
  { id: 'S08-shots', number: '08', name: '画面编排', kind: 'model', confirm: false, deps: ['S07-timeline', 'S05-import', 'S03-storyboard'], downstream: ['S09-review'], inputs: ['storyboard.json', 'assets/tl-zh.json', 'media/index.json', 'SHOTS.md'], outputs: ['shots.json'] },
  { id: 'S09-review', number: '09', name: '关键帧自查', kind: 'model', confirm: 'if-big-change', deps: ['S08-shots'], downstream: ['S10-render'], inputs: ['contact sheet', 'script.json + shots.json'], outputs: ['review.json'] },
  { id: 'S10-render', number: '10', name: '渲染编码', kind: 'auto', confirm: false, deps: ['S09-review'], downstream: ['S11-mix'], inputs: ['shots.json + 时间线 + 素材'], outputs: ['out/video-zh.h264'] },
  { id: 'S11-mix', number: '11', name: '混音合成', kind: 'auto', confirm: false, deps: ['S10-render', 'S07-timeline'], downstream: ['S12-qc'], inputs: ['voice + 时间线'], outputs: ['out/<name>.mp4'] },
  { id: 'S12-qc', number: '12', name: '成片质检', kind: 'auto+model', confirm: true, deps: ['S11-mix'], downstream: ['S13-english', 'S14-archive'], inputs: ['out/<name>.mp4'], outputs: ['qc.json + 6 帧拼图', 'qc-review.json'] },
  { id: 'S13-english', number: '13', name: '英文版', kind: 'model', confirm: false, deps: ['S12-qc'], downstream: [], inputs: ['script.json（中文定稿）', 'shots.json'], outputs: ['script-en.json', 'text-en.json'] },
  { id: 'S14-archive', number: '14', name: '交付归档', kind: 'auto', confirm: false, deps: ['S12-qc'], downstream: [], inputs: ['整个项目'], outputs: ['分支提交'] },
])

/** 编号显示：卡里 number 是 "01"（Host 原样给），界面/工位卡统一显示 S01。 */
function pipelineStationNo(card) {
  const text = String(card.number ?? '').trim().toUpperCase()
  if (/^S\d+$/.test(text)) return text
  return `S${text.replace(/^0+(?=\d)/, '').padStart(2, '0')}`
}

const STATION_STATUS_LABEL = Object.freeze({
  open: '待接',
  active: '进行中',
  checking: '待检',
  awaiting_confirm: '待开哥确认',
  passed: '通过',
  rejected: '退回',
  expired: '过期',
})

/** 每站一句话（对应 STATION.md 的「一句话」）。 */
const STATION_ONE_LINERS = Object.freeze({
  'S01-brief': '钩子 15 字内、论点 30 字内，事实带出处——开哥点头才往下写。',
  'S02-script': '写成能念出来的口播：每段至少一个 | 拍，全片 ≤ 410 字（≈90 s）。',
  'S03-storyboard': '把口播逐段翻成分镜行：场景 / 口播 / 画面 / 素材 / 时长，缺哪个素材标出来。',
  'S04-assets': '每个素材写明来源与版本；要新做的动作写清新做单，等样帧确认。',
  'S05-import': '把素材按 catalog 版本导进项目，sha256、规格、关键点对得上才算过。',
  'S06-voice': '逐句 TTS + 词级时间戳；没改的句子不重配，句句有 wav。',
  'S07-timeline': '按配音排段、写回 storyboard 时间；总长 ≤ 90 s，tag ≥ 3 s。',
  'S08-shots': '只填 shots.json，不写代码：每个 key 选镜头类型、填参数，首尾相接覆盖整段。',
  'S09-review': '看关键帧：每帧给判定，fail 必须带 key + 字段 + 怎么改。',
  'S10-render': '用 shots.json + 时间线渲视频；上游过期不许渲染，帧数 = duration × 30。',
  'S11-mix': '人声 + 配乐按卡里的电平混，音视频等长（±0.1 s）。',
  'S12-qc': 'QC 无 fail、6 帧全 ok、3D 无静默降级；开哥看过成片点「通过」。',
  'S13-english': '中文定稿后才做：key 同名同序、每句拍数和中文一样、2.7 词/秒预算内。',
  'S14-archive': '生成交付包 manifest + sha256 并推分支；不对外发布、不上传。',
})

/** 输出示例（真结构见 stations/<id>/output.example.json，Host 的 example 字段就是它）。 */
const STATION_EXAMPLES = Object.freeze({
  'S01-brief': {
    topic: '三个手腕训练动作',
    slug: 'wrist',
    audience: '常做倒立、定格、Flare，平时没专门练过手腕的 bboy',
    claim: '撑地全靠手腕扛体重，手腕专项练习简单、器械要求低，平时就练',
    hook: '全身的重量最后都压在哪？手腕',
    structure: ['钩子', '手腕扛什么', '被忽略 + 简单', '器材', '起始姿势', '动作 1', '动作 2', '动作 3', '节奏', '扫帚替代', 'App 跟练', '收尾'],
    style: '常规',
    app: { name: '手腕训练助手', feature: '掌屈、背伸（手腕往下勾、往上翘）跟练' },
    facts: [],
    questions: [],
  },
  'S02-script': {
    lines: [
      { key: 'hook', text: '倒立、定格、Flare，全身重量最后都压在哪？|手腕。' },
      { key: 'load', text: '撑地的时候，|手腕要扛住整个人的体重。' },
      { key: 'tag', text: '', silent: 2.6 },
    ],
  },
  'S08-shots': {
    episode: 'EP.05',
    lang: 'zh',
    keys: [
      {
        key: 'ex1',
        shots: [
          {
            type: 'ab-cut',
            assetA: 't-supported-db-pronation-A',
            assetB: 't-supported-db-pronation-B',
            from: 'start',
            to: 'end',
            cut: 'b1+0.8',
            overlays: [
              { type: 'title', text: '@name', at: 'b1', until: 'b1+1.4', pos: 'top', color: 'coral' },
              { type: 'arc-arrow', joint: 'rightWrist', on: 'B', dir: 'left', label: '往左倒 ←', at: 'b3-0.8', until: 'b3+0.8' },
            ],
          },
        ],
      },
    ],
  },
  'S12-qc': {
    mp4: 'out/breaking-sci-ep05-wrist-zh-1080x1920-v2.2.mp4',
    frames: [
      { t: 4.7, pct: 6, has3d: true, ok: true, issues: [] },
      { t: 41.4, key: 'ex1', expect: '内旋「往左倒 ←」弧箭头向左', has3d: true, ok: true, issues: [] },
      { t: 54.5, key: 'ex3', expect: '前压「往前压 ↘」弧箭头右下', has3d: true, ok: false, issues: ['#5 箭头画在铃头左上，方向向左下'] },
    ],
    keys3d: { expected: 12, checked: 12, failed: [] },
    verdict: 'fail',
    summary: '1 帧不合格（54.5 s ex3 箭头方向），退回 S08；其余全过',
  },
  'S13-english': {
    'script-en.json': {
      lines: [
        { key: 'hook', text: 'Handstands. |Freezes. |Flares. |All that body weight, |where does it end up? |Your wrists.', rate: '+8%' },
        { key: 'ex3', text: 'Number three: |the dumbbell wrist lever. |Slowly press your wrist forward and down, |then lift it back up.', rate: '+8%' },
        { key: 'tag', text: '', silent: 2.6 },
      ],
    },
    'text-en.json': {
      episode: { title: '3 Wrist Exercises', app: { name: 'Wrist Trainer' } },
      texts: [{ key: 'ex3', zh: '往前压 ↘', en: 'Press ↘', rejected: ['Press forward ↘（B 近景右上空间小，压到头）'] }],
    },
  },
})

/** 检查器结果的演示替身：id / ok / msg / fix（fix 一句话教怎么改）。 */
const STATION_CHECKS = Object.freeze({
  'S01-brief': [
    { id: 'fields', ok: true, msg: '受众/论点/钩子/结构/App/事实 6 项齐' },
    { id: 'hook-len', ok: true, msg: '钩子 13 字（≤15）' },
    { id: 'claim-len', ok: true, msg: '论点 28 字（≤30）' },
    { id: 'facts-source', ok: true, msg: '1 条事实都有出处' },
    { id: 'banned', ok: true, msg: '无禁词' },
    { id: 'gate', ok: true, msg: '确认点：等开哥在界面点「通过」' },
  ],
  'S06-voice': [
    { id: 'coverage', ok: true, msg: '58 句齐（每句 wav + words.json）' },
    { id: 'unchanged', ok: true, msg: '未改段 md5 相同，没有重配' },
  ],
  'S12-qc': [
    { id: 'qc', ok: true, msg: 'QC 报告 0 fail（帧数 2247 / 时长 74.9 s）' },
    { id: 'qc-3d', ok: true, msg: '6 帧全 ok；3D 检出 0 处静默降级' },
    { id: 'duration', ok: true, level: 'warn', msg: '总长 74.9 s，离 90 s 上限还有 15 s；再加段前先看节拍', fix: '要加内容先删一段演示，别把 tag 压到 3 s 以下。' },
    { id: 'gate', ok: true, msg: '确认点：开哥看过成片点「通过」' },
  ],
  'S13-english': [
    { id: 'beat-count', ok: true, msg: '13 段逐段相等（含 tag）' },
    { id: 'words-budget', ok: true, msg: '英文 812 词 / 预算 830（2.7 词·秒 × 307.4 s）' },
    { id: 'no-zh', ok: false, msg: '2 段有中文残留：ex1、outro', fix: '把 ex1 / outro 的中文残留译成英文；专有名词保留拼音（FlareLab）。' },
    { id: 'banned-en', ok: true, msg: '英文表无禁词' },
  ],
})

function pipelineCard(id) {
  return STATION_CARDS.find((card) => card.id === id) ?? null
}

/**
 * 工位卡摘要（真实卡在 stations/<id>/STATION.md，Host 的 getStation 返回全文）。
 * 用标题 / 列表 / 表格 / 代码块 / 引用，正好覆盖界面的 Markdown 渲染。
 */
function pipelineStationMarkdown(card) {
  const kindText =
    card.kind === 'model'
      ? '🤖 模型工位（接单模型写产物）'
      : card.kind === 'auto'
        ? '⚙️ 自动工位（工作台工具一键跑）'
        : '⚙️🤖 自动 + 模型（工具先跑，模型再判）'
  const confirmText =
    card.confirm === true
      ? '🛑 开哥确认点：界面点「通过」才算过'
      : card.confirm === 'only-if-new'
        ? '🛑 条件确认点：只有新做素材时开哥看样帧'
        : card.confirm === 'if-big-change'
          ? '🛑 条件确认点：改动大时开哥看关键帧'
          : '无确认点：检查器全过即通过'
  return [
    `# ${pipelineStationNo(card)} · ${card.name}`,
    '',
    `类型：${kindText}`,
    `确认点：${confirmText}`,
    '',
    `> 一句话：${STATION_ONE_LINERS[card.id] ?? '把上一站的产物做成这一站的输出，写完交件。'}`,
    '',
    '---',
    '',
    '## 1. 目的',
    '',
    `把上游的输入变成 ${card.outputs.join('、')}，交给下游。只做这一件事，不顺手改别的站。`,
    '',
    '## 2. 上下游',
    '',
    `- 上游：${card.deps.length > 0 ? card.deps.join('、') : '无（起点站）'}`,
    `- 下游：${card.downstream.length > 0 ? card.downstream.join('、') : '无（终点站）'}`,
    '',
    '## 3. 输入',
    '',
    ...card.inputs.map((input) => `- \`${input}\``),
    '',
    '## 4. 输出',
    '',
    ...card.outputs.map((output) => `- \`${output}\``),
    '',
    '## 5. 做法（照做）',
    '',
    `1. ${STATION_ONE_LINERS[card.id] ?? '按卡里写的方式做完这一站。'}`,
    '2. key 在 S02 定，全程不变：英文小写短横线，表意（hook / why-serratus / ex1）。',
    '3. 版本不覆盖：每次交件自动存 vNNN，退回重做也是新版本。',
    '4. 拿不准写进 handoff.questions（最多 3 条），照最可能的选项先做完，不要停下空等。',
    '',
    '```text',
    '<项目目录>/',
    '  ' + card.outputs[0],
    '```',
    '',
    '## 6. 合格标准（机器检查）',
    '',
    '| 检查项 | 说明 |',
    '| --- | --- |',
    '| 输出齐 | 上面「输出」的路径都在项目目录里 |',
    '| 结构合法 | 符合 output.example.json 的字段 |',
    '| 内容合格 | 见本卡 STATION.md 的「合格标准」一节 |',
    '',
    '> 检查结果逐条返回 `{id, ok, msg, fix}`；带 ✗ 的按「怎么改」改完再交一次（新版本）。',
    '',
    '## 7. 交接',
    '',
    '交件：把输出写到项目目录，点「交件」；退回要写清哪里改、下一轮怎么改。',
  ].join('\n')
}

/** output.example.json（演示摘要；S01/S02/S08/S12/S13 用真实结构）。 */
function pipelineStationExample(card) {
  const hit = STATION_EXAMPLES[card.id]
  if (hit) return hit
  return {
    note: `（演示摘要）真实 output.example.json 见 stations/${card.id}/output.example.json`,
    outputs: [...card.outputs],
  }
}

/** 任务包演示（真实由 core.buildTaskPackage 拼：通用规则 + STATION.md + 输入 + 示例 + 交件方式）。 */
function pipelineStationTask(card, slug) {
  const example = JSON.stringify(pipelineStationExample(card), null, 2)
  return [
    `# 任务包 · ${pipelineStationNo(card)} ${card.name}（${slug}）`,
    '',
    '## 0. 通用规则',
    '1. 只写自己的输出文件，不改上游文件、不改别的工位的文件。',
    '2. key 在 S02 定，全程不变（英文小写短横线）。',
    '3. 每次交件自动存 vNNN，不覆盖；退回重做是新版本。',
    '4. 内容规范（禁词、风格）见 PROMPTS.md 风格块。',
    '5. 拿不准写进 handoff.questions（最多 3 条），照最可能选项先做完。',
    '6. 不对外发布、不花钱、不上传。',
    '',
    '## 1. 工位卡（STATION.md）',
    '',
    pipelineStationMarkdown(card),
    '',
    '## 2. 输入',
    '',
    ...card.inputs.map((input) => `- ${input}`),
    '',
    '## 3. 输出示例（output.example.json）',
    '',
    '```json',
    example,
    '```',
    '',
    '## 4. 交件方式',
    `把输出写到项目目录对应路径（${card.outputs.join('、')}），然后点「交件」让检查器逐条核。`,
  ].join('\n')
}

/** 检查器结果（交件 / 跑检查都走它）：有 ✗ 就带 fix。 */
function pipelineChecksFor(card) {
  const hit = STATION_CHECKS[card.id]
  if (hit) return hit.map((item) => ({ ...item }))
  return [
    { id: 'files', ok: true, msg: `输出齐：${card.outputs.join('、')}` },
    { id: 'schema', ok: true, msg: '结构符合 output.example.json' },
  ]
}

/** 场景记录（只写非默认字段）。 */
function pipelineRecord(patch = {}) {
  return {
    status: 'open',
    version: null,
    claimedBy: null,
    reason: '',
    checks: [],
    task: '',
    attempts: 0,
    flagged: false,
    needsConfirmReason: '',
    ...patch,
  }
}

const EP05_LATE_RECORDS = {
  'S01-brief': pipelineRecord({ status: 'passed', version: 'v002', claimedBy: 'hark', checks: STATION_CHECKS['S01-brief'] }),
  'S02-script': pipelineRecord({ status: 'passed', version: 'v004', claimedBy: 'hark' }),
  'S03-storyboard': pipelineRecord({ status: 'passed', version: 'v002', claimedBy: 'hark' }),
  'S04-assets': pipelineRecord({ status: 'passed', version: 'v002', claimedBy: 'hark' }),
  'S05-import': pipelineRecord({ status: 'passed', version: 'v003', claimedBy: 'vwb-auto' }),
  'S06-voice': pipelineRecord({ status: 'passed', version: 'v003', claimedBy: 'vwb-auto', checks: STATION_CHECKS['S06-voice'] }),
  'S07-timeline': pipelineRecord({ status: 'passed', version: 'v003', claimedBy: 'hark' }),
  'S08-shots': pipelineRecord({ status: 'passed', version: 'v002', claimedBy: 'hark' }),
  'S09-review': pipelineRecord({ status: 'passed', version: 'v002', claimedBy: 'hark' }),
  'S10-render': pipelineRecord({ status: 'passed', version: 'v002', claimedBy: 'vwb-auto' }),
  'S11-mix': pipelineRecord({ status: 'passed', version: 'v001', claimedBy: 'vwb-auto' }),
  'S12-qc': pipelineRecord({ status: 'passed', version: 'v003', claimedBy: 'vwb-auto', checks: STATION_CHECKS['S12-qc'] }),
  // 英文版刚领回来（上一版 v001 过检查被退回），可以「复制任务包」「交件」。
  'S13-english': pipelineRecord({ status: 'active', version: 'v001', claimedBy: 'claude-sonnet-4.5' }),
  // S12 出了 v003 → 归档过期（整行黄条 + 原因）。
  'S14-archive': pipelineRecord({ status: 'expired', version: 'v001', claimedBy: 'vwb-auto' }),
}

const EP05_CONFIRM_RECORDS = {
  ...EP05_LATE_RECORDS,
  'S12-qc': pipelineRecord({
    status: 'awaiting_confirm',
    version: 'v003',
    claimedBy: 'vwb-auto',
    checks: STATION_CHECKS['S12-qc'],
    needsConfirmReason: '成片确认点：开哥看过成片、确认 QC 0 fail 与 6 帧全 ok 后才进交付归档',
  }),
  'S13-english': pipelineRecord({ status: 'expired', version: 'v001' }),
  'S14-archive': pipelineRecord({ status: 'expired', version: 'v001', claimedBy: 'vwb-auto' }),
}

const EP06_MID_RECORDS = {
  'S01-brief': pipelineRecord({ status: 'passed', version: 'v003', claimedBy: 'hark', checks: STATION_CHECKS['S01-brief'] }),
  'S02-script': pipelineRecord({ status: 'passed', version: 'v006', claimedBy: 'hark' }),
  'S03-storyboard': pipelineRecord({ status: 'passed', version: 'v002', claimedBy: 'hark' }),
  'S04-assets': pipelineRecord({ status: 'passed', version: 'v003', claimedBy: 'hark' }),
  'S05-import': pipelineRecord({ status: 'passed', version: 'v003', claimedBy: 'vwb-auto' }),
  'S06-voice': pipelineRecord({ status: 'active', version: 'v003', claimedBy: 'vwb-auto' }),
}

function pipelineSceneFor(slug) {
  const variant = previewParams.get('pipeline') ?? ''
  if (slug === ep05.slug) {
    if (variant === 'confirm') {
      return pipelineScene(slug, EP05_CONFIRM_RECORDS, '2026-12-08 10:46', 'EP.05：成片待开哥确认（演示通过 / 退回）')
    }
    return pipelineScene(slug, EP05_LATE_RECORDS, '2026-12-08 10:42', 'EP.05：英文版进行中，归档过期')
  }
  if (slug === ep06.slug) {
    return pipelineScene(slug, EP06_MID_RECORDS, '2026-12-08 00:09', 'EP.06：配音进行中，下游待接')
  }
  return pipelineScene(slug, {}, '2026-12-08 01:02', '新建项目：14 站全待接')
}

function pipelineScene(slug, recipe, at, label) {
  const records = {}
  for (const card of STATION_CARDS) {
    records[card.id] = pipelineRecord({ ...(recipe[card.id] ?? {}), updatedAtLabel: at })
  }
  return { slug, label, updatedAtLabel: at, records }
}

function pipelineSummaryOf(scene) {
  const counts = {}
  for (const card of STATION_CARDS) {
    const status = scene.records[card.id]?.status ?? 'open'
    counts[status] = (counts[status] ?? 0) + 1
  }
  return { counts, updatedAt: scene.updatedAtLabel }
}

// ── W9 / UI v2 P1 mock 数据（对话坞：阶段选题字段 + 选题卡）─────────────────
//
// 形状对齐 core/chat.js 的 topicRefs（brief.json 的字段）与 UI-V2 §8 的 ```vwb-card：
//  - chatData.topics[slug]：选题阶段画布上的字段文本（api.js 的 mockGetChat 直接读）
//  - chatData.cards[slug]：AI 回的选题卡（title/audience/hook/claim/structure/app/assets/questions）

const CHAT_TOPICS = {
  [ep05.slug]: {
    title: '手腕训练：三个动作练稳支撑',
    audience: '练 1–2 年、开始练 powermove 的 bboy；手腕撑地会响、但还没伤到不能练的人',
    hook: '手腕一撑地就咔咔响，很多人第一反应是「我是不是废了」，先别自己吓自己',
    claim: '响不等于坏：多数时候是支撑角度不对、前臂没锁住，压力全压在手腕上',
    structure: '钩子 → 常见误区 → 三个动作（内旋 / 外旋 / 前压抬起）→ 进度对比 → 收尾',
    app: '片尾挂「手腕训练助手」跟练版',
    style: '口语、短句；示范动作用 ^ 标记，只保留 3 个动作',
  },
  [ep06.slug]: {
    title: '俯卧撑+：顶端多推一下',
    audience: '练了半年、俯卧撑能连做 10 个、但顶端总塌腰的初学者',
    hook: '俯卧撑最后那 3 厘米，才是胸肌和肩稳定的分水岭',
    claim: '多推一下不是靠手臂硬撑，是靠肩胛前伸 + 核心收紧；塌腰的人缺的是这一段',
    structure: '钩子 → 常见误区（耸肩 / 塌腰）→ 三个修正 → 应用动作 → 收尾',
    app: '片尾挂「俯卧撑跟练助手」',
    style: '口语、短句；动作名用标准名，方向只当提示',
  },
}

const CHAT_CARDS = {
  [ep05.slug]: {
    title: '手腕一撑地就响？三个动作练稳支撑',
    audience: '练 1–2 年、开始练 powermove 的 bboy',
    hook: '手腕一撑地就咔咔响，先别自己吓自己',
    claim: '响不等于坏：多数是支撑角度不对，压力全压在手腕上',
    structure: '钩子 → 常见误区 → 内旋 / 外旋 / 前压抬起 → 进度对比 → 收尾',
    app: '手腕训练助手（片尾跟练版）',
    assets: [
      { id: 'scene-hook', status: '库内命中' },
      { id: 'clip-pronation', status: '库内命中' },
      { id: 'clip-progress', status: '需新做' },
    ],
    questions: ['要不要提「每天 5 分钟」这个数字？需要出处。'],
  },
  [ep06.slug]: {
    title: '俯卧撑+：顶端多推一下',
    audience: '练了半年、俯卧撑能连做 10 个、但顶端总塌腰的初学者',
    hook: '俯卧撑最后那 3 厘米，才是胸肌和肩稳定的分水岭',
    claim: '多推一下不是靠手臂硬撑，是肩胛前伸 + 核心收紧',
    structure: '钩子 → 常见误区 → 三个修正（肩胛 / 核心 / 呼吸）→ 应用动作 → 收尾',
    app: '俯卧撑跟练助手（片尾挂跟练版）',
    assets: [
      { id: 'pushup-plus', status: '库内命中' },
      { id: 'scene-scap', status: '需新做' },
      { id: 'card-reps-1', status: '库内命中' },
    ],
    questions: ['要不要写「一组几个直到力竭」？容易和「姿势优先」打架，建议不写。'],
  },
}

// ── W9 / UI v2 P1.1 mock 数据（对话历史落盘 + ④逐镜状态）────────────────────
//
// 形状对齐 core/chat.js：
//  - chatData.history[slug][stage]：GET chat/history 的种子（刷新 / 重启后仍在）；
//    一条 AI 回复的 meta.blocks 里带 vwb-patch 原文，随后一条 kind:'patch-adopted'
//    是采用记录——界面据此把那张 PatchDiffCard 恢复成「已采用」。
//  - chatData.preview[slug]：④逐镜通过状态（key = storyboard 的 scene，tag 不算）。

const EP05_SCRIPT_PATCH = {
  patches: [
    {
      id: 'L1',
      before:
        '手腕一撑地就咔咔响，很多人第一反应是「我是不是废了」，先别自己吓自己。',
      after:
        '手腕一撑地就咔咔响，很多人第一反应是「我是不是废了」——先别急，先分清是角度问题还是真伤了。',
      why: '按开哥意见把后半句拆开，更像说话（只动这一句）',
    },
    {
      id: 'L2',
      before:
        '先别慌，多数时候不是关节坏了，是支撑角度不对、前臂没锁住，压力全压在了手腕上。',
      after:
        '别慌，大多数时候不是关节坏了，是支撑角度不对、前臂没锁住，压力全压在了手腕上。',
      why: '「先别慌」→「别慌」，去掉重复的「先别」（只动这一句）',
    },
  ],
}

const EP05_BOARD_PATCH = {
  patches: [
    {
      id: '开场钩子',
      before: '手腕撑地特写，关节轻响的动画波纹',
      after: '手腕撑地特写（微距），关节轻响的波纹叠在画面右侧',
      why: '画面描述写到机位和元素位置，方便生成预览（只动这一镜的 picture）',
    },
    {
      id: '常见误区',
      before: '骨骼示意图，标注「不是关节问题」',
      after: '骨骼示意图，红圈标出腕关节，旁边字卡「不是关节问题」',
      why: '补上红圈和字卡，避免预览里看不出重点（只动这一镜的 picture）',
    },
  ],
}

/** 一条 AI 回复的 meta.blocks：文本 + vwb-patch 原始块（与 ChatDock.parseBlocks 同序）。 */
function chatBlocks(texts, patch) {
  return [
    ...(texts.before ? [{ type: 'text', text: texts.before }] : []),
    { type: 'patch', raw: JSON.stringify(patch, null, 2), selected: texts.selected ?? [] },
    ...(texts.after ? [{ type: 'text', text: texts.after }] : []),
  ]
}

const EP05_SCRIPT_PATCH_AT = '2026-12-07T16:10:00+08:00'
const EP05_BOARD_PATCH_AT = '2026-12-07T11:52:00+08:00'

const CHAT_HISTORY = {
  [ep05.slug]: {
    script: [
      {
        id: 'seed-script-1',
        at: '2026-12-07T16:09:00+08:00',
        role: 'user',
        text: '把前两句再口语一点（只改 @L1、@L2）',
        kind: 'text',
        meta: { action: 'write-copy', tags: ['L1', 'L2'] },
      },
      {
        id: 'seed-script-2',
        at: EP05_SCRIPT_PATCH_AT,
        role: 'assistant',
        text: [
          '只改你引用的 @L1、@L2，其它句子不动。',
          '',
          '下面这组补丁先走服务端校验（before 必须和当前文本一致、只允许改选中的 id）。',
          '',
          '```vwb-patch',
          JSON.stringify(EP05_SCRIPT_PATCH, null, 2),
          '```',
        ].join('\n'),
        kind: 'text',
        meta: {
          action: 'write-copy',
          blocks: chatBlocks(
            {
              before: '只改你引用的 @L1、@L2，其它句子不动。\n\n下面这组补丁先走服务端校验（before 必须和当前文本一致、只允许改选中的 id）。',
              selected: ['L1', 'L2'],
            },
            EP05_SCRIPT_PATCH,
          ),
        },
      },
      {
        id: 'seed-script-3',
        at: '2026-12-07T16:12:00+08:00',
        role: 'system',
        text: '已采用 2 处补丁（v005）',
        kind: 'patch-adopted',
        meta: {
          version: 'v005',
          ids: ['L1', 'L2'],
          downstream: ['S06-voice', 'S07-timeline', 'S10-render', 'S11-mix', 'S12-qc', 'S14-archive'],
          // 口播改句只影响「引用这句的镜」；EP.05 分镜的 scene 是中文镜名，和句 key 对不上 → 空。
          affectedShots: [],
        },
      },
    ],
    storyboard: [
      {
        id: 'seed-board-1',
        at: '2026-12-07T11:51:00+08:00',
        role: 'user',
        text: '把开场钩子和常见误区这两镜的画面描述写具体（@开场钩子 @常见误区）',
        kind: 'text',
        meta: { action: 'storyboard', tags: ['开场钩子', '常见误区'] },
      },
      {
        id: 'seed-board-2',
        at: EP05_BOARD_PATCH_AT,
        role: 'assistant',
        text: [
          '只改你引用的 @开场钩子、@常见误区，其它镜不动。',
          '',
          '```vwb-patch',
          JSON.stringify(EP05_BOARD_PATCH, null, 2),
          '```',
          '',
          '采用后下游站会标成需要重跑（黄条里能看到）。',
        ].join('\n'),
        kind: 'text',
        meta: {
          action: 'storyboard',
          blocks: chatBlocks(
            {
              before: '只改你引用的 @开场钩子、@常见误区，其它镜不动。',
              after: '采用后下游站会标成需要重跑（黄条里能看到）。',
              selected: ['开场钩子', '常见误区'],
            },
            EP05_BOARD_PATCH,
          ),
        },
      },
      {
        id: 'seed-board-3',
        at: '2026-12-07T11:55:00+08:00',
        role: 'system',
        text: '已采用 2 处补丁（v003）',
        kind: 'patch-adopted',
        meta: {
          version: 'v003',
          ids: ['开场钩子', '常见误区'],
          downstream: ['S08-shots', 'S09-review', 'S10-render', 'S11-mix', 'S12-qc', 'S14-archive'],
          affectedShots: ['开场钩子', '常见误区'],
        },
      },
    ],
  },
}

/** EP.05：12 镜全过，「预览通过」按钮可点；EP.06：10/12，按钮禁用（缺 2 镜）。 */
const CHAT_PREVIEW = {
  [ep05.slug]: {
    开场钩子: { ok: true, note: '钩子清楚，波纹不挡手', at: '2026-12-07T18:01:00+08:00' },
    常见误区: { ok: true, note: '示意卡位置对', at: '2026-12-07T18:01:00+08:00' },
    自我介绍: { ok: true, note: '出镜口播，画面稳', at: '2026-12-07T18:01:00+08:00' },
    三动作预告: { ok: true, note: '九宫格依次点亮没问题', at: '2026-12-07T18:02:00+08:00' },
    '动作一 内旋': { ok: true, note: '角度高亮能看清', at: '2026-12-07T18:02:00+08:00' },
    次数提示: { ok: true, note: '数字字卡够大', at: '2026-12-07T18:02:00+08:00' },
    '动作二 外旋': { ok: true, note: '顶视角手背贴地清楚', at: '2026-12-07T18:03:00+08:00' },
    静音示范: { ok: true, note: '慢镜头保留动作声', at: '2026-12-07T18:03:00+08:00' },
    tag: { ok: true, note: '', at: '2026-12-07T18:03:00+08:00' },
    '动作三 前压': { ok: true, note: '正面机位能看清指尖朝前', at: '2026-12-07T18:03:00+08:00' },
    错误示范: { ok: true, note: '红叉标塌腕与耸肩', at: '2026-12-07T18:04:00+08:00' },
    进度对比: { ok: true, note: '两周前后并排对比', at: '2026-12-07T18:04:00+08:00' },
    收尾: { ok: true, note: '片尾 App 卡 + 二维码', at: '2026-12-07T18:04:00+08:00' },
  },
  [ep06.slug]: {
    开场钩子: { ok: true, note: '顶端那 3 厘米用放大镜标了', at: '2026-12-08T00:10:00+08:00' },
    常见误区: { ok: true, note: '耸肩 / 塌腰两个红叉都在', at: '2026-12-08T00:10:00+08:00' },
    自我介绍: { ok: true, note: '', at: '2026-12-08T00:11:00+08:00' },
    三动作预告: { ok: true, note: '', at: '2026-12-08T00:11:00+08:00' },
    '动作一 内旋': { ok: true, note: '', at: '2026-12-08T00:11:00+08:00' },
    次数提示: { ok: true, note: '', at: '2026-12-08T00:12:00+08:00' },
    '动作二 外旋': { ok: true, note: '', at: '2026-12-08T00:12:00+08:00' },
    静音示范: { ok: true, note: '', at: '2026-12-08T00:12:00+08:00' },
    '动作三 前压': { ok: true, note: '', at: '2026-12-08T00:13:00+08:00' },
    错误示范: { ok: true, note: '', at: '2026-12-08T00:13:00+08:00' },
    进度对比: { ok: false, note: '前后对比帧还没出，等补素材', at: '2026-12-08T00:13:00+08:00' },
    收尾: { ok: false, note: '片尾二维码位置待定', at: '2026-12-08T00:14:00+08:00' },
  },
}

// ── 导出 ───────────────────────────────────────────────────────────────────

export const mock = {
  /**
   * 示例数据角标（P2）：`sample: true` 时界面顶栏在「演示数据」后追加 `sample`，
   * 一眼能认出这张截图/这个页面跑的是 dev/mock.js 的手写样例，不是真项目。
   */
  sample: true,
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
  // ── W3 ──────────────────────────────────────────────────────────────────
  // 文案 / 分镜按 slug 分档；api.js 的 mock 层直接读写这里，保存新版本会就地追加。
  copy,
  copyVersions: ep05Copy.versions,
  copyDiff,
  storyboard,
  storyboardVersions: ep05Storyboard.versions,
  // 模型助手：默认可用；`?model=off` 时切到不可用态（两套都在 mock 上，方便截图对照）。
  model,
  modelAvailable,
  modelUnavailable,
  // 分析 / 对比小工具，api.js 的 mock 层复用，避免在两端各写一套规则。
  analyzeCopy: analyzeMockCopy,
  diffCopy: diffMockCopy,
  analyzeStoryboard: analyzeMockStoryboard,
  // UI v2 P2：口播稿页的「检查口径」补充字段（每句 seconds/chars/problems/段名 + 段分组 + 总 metrics）。
  // api.js mock 层的 mockChatRefs(script) 直接调它，口径与 core.chat.scriptRefs 一致。
  copyRefExtras,
  sectionNamesFor,
  buildCopySections,
  // ── W4 ──────────────────────────────────────────────────────────────────
  // 配音 / 时间线 / 素材按 slug 分档；api.js 的 mock 层直接读写这里，
  // 「开始配音」会就地往 queue 里插任务、轮询时推进进度并改这一份 voice。
  voice: {
    [ep05.slug]: { doc: ep05VoiceDocUsed, plan: ep05VoicePlanUsed },
  },
  timeline: {
    [ep05.slug]: { doc: ep05TimelineDoc },
  },
  assets: {
    [ep05.slug]: ep05AssetsDoc,
  },
  queue,
  // 时间线分析与波形生成（api.js 的 mock 层复用）。
  analyzeTimeline: analyzeMockTimeline,
  makePeaks,
  makeVoicePlan,
  // ── W5 ──────────────────────────────────────────────────────────────────
  // 成片 / 混音 / 质检 / 版本历史按 slug 分档；api.js 的 mock 层直接读写这里：
  // 「渲染成片」会往 queue 插任务，轮询时推进进度并就地刷新这一份 final。
  final: finalDemo,
  versions: versionsDemo,
  // ── W6 ──────────────────────────────────────────────────────────────────
  // 已导入的 run 真画面（素材页 chip / 「已导入」判定）；POST import-run 会就地覆盖这一份。
  importedRuns,
  // ── W8 ──────────────────────────────────────────────────────────────────
  // 素材单版本 + 样帧查看记录（GET/POST asset-spec、review-samples 直接读写这里）。
  // ep05 已看样帧、ep06 没看过（approve 会被拦）、ep07 还没有素材单。
  assetSpec: assetSpecDemo,
  // 从渲染机导入的 RGB-alpha 素材（GET/POST import-assets 直接读写这里）。
  importedAssets,
  importPoseClips,
  // W8 第二轮：GET /template 的段落元数据（按模板新建 / 文案页骨架 / 模板渲染校验用）。
  template: TEMPLATE_INFO,
  // ── W9 ──────────────────────────────────────────────────────────────────
  // 流水线工位：14 张卡 + 每项目一场景 + 检查器结果替身。
  // api.js 的 mock 层直接读写 `pipeline.state`（领工位 / 交件 / 通过 / 退回都会改它）。
  pipeline: {
    cards: STATION_CARDS,
    statusLabel: STATION_STATUS_LABEL,
    state: {},
    sceneFor: pipelineSceneFor,
    summaryOf: pipelineSummaryOf,
    checksFor: pipelineChecksFor,
    markdown: pipelineStationMarkdown,
    example: pipelineStationExample,
    task: pipelineStationTask,
  },
  // ── W9 / UI v2 P1 ───────────────────────────────────────────────────────
  // 对话坞的选题字段与选题卡（api.js mock 层直接读；改这里就能换演示文案）。
  // P1.1 追加 history / preview：对话历史种子 + ④逐镜通过状态。
  chatData: {
    topics: CHAT_TOPICS,
    cards: CHAT_CARDS,
    history: CHAT_HISTORY,
    preview: CHAT_PREVIEW,
    /**
     * P3 预览页的样帧种子（frameRel）：只给部分镜，剩下的是「未生成样帧」真实状态
     * （演示环境 mediaUrl 会把这些路径渲成 SVG 替身；真机是项目里的真实 png/jpg）。
     */
    previewFrames: {
      [ep05.slug]: {
        开场钩子: 'render/template/frames/开场钩子-01.png',
        自我介绍: 'out/frames/自我介绍-01.png',
        '动作一 内旋': 'assets/frames/动作一-内旋-01.jpg',
      },
      [ep06.slug]: {
        开场钩子: 'render/template/frames/开场钩子-01.png',
        常见误区: 'out/frames/常见误区-01.png',
      },
    },
    /**
     * GET /chat 的 lastPatch 演示种子（P2）：分镜页「需重看」优先读它（affectedShots）。
     * 命中才标黄：EP.05 只标「开场钩子 / 常见误区」两镜，其它镜不动；采用新补丁后由运行时覆盖。
     */
    lastPatch: {
      [ep05.slug]: {
        stage: 'storyboard',
        at: '2026-12-07T11:55:00+08:00',
        version: 'v003',
        count: 2,
        downstream: ['S08-shots', 'S09-review', 'S10-render', 'S11-mix', 'S12-qc', 'S14-archive'],
        affectedShots: ['开场钩子', '常见误区'],
      },
    },
  },
}

export const STAGES = STAGE_DEFS
export const STATE_LABELS = STATE_LABEL

export default mock
