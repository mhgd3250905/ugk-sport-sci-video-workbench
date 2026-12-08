// W9 工位检查器：S09-review（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S09-review"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
