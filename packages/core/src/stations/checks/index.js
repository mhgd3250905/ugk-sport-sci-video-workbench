/**
 * 工位检查器入口：按工位 id 动态加载同目录的 <id>.js，调它的 runChecks(ctx)。
 * 每个站文件自包含（可用 _shared.js 的工具），互不依赖。
 */
export const CHECKER_IDS = [
  'S01-brief',
  'S02-script',
  'S03-storyboard',
  'S04-assets',
  'S05-import',
  'S06-voice',
  'S07-timeline',
  'S08-shots',
  'S09-review',
  'S10-render',
  'S11-mix',
  'S12-qc',
  'S13-english',
  'S14-archive',
]

export async function runChecksFor(stationId, ctx) {
  if (!CHECKER_IDS.includes(stationId)) {
    return { ok: false, results: [], message: `没有 ${stationId} 的检查器` }
  }
  const mod = await import(`./${stationId}.js`)
  if (typeof mod.runChecks !== 'function') {
    return { ok: false, results: [], message: `${stationId} 检查器没有导出 runChecks` }
  }
  return mod.runChecks(ctx)
}