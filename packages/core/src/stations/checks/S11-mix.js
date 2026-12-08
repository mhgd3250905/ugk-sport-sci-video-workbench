// W9 工位检查器：S11-mix（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S11-mix"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
