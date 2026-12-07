/**
 * 时间统一口径：**Asia/Shanghai（+08:00）**。
 *
 * 铁律（Hark 2026-12-08）：界面上、报告里、CLI 输出里的时间一律 +08:00。
 * project.json 内部仍然存 ISO UTC（`createdAt`/`updatedAt`/`history[].at`），
 * 只在**显示**时转换——这样换机器、换时区都不会把历史搞乱。
 *
 * 中国不实行夏令时，所以固定 +08:00 偏移即可，不需要 Intl 时区数据库。
 */

export const SHANGHAI_OFFSET_MINUTES = 8 * 60
export const SHANGHAI_LABEL = '+08:00'

/**
 * 把任意时间输入规整成 Date。
 * @param {Date|string|number} [input]
 * @returns {Date}
 */
export function toDate(input = new Date()) {
  if (input instanceof Date) return input
  if (typeof input === 'number') return new Date(input)
  const parsed = new Date(input)
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed
}

/**
 * 拆出上海时区的各个分量。
 * @param {Date|string|number} [input]
 */
export function shanghaiParts(input = new Date()) {
  const date = toDate(input)
  const shifted = new Date(date.getTime() + SHANGHAI_OFFSET_MINUTES * 60 * 1000)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
    weekday: shifted.getUTCDay(),
  }
}

/**
 * `2026-12-08 01:05:44`（上海时间，不带偏移）。
 * @param {Date|string|number} [input]
 */
export function formatShanghai(input = new Date()) {
  const p = shanghaiParts(input)
  return (
    `${p.year}-${pad(p.month)}-${pad(p.day)} ` +
    `${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`
  )
}

/**
 * `2026-12-08 01:05`（上海时间，到分钟——看板/卡片用）。
 * @param {Date|string|number} [input]
 */
export function formatShanghaiShort(input = new Date()) {
  const p = shanghaiParts(input)
  return `${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}`
}

/**
 * `2026-12-08T01:05:44+08:00`（带偏移，写进 Markdown 报告用）。
 * @param {Date|string|number} [input]
 */
export function isoShanghai(input = new Date()) {
  const p = shanghaiParts(input)
  return (
    `${p.year}-${pad(p.month)}-${pad(p.day)}T` +
    `${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}${SHANGHAI_LABEL}`
  )
}

/**
 * `2026-12-08 01:05:44 +08:00`（最完整的人读格式）。
 * @param {Date|string|number} [input]
 */
export function formatShanghaiFull(input = new Date()) {
  return `${formatShanghai(input)} ${SHANGHAI_LABEL}`
}

/**
 * 文件/目录名用的紧凑时间戳：`20261208-010544`（上海时间）。
 * @param {Date|string|number} [input]
 */
export function stampShanghai(input = new Date()) {
  const p = shanghaiParts(input)
  return `${p.year}${pad(p.month)}${pad(p.day)}-${pad(p.hour)}${pad(p.minute)}${pad(p.second)}`
}

/**
 * 相对时间（中文）：刚刚 / 3 分钟前 / 2 小时前 / 3 天前 / 具体日期。
 * @param {Date|string|number} input
 * @param {Date|string|number} [now]
 */
export function relativeShanghai(input, now = new Date()) {
  const target = toDate(input)
  const diffMs = toDate(now).getTime() - target.getTime()
  if (Number.isNaN(diffMs)) return ''
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} 天前`
  return formatShanghaiShort(target)
}

function pad(value) {
  return String(value).padStart(2, '0')
}
