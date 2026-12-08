// W9 工位检查器：S10-render（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S10-render"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
