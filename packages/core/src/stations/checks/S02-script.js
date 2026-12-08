// W9 工位检查器：S02-script（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S02-script"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
