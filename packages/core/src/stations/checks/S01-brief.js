// W9 工位检查器：S01-brief（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S01-brief"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
