/**
 * core 的公共出口。插件（packages/dsh-plugin）与 CLI 都从这里取，避免各自拼路径。
 */
export { DEFAULT_ROOTS, IS_WINDOWS, childEnv, defaultRoots, ensureRoots, isAllowedTarget, resolveRoots } from './env.js'
export { appendText, ensureDir, nowIso, p, readJson, removeDir, shortId, stamp, writeJson, writeText } from './atomic.js'
export { readFileSyncText } from './atomic.js'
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
  pruneProject,
  pruneVersions,
  setCurrent,
  versionReport,
  writeVersionNote,
} from './versions.js'
export { importRun, inspectRun, readImportedRun } from './import-run.js'
export { extractTemplateScenes, readTemplateScenes, validateCopyScenes } from './template-scenes.js'
export { buildDraftShots, estimateSeconds, pickDraftAsset, prepareDraftShotRoot, prepareShotRoot, withFontFallback, writeShotStyle } from './shot-root.js'
export { APP_ASSETS, importAppClips, keyFrameAlpha } from './app-assets.js'
export { POSEHUB, POSEHUB_CHANNELS, downloadVerified, findAction, importPoseHubAction, loadCatalog, parseActionRef, readChannel, searchCatalog } from './posehub.js'
export { computeHands, handsOfFrame } from './import-assets.js'
export { ASSET_IMPORT, computeAlphaBox, convertKeypoints, dirSizeBytes, gitShowToFile, importDeliveryClips, importRgbAlphaClip, importWebpSequence, linkPoseAliases, linkSlots, poseFrameFile, renderImportReport, sha256OfFile, updatePoseManifest, verifyAgainstIndex } from './import-assets.js'
export { EN_PRESET, EN_TITLE_MAX_WIDTH, applySwaps, buildEn, buildEnMix, checkEnLines, countMarks, estimateWidth, prepareEnWorkspace, saveEnCopy } from './en.js'
export { PLATFORM_SPECS, buildArchive, renderArchiveReadme, sha256Of, verifyArchive } from './archive.js'
export { MATERIAL_STATUS_LABEL, SHOT_MATERIALS, buildMaterialList, estimateShotSeconds, findInboxMaterial, materialPaths, materialSha, materialSlotId, materialStatus, readMaterialState, refreshMaterials, renderMaterialListMarkdown } from './shot-materials.js'
export { POSEHUB_REPORT_FILE, POSEHUB_TASK_FILE, createPoseHubTask, episodeTag, listPoseHubTasks, poseHubTaskRoot, renderPoseHubTask, updatePoseHubTask } from './posehub-task.js'
export { buildAssetSpec, latestAssetSpecDir, listSampleFrames, readSampleReview, recordSampleReview, renderAssetSpecMarkdown, saveAssetSpec } from './asset-spec.js'
export { buildTimelineAsset, composeProject, scaffoldProject } from './compose.js'
export { buildContactSheet, buildContactSheetFromVideo, defaultSampleTimes, readContactSheet, sceneSampleTimes } from './contact-sheet.js'
export {
  RENDER_ENV,
  encodeFramesToVideo,
  inspectTemplate,
  prepareTemplateWorkspace,
  defaultTemplateRoot,
  missingHint,
  planFilmRoute,
  runFilmContactSheet,
  renderFilmWithShotEngine,
  renderFilmWithTemplate,
  renderTemplateFrames,
  resolveFilmTemplate,
  ensureFilmDirector,
  exportFilmBrief,
} from './template.js'
export { DEFAULT_TIMEOUTS, JOB_STATUS, Queue } from './queue.js'
export { planProduce, produceFilm, limitPlan, pickPictureSource, PRODUCE_STEP_KEYS } from './produce.js'
export { projectV2View, V2_STAGES } from './project-v2.js'
export { CHECKS, STAGES, checkById, checksForStage, completionState, isGate, stageById, stageGroups } from './stages/index.js'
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
export {
  DEFAULT_PAUSE,
  VOICE_PRESETS,
  cleanSpokenText,
  computePeaks,
  planVoice,
  readVoice,
  synthesizeVoice,
  voiceFileOf,
} from './voice.js'
export {
  DEFAULT_FPS,
  DEFAULT_PAUSE_SEC,
  analyzeTimeline,
  attachPeaks,
  buildTimeline,
  normalizeScenes,
  readTimeline,
  saveTimeline,
} from './timeline.js'
export { assetsReport, scanAssets } from './assets.js'
export {
  DEFAULT_TIGHTEN,
  LOUDNESS_TARGET,
  MIX_CHANNELS,
  MIX_SAMPLE_RATE,
  assembleMix,
  measureLoudness,
  normalizeLoudness,
  readWav,
  silenceBuffer,
  tightenWav,
  toMixFormat,
  writeWav,
} from './audio.js'
export { buildMix, isTightened, readMix, tightenVoice } from './mix.js'
export { SPEC, assTime, buildAss, readFinal, renderFilm } from './render.js'
export { renderQcMarkdown, runQc } from './qc.js'
export {
  buildPrompt,
  fillPrompt,
  loadPrompt,
  parseNumberedLines,
  PROMPT_NAMES,
} from './prompts.js'
export {
  complete,
  getModelStatus,
  registerModelAdapter,
  listModelCatalog,
  resolveModelConfig,
} from './llm.js'
export {
  DEFAULT_LANG,
  analyzeCopy,
  diffCopyVersions,
  listCopyVersions,
  modelTextToLines,
  normalizeLines,
  readCopy,
  readCopyVersion,
  saveCopy as saveCopyVersion,
} from './copy.js'
export {
  analyzeStoryboard,
  listStoryboardVersions,
  modelTableToRows,
  normalizeRows as normalizeStoryboardRows,
  parseStoryboardMarkdown,
  readStoryboard,
  readStoryboardVersion,
  renderStoryboardMarkdown,
  saveStoryboard as saveStoryboardVersion,
  updateShotHints,
  SHOT_INTENTS,
  INTENT_LABELS,
} from './storyboard.js'

