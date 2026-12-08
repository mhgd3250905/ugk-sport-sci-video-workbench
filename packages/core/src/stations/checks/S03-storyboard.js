// W9 工位检查器：S03-storyboard（实现见 _checks.js）
import { runChecksFor } from './_checks.js'

export const stationId = "S03-storyboard"

export function runChecks(ctx) {
  return runChecksFor(stationId, ctx)
}
