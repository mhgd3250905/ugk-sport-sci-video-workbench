/**
 * core 的公共出口。插件（packages/dsh-plugin）与 CLI 都从这里取，避免各自拼路径。
 */
export { DEFAULT_ROOTS, IS_WINDOWS, childEnv, defaultRoots, ensureRoots, isAllowedTarget, resolveRoots } from './env.js'
export { appendText, ensureDir, nowIso, p, readJson, removeDir, shortId, stamp, writeJson, writeText } from './atomic.js'
export {
  SHANGHAI_LABEL,
  formatShanghai,
  formatShanghaiFull,
  formatShanghaiShort,
  isoShanghai,
  relativeShanghai,
  shanghaiParts,
  stampShanghai,
} from './time.js'
export { probeVersion, runProcess, whichSync } from './exec.js'
export { Project, PROJECT_SCHEMA, STAGE_STATES, STATE_LABEL, isValidSlug, slugify } from './project.js'
export {
  createVersion,
  currentVersionDir,
  importVersion,
  listVersionIds,
  nextVersionId,
  setCurrent,
  versionReport,
  writeVersionNote,
} from './versions.js'
export { DEFAULT_TIMEOUTS, JOB_STATUS, Queue } from './queue.js'
export { CHECKS, STAGES, checkById, checksForStage, stageById, stageGroups } from './stages/index.js'
export {
  BANNED,
  WARNINGS,
  checkCopy,
  countChars,
  detectDemoActions,
  loadCopyFile,
  renderCopyReport,
} from './stages/copy-check.js'
export { IMPLEMENTATIONS, NotImplementedError, runCheck, runTarget } from './stages/runner.js'
export {
  BRIEF_FIELDS,
  checklist as briefChecklist,
  cleanCopy,
  deriveBriefFromTemplate,
  parseBrief,
  renderBrief,
  writeBrief,
} from './brief.js'
export { defaultTemplateDir, seedFromTemplate } from './seed.js'
