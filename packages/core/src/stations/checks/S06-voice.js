// W9 工位检查器：S06-voice（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S06-voice"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
