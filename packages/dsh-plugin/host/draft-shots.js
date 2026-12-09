/**
 * ④预览「生成样帧」的草稿输入（Hark 2026-12-09，开哥：配音时间轴和镜头数据要到⑤出片才生成，④拿不到）。
 *
 * 分镜定稿后、配音之前，按每镜秒数（没写就按口播字数估）拼一份草稿时间轴 + 草稿 shots.json，
 * 交给镜头引擎（TEMPLATE/engine/render-shots.mjs）逐镜出一帧。
 *
 * 逻辑已挪到 core（packages/core/src/shot-root.js），⑤成片的逐镜渲染与这里共用同一套
 * 镜头生成、占位框与模板 style 写入；这里只做转发，保留旧的导入路径。
 */
import { core } from './core.js'

export const estimateSeconds = (text) => core.estimateSeconds(text)
export const pickDraftAsset = (...args) => core.pickDraftAsset(...args)
export const buildDraftShots = (...args) => core.buildDraftShots(...args)
export const withFontFallback = (source) => core.withFontFallback(source)
/** 旧签名：buildTimelineAsset / readJson 参数照收（会转给 core）。 */
export const prepareDraftShotRoot = (input) => core.prepareDraftShotRoot(input)
