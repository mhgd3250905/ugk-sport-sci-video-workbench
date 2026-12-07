/**
 * 组件共用的小工具：分组、状态映射、剪贴板、文案。
 * 纯函数 + 少量常量，不依赖 React（showToast 之类在 App 层）。
 */

/** 看板六组的顺序以 core 的 STAGES 为准（内容/素材/声音/画面/产出/收尾）。 */
export const GROUP_ORDER = ['内容', '素材', '声音', '画面', '产出', '收尾']

/** 状态 → 语义色（CSS 里 data-tone）。 */
export const STATE_TONE = {
  todo: 'todo',
  running: 'run',
  needs_review: 'warn',
  done: 'ok',
  failed: 'bad',
}

/** history.action → 中文（core 里可能是 create/seed/run/approve/reject/import/note）。 */
export const ACTION_LABEL = {
  approve: '通过',
  reject: '退回',
  run: '执行',
  create: '创建',
  seed: '播种',
  import: '导入',
  note: '记录',
}

/** history.action → 时间线圆点颜色。 */
export const ACTION_TONE = {
  approve: 'ok',
  reject: 'bad',
  run: 'run',
  create: 'dim',
  seed: 'dim',
  import: 'run',
  note: 'dim',
}

export function classNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

export function percent(done, total) {
  if (!total || total <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)))
}

export function plural(count, unit) {
  return `${count} ${unit}`
}

/**
 * 把 14 个阶段按 6 组切开，未知组排到最后，组内按 order 升序。
 * @returns {{group: string, stages: any[]}[]}
 */
export function groupStages(stages) {
  const list = Array.isArray(stages) ? [...stages] : []
  list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  /** @type {Map<string, any[]>} */
  const map = new Map()
  for (const group of GROUP_ORDER) map.set(group, [])
  for (const stage of list) {
    const key = stage.group || '其他'
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(stage)
  }
  return [...map.entries()]
    .filter(([, items]) => items.length > 0)
    .map(([group, items]) => ({ group, stages: items }))
}

/** 阶段状态统计（看板图例用）。 */
export function summarizeStates(stages) {
  const counts = { todo: 0, running: 0, needs_review: 0, done: 0, failed: 0 }
  for (const stage of stages ?? []) {
    counts[stage.state] = (counts[stage.state] ?? 0) + 1
  }
  return counts
}

/** 看板顶部「当前阶段」：优先 待确认 > 失败 > 进行中 > 第一个未定。 */
export function currentStage(stages) {
  const list = [...(stages ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  return (
    list.find((stage) => stage.state === 'needs_review') ||
    list.find((stage) => stage.state === 'failed') ||
    list.find((stage) => stage.state === 'running') ||
    list.find((stage) => stage.state !== 'done') ||
    null
  )
}

/** 下一动作中文提示（不用假的执行按钮，只解释现状）。 */
export function nextActionHint(stage) {
  if (!stage) return '14 个阶段都已定，可以归档或开下一期。'
  switch (stage.state) {
    case 'needs_review':
      return '等开哥确认：通过或退回。'
    case 'failed':
      return '阶段失败，需要处理后再继续。'
    case 'running':
      return '工作台正在做，完成后会变成「待开哥确认」或「已定」。'
    default:
      return stage.ready ? '可以执行。' : '等前置阶段定稿。'
  }
}

export function actionLabel(action) {
  return ACTION_LABEL[action] ?? action ?? '记录'
}

export function actionTone(action) {
  return ACTION_TONE[action] ?? 'dim'
}

/**
 * 复制文本：优先 Clipboard API；file:// 或旧环境退回 textarea + execCommand。
 * 永不抛错，返回 boolean 让调用方决定要不要提示失败。
 */
export async function copyText(text) {
  const value = String(text ?? '')
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    // 继续走兜底
  }
  try {
    const area = document.createElement('textarea')
    area.value = value
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}
