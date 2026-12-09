/**
 * 阶段注册表。
 *
 * 对齐 HANDBOOK 的 14 个阶段。每个阶段声明：前置阶段、输入文件、产出文件、
 * 自动检查项、是否需要开哥确认（gate）。UI 与 CLI 都从这里取，不各自写死。
 *
 * W1 只实现 copy-check（阶段 2 的自动检查）；其余阶段的 run 实现随 W2–W5 落地，
 * 但契约现在就固定下来，避免后面改数据模型。
 */

/**
 * @typedef {object} StageDefinition
 * @property {string} id            稳定的英文 id（进 project.json）
 * @property {number} order         HANDBOOK 阶段号
 * @property {string} title         中文名
 * @property {string} group         UI 九组归属
 * @property {string[]} dependsOn   前置阶段 id
 * @property {boolean} gate         是否 🛑 需要开哥确认
 * @property {string[]} inputs      需要的输入（给人看）
 * @property {string[]} outputs     产出（相对项目目录）
 * @property {string[]} checks      该阶段可跑的自动检查 id
 * @property {string} description
 */

/** @type {StageDefinition[]} */
export const STAGES = [
  {
    id: 'brief',
    order: 1,
    title: '选题三件套',
    group: '内容',
    dependsOn: [],
    gate: true,
    inputs: ['开哥给的题目'],
    outputs: ['brief.md'],
    checks: ['brief-check'],
    description: '受众阶段、核心论点、钩子三件事写清，等开哥确认后再写稿。',
  },
  {
    id: 'copy',
    order: 2,
    title: '文案（口播稿）',
    group: '内容',
    dependsOn: ['brief'],
    gate: true,
    inputs: ['brief.md'],
    outputs: ['script-vN-lines.md', 'lines/*.json'],
    checks: ['copy-check'],
    description: '写口播、数字数与时长、查禁词，定稿必须开哥确认。',
  },
  {
    id: 'storyboard',
    order: 3,
    title: '分镜素材表',
    group: '内容',
    dependsOn: ['copy'],
    // 「分镜定稿」是 V2 五关之一（Hark 2026-12-09）：AI 写的分镜只进待开哥确认，定稿只认人点
    gate: true,
    inputs: ['lines/*.json'],
    outputs: ['storyboard.md'],
    checks: ['storyboard-check'],
    description: '每行场景 / 口播 / 画面 / 素材 / 时长，素材缺失要标出来。',
  },
  {
    id: 'asset-spec',
    order: 4,
    title: '3D 动作素材单',
    group: '素材',
    dependsOn: ['storyboard'],
    gate: true,
    inputs: ['storyboard.md'],
    outputs: ['asset-spec-vN.md', 'media/'],
    checks: ['asset-spec-check', 'assets-check'],
    description: '写给 Pose-Hub 机器人的一次性素材单；样帧必须先给开哥看。',
  },
  {
    id: 'scaffold',
    order: 5,
    title: '工程搭建',
    group: '素材',
    dependsOn: ['storyboard'],
    gate: false,
    inputs: ['TEMPLATE/'],
    outputs: ['src/index.html', 'src/episode.json'],
    checks: ['scaffold-check'],
    description: '从 TEMPLATE 复制工程骨架，填 episode.json 与品牌资源。',
  },
  {
    id: 'voice',
    order: 6,
    title: '配音',
    group: '声音',
    dependsOn: ['copy'],
    // 「分镜定稿」是 V2 五关之一（Hark 2026-12-09）：AI 写的分镜只进待开哥确认，定稿只认人点
    gate: true,
    inputs: ['lines/*.json'],
    outputs: ['voice/zh/*.wav', 'voice/zh/*.words.json'],
    checks: ['voice-check'],
    description: 'edge-tts 逐句合成（YunjianNeural +6%/-2Hz），再 tighten 压停顿。',
  },
  {
    id: 'timeline',
    order: 7,
    title: '时间线',
    group: '画面',
    dependsOn: ['voice', 'asset-spec'],
    gate: false,
    inputs: ['voice/zh/', 'media/'],
    outputs: ['assets/tl-zh.json'],
    checks: ['timeline-check'],
    description: '把配音、场景块、字幕块排进同一时间轴，可拖拽改边界。',
  },
  {
    id: 'compose',
    order: 8,
    title: '画面合成',
    group: '画面',
    dependsOn: ['timeline', 'scaffold'],
    gate: false,
    inputs: ['timeline', 'assets/', 'src/'],
    outputs: ['src/index.html', 'assets/'],
    checks: ['compose-check'],
    description: 'Canvas 2D 确定性时间轴：index.html?t=秒 必出同一帧。',
  },
  {
    id: 'contact-sheet',
    order: 9,
    title: '关键帧自查',
    group: '画面',
    dependsOn: ['compose'],
    gate: false,
    inputs: ['src/index.html'],
    outputs: ['out/check/contact-sheet-*.jpg'],
    checks: ['contact-sheet-check'],
    description: '抽查关键帧拼图，避免整片渲完才发现画面错。',
  },
  {
    id: 'render',
    order: 10,
    title: '分段渲染',
    group: '产出',
    dependsOn: ['contact-sheet'],
    gate: false,
    inputs: ['src/index.html', 'assets/tl-zh.json'],
    outputs: ['out/frames/zh/partNN.h264'],
    checks: ['render-check'],
    description: 'Playwright 逐帧截图 + ffmpeg 分段编码，支持分块续跑。',
  },
  {
    id: 'mux',
    order: 11,
    title: '编码 mux',
    group: '产出',
    dependsOn: ['render'],
    gate: false,
    inputs: ['out/frames/zh/', 'voice/'],
    outputs: ['out/<name>.mp4'],
    checks: ['mux-check'],
    description: '拼接分段、混音、出母版：libx264 crf18 / yuv420p / bt709 / -bf 0。',
  },
  {
    id: 'qc',
    order: 12,
    title: '成片质检',
    group: '产出',
    dependsOn: ['mux'],
    gate: true,
    inputs: ['out/<name>.mp4'],
    outputs: ['out/check/<name>-qc.md', 'out/check/<name>-frames.jpg'],
    checks: ['qc-check'],
    description: '规格、响度、时长、抽帧逐项判绿红，成片交开哥看。',
  },
  {
    id: 'en',
    order: 13,
    title: '英文版',
    group: '收尾',
    dependsOn: ['qc'],
    gate: false,
    inputs: ['src/', 'lines/*.json'],
    outputs: ['src-en/', 'audio/en.m4a', '英文成片'],
    checks: ['en-check'],
    description: 'AndrewNeural +4%，英文稿自审（开哥已授权），发布仍要问。',
  },
  {
    id: 'archive',
    order: 14,
    title: '交付归档',
    group: '收尾',
    dependsOn: ['qc'],
    gate: false,
    inputs: ['out/<name>.mp4', 'out/check/'],
    outputs: ['archive 分支记录'],
    checks: ['archive-check'],
    description: '归档到 3D-Pose-Hub video/breaking-sci 分支；不合 main、不发布。',
  },
]

