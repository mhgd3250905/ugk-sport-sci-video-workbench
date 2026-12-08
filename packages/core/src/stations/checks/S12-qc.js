// W9 工位检查器：S12-qc（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S12-qc"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
