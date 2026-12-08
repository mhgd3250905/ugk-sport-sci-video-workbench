// W9 工位检查器：S04-assets（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S04-assets"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
