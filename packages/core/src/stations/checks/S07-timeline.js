// W9 工位检查器：S07-timeline（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S07-timeline"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
