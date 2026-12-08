// W9 工位检查器：S05-import（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S05-import"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
