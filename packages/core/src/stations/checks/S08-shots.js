// W9 工位检查器：S08-shots（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S08-shots"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