/** 可运行的检查：绑定到某个阶段。 */
export const CHECKS = Object.freeze([
  {
    id: 'copy-check',
    stage: 'copy',
    title: '文案自检',
    description: '字数、估算时长、禁词、风格警告（check_copy.py 的等价实现）',
  },
])

/** 按 id 取阶段。 */
export function stageById(id) {
  return STAGES.find((stage) => stage.id === id) ?? null
}

/** 按 id 取检查。 */
export function checkById(id) {
  return CHECKS.find((check) => check.id === id) ?? null
}

/** 某个阶段可跑的检查。 */
export function checksForStage(stageId) {
  return CHECKS.filter((check) => check.stage === stageId)
}

/**
 * 阶段"做完"应该落到哪个状态。
 *
 * 铁律（Hark 2026-12-08）：**只有确认点阶段能进「待开哥确认」**，
 * 非确认点阶段做完直接「已定」。否则看板上会出现"待确认但没有按钮"的死角。
 * 所有"产出完成"的入口（播种 / 保存版本 / 检查通过）都必须走这个函数。
 *
 * @param {string} stageId
 * @returns {'needs_review'|'done'}
 */
export function completionState(stageId) {
  const stage = stageById(stageId)
  return stage?.gate ? 'needs_review' : 'done'
}

/** 是否是确认点（没有这个阶段时按"不是"处理）。 */
export function isGate(stageId) {
  return Boolean(stageById(stageId)?.gate)
}

/** UI 用的九组视图：14 阶段合并展示。 */
export function stageGroups() {
  /** @type {Map<string, StageDefinition[]>} */
  const groups = new Map()
  for (const stage of STAGES) {
    if (!groups.has(stage.group)) groups.set(stage.group, [])
    groups.get(stage.group).push(stage)
  }
  return [...groups.entries()].map(([group, stages]) => ({ group, stages }))
}