export {
  CHAT_STAGES,
  STAGE_STATION,
  readChatState,
  writeChatState,
  stageStates,
  gates,
  buildStageRefs,
  previewPatches,
  applyPatches,
  affectedDownstream,
  describeGates,
  readPreviewState,
  writePreviewState,
  previewShots,
  markPreviewShot,
  previewProgress,
  requirePreviewPassed,
  withdrawPreviewShot,
  isChatProject,
  appendChatMessage,
  readChatHistory,
  buildChatHistoryMessages,
  affectedShotIds,
  readStageSkill,
  buildChatPrompt,
  readCopySections,
  setCopySection,
} from './chat.js'
export {
  DEFAULT_STYLE as TEMPLATE_DEFAULT_STYLE,
  DEFAULT_TEMPLATE_ID,
  FONT_OPTIONS,
  MOCK_AI_TEMPLATE,
  PALETTE_NAMES,
  STYLE_SCHEMA_TEXT,
  buildTemplatePrompt,
  builtinTemplateDir,
  builtinTemplates,
  clearTemplateStale,
  contrastRatio,
  deleteTemplate,
  findBannedWords as findTemplateBannedWords,
  isValidTemplateId,
  listDraftFrameKeys,
  listTemplates,
  newTemplateId,
  normalizeTemplate,
  parseTemplateReply,
  pickTrialKeys,
  projectStyleTargets,
  projectTemplateId,
  readTemplate,
  sanitizeGuidance,
  saveTemplate,
  setProjectTemplate,
  templateDraftFromReply,
  templatesRoot,
  validateStyle,
  writeStyleAsset,
  LOOK_OPTIONS,
  LOOK_LABELS,
  DEFAULT_LOOK,
  LOOK_SCHEMA_TEXT,
  validateLook,
  templateSummary,
  checkGuidanceClaims,
} from './video-templates.js'
export {
  DIRECTOR_LAYOUTS,
  DIRECTOR_CAMERAS,
  DIRECTOR_ENTERS,
  DIRECTOR_EXITS,
  DIRECTOR_CAPTIONS,
  DIRECTOR_EMPHASIS,
  DIRECTOR_TRANSITIONS,
  DIRECTOR_DECOR,
  DIRECTOR_INTENTS,
  LABELS as DIRECTOR_LABELS,
  MAX_SAME_LAYOUT_RUN,
  inferIntent,
  shotPoint,
  enforceLayoutRuns,
  directorNote,
  ruleDirector,
  validateDirector,
  buildDirectorPrompt,
  parseDirectorReply,
  listDirectorVersions,
  readDirector,
  saveDirector,
  runDirector,
  resolveDirectorShot,
  directorDir,
} from './director.js'

export { importFinalCut, readImportedFinal, listFinalVersions, detectBlackAndSilence, finalDir } from './final-import.js'
export { createFinalHandoff, readHandoff, listHandoffs, updateHandoff, handoffPreflight, scanFinalInbox, importFinalInbox, inboxDir, handoffRoot, renderHandoffMd } from './final-handoff.js'
export { createScriptExternal, renderScriptExternalBrief, scanScriptExternal, importScriptExternal, parseExternalScript, scriptExternalRoot, SCRIPT_EXTERNAL_FILE } from './script-external.js'
