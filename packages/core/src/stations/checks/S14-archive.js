// W9 工位检查器：S14-archive（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S14-archive"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
