// W9 工位检查器：S13-english（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S13-english"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
