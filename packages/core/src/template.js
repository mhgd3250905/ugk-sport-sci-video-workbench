/**
 * 真画面重渲（W7）：直接跑 TEMPLATE 的 `index.html`（Canvas 2D 确定性时间轴），逐帧出图。
 *
 * 与「导入渲染机 video-only」的区别：这一版是**本机真渲**——Playwright 起 Chromium 加载
 * `index.html`，按 `window.FPS` / `window.DURATION` 逐帧调 `window.frameJPEG(t)`，把帧写到
 * E 盘缓存，再 ffmpeg 编码、套我们自己的混音。GPU 可用时用 ANGLE/D3D11 走硬件。
 *
 * 前提（缺一不可）：一个完整的 TEMPLATE `src/` 目录，至少包含
 *   index.html、episode.json、assets/tl-<lang>.json、assets/font.woff2、assets/anton.woff2、
 *   assets/<EP.app.icon>、assets/<EP.app.badges[].file>、assets/pose.json
 * 以及 assets/pose/<id>/*.webp 之类的画面资源（缺了模板会画占位，但渲染照样跑得通）。
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readJson, writeJson } from './atomic.js'
import { runProcess } from './exec.js'
import { assertRenderPrerequisites } from './render.js'
import { buildMix, readMix, mixIdentity } from './mix.js'
import { buildTimelineAsset } from './compose.js'
import { readTemplateScenes, validateCopyScenes } from './template-scenes.js'
import { checkTemplateAssets, describeMissing, ensureTemplateFixedAssets } from './template-assets.js'
import { readCopy } from './copy.js'
import { readVoice } from './voice.js'
import { readTimeline } from './timeline.js'
import { createVersion } from './versions.js'
import { buildContactSheet } from './contact-sheet.js'
import { formatShanghaiShort } from './time.js'
import { readStoryboard } from './storyboard.js'
import { prepareShotRoot } from './shot-root.js'
import { DEFAULT_TEMPLATE_ID, projectTemplateId, readTemplate, templatesRoot } from './video-templates.js'

/** 渲染器需要的环境（本机默认值，可用 env 覆盖）。 */
export const RENDER_ENV = Object.freeze({
  PW_DIR: 'E:\\AII-3D\\3D-Pose\\hark-4080',
  CHROME: 'E:\\DevCaches\\playwright\\chromium-1140\\chrome-win\\chrome.exe',
  // 帧与临时文件都放 E 盘（C 盘只剩 9 GB，绝不写）
  CACHE: 'E:\\AII-DeepSeek-Harness\\DS-Pose-Video-Worker\\.cache\\template-render',
})

/**
 * 检查一个 TEMPLATE src 目录能不能跑。
 * @param {string} srcDir
 */
export function inspectTemplate(srcDir) {
  const dir = resolve(srcDir)
  if (!existsSync(dir)) throw new Error(`TEMPLATE src 目录不存在：${dir}`)
  const need = ['index.html', 'episode.json']
  const missing = need.filter((file) => !existsSync(join(dir, file)))
  if (missing.length) throw new Error(`这不是可渲染的 TEMPLATE src，缺：${missing.join('、')}`)

  const episode = readJson(join(dir, 'episode.json'), null)
  const assets = join(dir, 'assets')
  const poses = existsSync(join(assets, 'pose')) ? readdirSync(join(assets, 'pose')).length : 0
  const fonts = ['font.woff2', 'anton.woff2'].filter((file) => existsSync(join(assets, file)))
  return {
    dir,
    title: episode?.title ?? episode?.name ?? '',
    episode: episode?.episode ?? '',
    assetsDir: assets,
    hasPosAssets: poses > 0,
    poseGroups: poses,
    fonts,
    hasPoseJson: existsSync(join(assets, 'pose.json')),
    hasIcon: Boolean(episode?.app?.icon) && existsSync(join(assets, episode.app.icon)),
    languages: existsSync(assets)
      ? readdirSync(assets).filter((file) => /^tl-[a-z]{2}\.json$/.test(file)).map((file) => file.slice(3, 5))
      : [],
  }
}

/**
 * 把 TEMPLATE src 复制进项目的渲染工作区（E 盘），返回工作区路径。
 * 每次重渲都重新复制一份，避免污染源目录。
 * @param {import('./project.js').Project} project
 * @param {{src: string, fresh?: boolean}} options
 */
export function prepareTemplateWorkspace(project, options) {
  const src = resolve(options.src)
  const workspace = join(project.dir, 'render', 'template')
  if (options.fresh !== false) rmSync(workspace, { recursive: true, force: true })
  mkdirSync(workspace, { recursive: true })
  cpSync(src, workspace, {
    recursive: true,
    force: true,
    // 帧缓存目录不复制
    filter: (source) => !/[\\/](frames|out|__pycache__|node_modules)([\\/]|$)/.test(source),
  })
  return workspace
}

/**
 * 跑渲染器出帧。
 *
 * @param {object} options
 * @param {string} options.workspace TEMPLATE 工作区
 * @param {string} [options.lang] zh / en
 * @param {string} [options.which] all | range:<from>:<to> | 秒列表
 * @param {string} [options.framesDir] 帧输出目录（默认 <workspace>/frames）
 * @param {(line: string) => void} [options.onLog]
 * @param {any} [options.roots]
 * @param {number} [options.timeoutMs]
 */
export async function renderTemplateFrames(options) {
  const workspace = resolve(options.workspace)
  const lang = options.lang ?? 'zh'
  const framesDir = resolve(options.framesDir ?? join(workspace, 'frames'))
  const which = options.which ?? 'all'
  // 每次重渲前清空帧目录：否则时间线变短后，旧时长残留的帧会被算进帧数（#7 相关）
  if (!options.keepFrames) {
    rmSync(framesDir, { recursive: true, force: true })
  }
  mkdirSync(framesDir, { recursive: true })

  // 默认跑工作区的 render.mjs（旧 TEMPLATE index.html）；逐镜引擎传 renderer=render-shots.mjs、rendererArgs=[shots.json]
  const renderer = options.renderer ?? join(workspace, 'render.mjs')
  if (!existsSync(renderer)) throw new Error(`TEMPLATE 里没有 render.mjs：${workspace}`)

  const env = {
    // 渲染器有两代写法：工作区 TEMPLATE 用 PW_DIR/CHROME/GPU，PoseHub 里的老版本用
    // BREAKING_PLAYWRIGHT/BREAKING_CHROME。两套都注入，谁用到谁生效。
    PW_DIR: process.env.VWB_PW_DIR ?? RENDER_ENV.PW_DIR,
    CHROME: process.env.VWB_CHROME ?? RENDER_ENV.CHROME,
    BREAKING_PLAYWRIGHT:
      process.env.VWB_PLAYWRIGHT_MODULE ?? join(RENDER_ENV.PW_DIR, 'node_modules', 'playwright', 'index.js'),
    BREAKING_CHROME: process.env.VWB_CHROME ?? RENDER_ENV.CHROME,
    TEMP: join(RENDER_ENV.CACHE, 'tmp'),
    TMP: join(RENDER_ENV.CACHE, 'tmp'),
    PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH ?? 'E:\\DevCaches\\playwright',
    ...(options.gpu === false ? {} : { GPU: '1' }),
    ...(options.env ?? {}),
  }
  mkdirSync(env.TEMP, { recursive: true })

  const startedAt = Date.now()
  const result = await runProcess({
    file: process.execPath,
    args: [renderer, ...(options.rendererArgs ?? [lang]), framesDir, which],
    cwd: workspace,
    env,
    roots: options.roots,
    timeoutMs: options.timeoutMs ?? 4 * 60 * 60 * 1000,
    onOutput: (chunk) => options.onLog?.(String(chunk).trimEnd()),
  })
  if (result.code !== 0) {
    throw new Error(`渲染器失败（exit ${result.code}）：${tail(result.stderr || result.stdout, 400)}`)
  }
  const frames = readdirSync(framesDir).filter((file) => /\.(jpg|jpeg|png)$/i.test(file))
  if (frames.length === 0) throw new Error('渲染器没产出任何帧')
  const meta = readJson(join(framesDir, 'meta.json'), null)
  return {
    framesDir,
    frames: frames.length,
    fps: meta?.fps ?? 30,
    durationSeconds: meta?.dur ?? null,
    costMs: Date.now() - startedAt,
  }
}

/**
 * 帧序列 → 视频（含音频）。
 * @param {object} options
 * @param {string} options.framesDir
 * @param {string} options.audioFile
 * @param {string} options.outFile
 * @param {number} [options.fps]
 * @param {number} [options.durationSeconds]
 * @param {string} [options.ffmpeg]
 * @param {any} [options.roots]
 */
export async function encodeFramesToVideo(options) {
  const fps = options.fps ?? 30
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const hasAudio = Boolean(options.audioFile && existsSync(options.audioFile))
  const args = [
    '-y',
    '-loglevel',
    'error',
    '-framerate',
    String(fps),
    '-start_number',
    '0',
    '-i',
    join(options.framesDir, 'f%04d.jpg'),
  ]
  // 音频输入必须紧跟视频输入（输入选项不能出现在输出参数之后）
  if (hasAudio) args.push('-i', options.audioFile)
  if (options.durationSeconds) args.push('-t', String(options.durationSeconds))
  args.push(
    '-vf',
    'scale=in_range=pc:out_range=tv,format=yuv420p',
    '-color_range',
    'tv',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '18',
    '-bf',
    '0',
    '-pix_fmt',
    'yuv420p',
    '-profile:v',
    'high',
    '-level',
    '4.1',
    '-map',
    '0:v:0',
  )
  if (hasAudio) {
    args.push('-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2')
  }
  args.push('-movflags', '+faststart', options.outFile)

  const result = await runProcess({ file: ffmpeg, args, roots: options.roots, timeoutMs: 2 * 60 * 60 * 1000 })
  if (result.code !== 0 || !existsSync(options.outFile)) {
    throw new Error(`编码失败：${tail(result.stderr, 400)}`)
  }
  return { file: options.outFile, fps, bytes: statSync(options.outFile).size }
}

/**
 * 端到端：TEMPLATE 逐帧重渲 → 编码 → 套混音 → 记版本。
 *
 * @param {import('./project.js').Project} project
 * @param {object} options
 * @param {string} options.src TEMPLATE src 目录
 * @param {string} [options.lang]
 * @param {string} [options.which]
 * @param {boolean} [options.reuseMix] 复用现有混音（默认重新混一次，保证与当前时间线一致）
 * @param {(line: string) => void} [options.onLog]
 * @param {any} [options.roots]
 */
export async function renderFilmWithTemplate(project, options) {
  const lang = options.lang ?? 'zh'
  const route = planFilmRoute(project, options)
  const { template, templateMeta } = route
  // 关键帧自查（Hark 2026-12-09，开哥 EP.947）：⑤「渲染画面」先自动出 6 帧拼图，再整片渲染；不用 --force 绕过
  if (options.autoContactSheet) await runFilmContactSheet(project, options, route)
  assertRenderPrerequisites(project, { force: options?.force })
  if (route.engine) {
    options.onLog?.(`成片走逐镜引擎（${route.why}）`)
    return renderFilmWithShotEngine(project, { ...options, template, why: route.why, autoContactSheet: false })
  }
  const timelineNow = readTimeline(project)
  const timelineKeySet = new Set((timelineNow?.scenes ?? []).map((scene) => scene.key))
  const usedKeys = templateMeta.keys.filter((key) => timelineKeySet.has(key))
  const info = inspectTemplate(options.src)
  options.onLog?.(`TEMPLATE：${info.dir}（assets ${info.hasPosAssets ? '齐' : '可能缺 pose 帧'}，语言 ${info.languages.join('/') || '未知'}）`)

  // 如果 compose 已经准备好了工作区（含 tl-<lang>.json），直接复用，别重新拷贝把它覆盖掉
  const composedWorkspace = join(project.dir, 'render', 'template')
  const reuseWorkspace = existsSync(join(composedWorkspace, 'assets', `tl-${lang}.json`))
  options.onLog?.(reuseWorkspace ? '复用已合成的工作区 render/template…' : '准备渲染工作区（复制到项目 render/template）…')
  const workspace = reuseWorkspace ? composedWorkspace : prepareTemplateWorkspace(project, { src: options.src })

  const { mix, audioFile } = await ensureFilmMix(project, options)

  // #7 画面/音轨时长对齐：合成工作区里的 tl 与当前混音时长不一致（容差 1 帧）时，
  // 自动用当前配音/时间线重新生成 tl（不拒绝用户），并让界面提示「配音已更新…」。
  let recomposed = false
  {
    const tlPath = join(workspace, 'assets', `tl-${lang}.json`)
    const tlDoc = readJson(tlPath, null)
    const composeDoc = readJson(join(workspace, 'compose.json'), null)
    const mixSeconds = Number(mix?.durationSeconds ?? 0)
    const tlSeconds = Number(tlDoc?.duration ?? 0)
    const mixTimeline = String(mix?.timelineVersion ?? '')
    const composeTimeline = String(composeDoc?.timelineVersion ?? '')
    const tolerance = 1 / 30 + 1e-6
    const durationMismatch = tlSeconds > 0 && mixSeconds > 0 && Math.abs(tlSeconds - mixSeconds) > tolerance
    const versionMismatch = mixTimeline !== '' && composeTimeline !== '' && mixTimeline !== composeTimeline
    if (durationMismatch || versionMismatch) {
      options.onLog?.(
        versionMismatch
          ? `合成用的时间线（${composeTimeline}）与混音（${mixTimeline}）不是同一版 → 按当前配音重排画面`
          : `画面/音配时长的对齐：tl ${tlSeconds.toFixed(3)}s ≠ mix ${mixSeconds.toFixed(3)}s → 按当前配音重排画面`,
      )
      await rewriteTimelineWorkspace(project, workspace, lang)
      // 同步更新 compose.json 的时间线版本，避免下次重复重排
      if (composeDoc && typeof composeDoc === 'object') {
        composeDoc.timelineVersion = mixTimeline || composeDoc.timelineVersion
        writeJson(join(workspace, 'compose.json'), composeDoc)
      }
      recomposed = true
    }
  }

  // 固定层资源（图标/徽章/字体）兜底：合成工作区漏拷就从模板 src 补，避免渲染器报 assets/icon.png
  const fixed = ensureTemplateFixedAssets(workspace, options.src)
  if (fixed.length) options.onLog?.(`固定资源补拷：${fixed.join('、')}`)

  // 素材硬校验（Hark 2026-12-08 第 0 步）：缺素材直接报错，绝不静默出字幕-only 成片
  if (usedKeys.length > 0) {
    const assetCheck = checkTemplateAssets(workspace, usedKeys)
    options.onLog?.(`素材核对：${usedKeys.length} 段 / 检查 ${assetCheck.checked} 个素材引用`)
    if (!assetCheck.ok) {
      if (options.allowPlaceholders) {
        // 用户已确认「用占位框出片」：缺素材的镜换成④同款占位框（逐镜引擎），有素材的镜照常
        options.onLog?.(`缺素材 ${assetCheck.missing.length} 项，按确认改用占位框出片（逐镜引擎）`)
        return renderFilmWithShotEngine(project, { ...options, template, why: '缺素材，用户确认占位框出片', reuseMix: true })
      }
      throw new Error(describeMissing(assetCheck.missing) + '\n' + missingHint([...new Set(assetCheck.missing.map((item) => item.key))]))
    }
  } else {
    throw new Error('模板渲染没有任何段落可画（时间线里的段落键都与模板对不上）。')
  }

  options.onLog?.('起 Chromium 逐帧渲染（真渲染器，不是截图）…')
  const rendered = await renderTemplateFrames({
    workspace,
    lang,
    which: options.which,
    roots: options.roots,
    onLog: options.onLog,
  })

  return finishFilm(project, {
    options,
    lang,
    rendered,
    audioFile,
    mix,
    fileTag: 'template',
    note: `TEMPLATE 逐帧重渲 ${rendered.frames} 帧`,
    historyNote: 'TEMPLATE 重渲',
    recomposed,
    meta: (base) => ({
      ...base,
      mode: 'template-frames',
      note: '画面由工作台本机跑 TEMPLATE index.html 逐帧渲出（真渲染器）；音轨用工作台自己的混音',
      picture: {
        source: 'template',
        src: options.src,
        workspace: 'render/template',
        framesDir: rendered.framesDir,
        version: options.pictureVersion ?? null,
      },
      templateScenes: {
        required: templateMeta.keys,
        used: usedKeys,
        missing: templateMeta.keys.filter((key) => !usedKeys.includes(key)),
        matchedScenes: usedKeys.length,
        requiredScenes: templateMeta.keys.length,
      },
    }),
  })
}

/**
 * 成片走哪条画法（Hark 2026-12-09）：
 *  - 旧 TEMPLATE index.html（EP.05 定制画法、不认 style）：只在「默认模板 + 文案键对得上模板段落」时用，默认模板像素不变；
 *  - 逐镜引擎（与④草稿样帧同一引擎、同一套 style）：选了别的模板 / 文案键是本期自己的 /
 *    旧画法缺素材且用户确认了占位框（allowPlaceholders）。
 */
export function planFilmRoute(project, options = {}) {
  const template = resolveFilmTemplate(project, options)
  const defaultLook = !template || template.id === DEFAULT_TEMPLATE_ID
  const templateMeta = readTemplateScenes(options.src)
  const copyDoc = readCopy(project)
  const sceneCheck = validateCopyScenes(copyDoc?.lines ?? [], templateMeta.scenes)
  if (options.engine === 'shots') return { engine: true, why: '指定逐镜引擎', template, templateMeta, sceneCheck }
  if (!defaultLook) return { engine: true, why: `项目模板「${template.name || template.id}」`, template, templateMeta, sceneCheck }
  if (!sceneCheck.ok) return { engine: true, why: '文案段落是本期自己的（旧模板画法认不出）', template, templateMeta, sceneCheck }
  if (options.allowPlaceholders) {
    const composed = join(project.dir, 'render', 'template')
    if (existsSync(join(composed, 'episode.json'))) {
      const keys = new Set((readTimeline(project)?.scenes ?? []).map((scene) => scene.key))
      const check = checkTemplateAssets(composed, templateMeta.keys.filter((key) => keys.has(key)))
      if (!check.ok) return { engine: true, why: '缺素材，用户确认占位框出片', template, templateMeta, sceneCheck }
    }
  }
  return { engine: false, why: '', template, templateMeta, sceneCheck }
}

/** 搭成片的逐镜引擎根（render/shot-film）；缺素材且没确认占位框 → 报错写明哪几镜。 */
function prepareFilmShotRoot(project, options, template) {
  const lang = options.lang ?? 'zh'
  const timeline = readTimeline(project, { lang })
  if (!timeline.version || !Array.isArray(timeline.scenes) || timeline.scenes.length === 0) {
    throw new Error('还没有时间线：先在⑤出片跑完「配音 → 时间线」再渲画面。')
  }
  let rows = []
  try {
    rows = readStoryboard(project)?.rows ?? []
  } catch {
    rows = []
  }
  const copy = readCopy(project)
  const copyLines = new Map((copy?.lines ?? []).map((line) => [String(line.key), String(line.text ?? '')]))
  const root = prepareShotRoot({
    project,
    rows,
    copyLines,
    templateDir: options.templateDir ?? defaultTemplateRoot(),
    template,
    rootName: 'shot-film',
    timeline,
    wordMap: voiceWordMap(project, lang),
    film: true,
  })
  if (!root) throw new Error('逐镜引擎没搭起来：仓库 TEMPLATE/engine 或 TEMPLATE/src 缺失。')
  if (root.placeholders.length > 0 && !options.allowPlaceholders) {
    throw new Error(`成片缺素材，已停止（不允许悄悄出没有 3D 的成片）。\n${missingHint(root.placeholders)}`)
  }
  return root
}

const engineEnv = (root) => ({ ENGINE_ROOT: root.templateRoot, DATA_DIR: join(root.templateRoot, 'src'), TL: root.tlFile })

/** 画面步第一小步：6 帧关键帧拼图（与整片同一画法、同一占位框规则）。失败报它自己的原因。 */
export async function runFilmContactSheet(project, options, route = planFilmRoute(project, options)) {
  options.onLog?.('第 1 步：关键帧自查（6 帧拼图）…')
  try {
    let result
    if (route.engine) {
      const root = prepareFilmShotRoot(project, options, route.template)
      result = await buildContactSheet(project, {
        src: options.src,
        workspace: root.templateRoot,
        engine: { renderer: root.engine, rendererArgs: [root.shots], env: engineEnv(root), placeholders: root.placeholders, templateId: route.template?.id ?? null },
        gpu: options.gpu,
        roots: options.roots,
        onLog: options.onLog,
      })
    } else {
      result = await buildContactSheet(project, { src: options.src, gpu: options.gpu, roots: options.roots, onLog: options.onLog })
    }
    options.onLog?.(`关键帧拼图已出：${result.sheet}（${result.frames} 帧）`)
    options.onLog?.('第 2 步：整片渲染…')
    return result
  } catch (error) {
    throw new Error(`关键帧自查（6 帧拼图）失败：${error instanceof Error ? error.message : String(error)}`)
  }
}

/** 项目所选视频模板（options.template 优先；找不到/软删 → 内置 breaking-science）。 */
export function resolveFilmTemplate(project, options = {}) {
  if (options.template !== undefined) return options.template
  try {
    const root = templatesRoot(options.roots?.projectsRoot ?? dirname(project.dir))
    const tpl = readTemplate(root, projectTemplateId(project))
    return tpl && !tpl.deletedAt ? tpl : readTemplate(root, DEFAULT_TEMPLATE_ID)
  } catch {
    return null
  }
}

/** 缺素材报错的补救提示（写明哪几镜、去哪补）。 */
export function missingHint(keys) {
  return `缺素材的镜：${keys.join('、')}。去④预览的「制作清单」补这几镜素材；或在⑤出片点「继续出片」确认用占位框出片。`
}

/** 混音：复用的前提是混音的时间线版本 == 当前时间线版本，否则重建。 */
async function ensureFilmMix(project, options) {
  options.onLog?.('混音（保证与当前时间线一致）…')
  // 复用混音的前提：混音记录的时间线版本 == 当前时间线版本；否则说明配音/时间线改过了，必须重建混音
  const currentTimeline = readTimeline(project)
  const existingMix = readMix(project)
  const mixTimeline = String(existingMix?.timelineVersion ?? '')
  const mixStale = existingMix.exists && Boolean(currentTimeline.version) && mixTimeline !== '' && mixTimeline !== String(currentTimeline.version)
  if (mixStale) options.onLog?.(`混音用的是旧时间线（${mixTimeline}）→ 重建混音（当前 ${currentTimeline.version}）`)
  const mix = options.reuseMix && existingMix.exists && !mixStale
    ? existingMix
    : await buildMix(project, { roots: options.roots })
  const audioFile = join(project.dir, 'out', 'mix-zh.wav')
  if (!existsSync(audioFile)) throw new Error('混音文件不存在：out/mix-zh.wav')

  return { mix, audioFile }
}

/** 编码 + 6 帧抽图 + 写 final.meta.json + 记版本（旧模板路径与逐镜引擎共用）。 */
async function finishFilm(project, { options, lang, rendered, audioFile, mix, fileTag, note, historyNote, recomposed = false, meta: shape }) {
  const outDir = join(project.dir, 'out')
  mkdirSync(outDir, { recursive: true })
  const stamp = formatShanghaiShort().replace(/[: ]/g, '-')
  const fileName = `breaking-sci-${project.slug}-${lang}-${1080}x${1920}-${fileTag}-${stamp}.mp4`
  const finalFile = join(outDir, fileName)

  options.onLog?.(`编码 ${rendered.frames} 帧 → ${fileName} …`)
  const encoded = await encodeFramesToVideo({
    framesDir: rendered.framesDir,
    audioFile,
    outFile: finalFile,
    fps: rendered.fps,
    durationSeconds: rendered.durationSeconds,
    roots: options.roots,
  })

  // 6 帧抽图（成片页与 QC 报告用）：从最终成片均匀取 6 帧拼一张
  const checkDir = join(outDir, 'check')
  mkdirSync(checkDir, { recursive: true })
  const contactSheetFile = join(checkDir, `${fileName.replace(/\.mp4$/, '')}-6frames.jpg`)
  const sampleStep = Math.max(1, Math.round(rendered.frames / 6))
  await runProcess({
    file: options.ffmpeg ?? 'ffmpeg',
    args: [
      '-y', '-loglevel', 'error',
      '-i', finalFile,
      '-vf', `select='not(mod(n,${sampleStep}))',scale=270:480:force_original_aspect_ratio=decrease,tile=6x1`,
      '-frames:v', '1',
      contactSheetFile,
    ],
    roots: options.roots,
    timeoutMs: 10 * 60 * 1000,
  })

  const meta = shape({
    createdAt: formatShanghaiShort(),
    file: `out/${fileName}`,
    name: fileName,
    width: 1080,
    height: 1920,
    fps: rendered.fps,
    frames: rendered.frames,
    durationSeconds: rendered.durationSeconds,
    mix: {
      version: mixIdentity(mix) || null,
      timelineVersion: mix.timelineVersion ?? null,
      lufs: mix.lufs ?? null,
      truePeak: mix.truePeak ?? null,
      tightened: Boolean(mix.tightened),
    },
    renderCostMs: rendered.costMs,
    sizeBytes: encoded.bytes,
    contactSheet: existsSync(contactSheetFile) ? `out/check/${contactSheetFile.split(/[\\/]/).pop()}` : null,
    recomposed,
  })
  writeJson(join(outDir, 'final.meta.json'), meta)

  const version = await createVersion(project, 'mux', (dir) => writeJson(join(dir, 'final.json'), meta), { note })
  project.completeStage('render')
  project.recordHistory({ action: 'run', stage: 'render', version: version.id, note: `${historyNote} ${fileName}` })
  project.completeStage('mux')
  project.recordHistory({ action: 'run', stage: 'mux', version: version.id, note: `mux ${fileName}` })
  project.save()

  return { version: version.id, ...meta, recomposed, path: finalFile, framesDir: rendered.framesDir, costMs: rendered.costMs }
}

/** 仓库 TEMPLATE 目录（engine/ + src/）。 */
export function defaultTemplateRoot() {
  return fileURLToPath(new URL('../../../TEMPLATE', import.meta.url))
}

/**
 * ⑤成片走逐镜引擎（Hark 2026-12-09）：真时间线 + 每镜素材 → render/shot-film → render-shots.mjs 逐帧 → 编码套混音。
 * - 模板 style 写进 render/shot-film/src/assets/style.json，引擎启动读取（与④草稿样帧同一段代码）；
 * - 有素材的镜：shot-materials 导入的 `shot-<key>` 优先，其次分镜填的动作 id；
 * - 缺素材的镜：没带 allowPlaceholders → 报错（写明哪几镜）；带了 → ④同款占位框，记进 meta.placeholders。
 *
 * @param {import('./project.js').Project} project
 * @param {object} options 同 renderFilmWithTemplate，另：template、allowPlaceholders、templateDir、why
 */
export async function renderFilmWithShotEngine(project, options = {}) {
  const template = options.template !== undefined ? options.template : resolveFilmTemplate(project, options)
  if (options.autoContactSheet) await runFilmContactSheet(project, options, { engine: true, template, why: options.why ?? '逐镜引擎' })
  assertRenderPrerequisites(project, { force: options?.force })
  const lang = options.lang ?? 'zh'
  const root = prepareFilmShotRoot(project, options, template)
  const placeholders = root.placeholders
  if (placeholders.length > 0) options.onLog?.(`占位框出片：${placeholders.length} 镜（${placeholders.join('、')}）`)
  options.onLog?.(`模板：${template?.name || template?.id || '默认'}（style → render/shot-film/src/assets/style.json）`)

  const { mix, audioFile } = await ensureFilmMix(project, options)

  options.onLog?.('起 Chromium 逐帧渲染（逐镜引擎 render-shots.mjs）…')
  const rendered = await renderTemplateFrames({
    workspace: root.templateRoot,
    renderer: root.engine,
    rendererArgs: [root.shots],
    env: engineEnv(root),
    lang,
    which: options.which,
    gpu: options.gpu,
    framesDir: join(root.templateRoot, 'frames'),
    roots: options.roots,
    onLog: options.onLog,
  })

  return finishFilm(project, {
    options,
    lang,
    rendered,
    audioFile,
    mix,
    fileTag: 'shots',
    note: `逐镜引擎渲染 ${rendered.frames} 帧${placeholders.length ? `（${placeholders.length} 镜占位框）` : ''}`,
    historyNote: '逐镜引擎成片',
    meta: (base) => ({
      ...base,
      mode: 'shots-engine',
      note: `画面由逐镜引擎（TEMPLATE/engine）逐帧渲出，模板 ${template?.id ?? DEFAULT_TEMPLATE_ID}；音轨用工作台自己的混音` + (placeholders.length ? `；${placeholders.length} 镜为占位框` : ''),
      picture: {
        source: 'shots-engine',
        workspace: 'render/shot-film',
        framesDir: rendered.framesDir,
        version: options.pictureVersion ?? null,
        templateId: template?.id ?? DEFAULT_TEMPLATE_ID,
        subtitlesBurned: true,
        why: options.why ?? '',
      },
      template: { id: template?.id ?? DEFAULT_TEMPLATE_ID, name: template?.name ?? '' },
      shotKeys: root.keys,
      placeholders,
    }),
  })
}

/** 配音逐字时间（时间线字幕逐词出现用）。 */
function voiceWordMap(project, lang) {
  const voice = readVoice(project, { lang })
  /** @type {Map<string, any>} */
  const wordMap = new Map()
  for (const line of voice.lines ?? []) {
    if (!line.words) continue
    const file = join(project.dir, 'stages', 'voice', voice.version, line.words)
    if (!existsSync(file)) continue
    const doc = readJson(file, null)
    if (doc?.words?.length) wordMap.set(line.key, doc)
  }
  return wordMap
}

function tail(text, length) {
  const value = String(text ?? '')
  return value.length <= length ? value : value.slice(value.length - length)
}

void writeFileSync
void readFileSync

/**
 * 用「当前配音 + 当前时间线 + 当前文案」重写已合成工作区里的 tl-<lang>.json。
 * 供 #7 用：模板渲染前发现 tl 与 mix 时长不一致时自动重排画面（不拒绝用户）。
 *
 * @param {import('./project.js').Project} project
 * @param {string} workspace
 * @param {string} lang
 */
async function rewriteTimelineWorkspace(project, workspace, lang) {
  const timeline = readTimeline(project)
  if (!timeline.version) throw new Error('还没有时间线，无法按当前配音重排画面：先去「时间线」页按配音重建。')
  const copy = readCopy(project)
  /** @type {Map<string, string>} */
  const copyLines = new Map((copy?.lines ?? []).map((line) => [line.key, String(line.text ?? '')]))
  const wordMap = voiceWordMap(project, lang)
  const assetsDir = join(workspace, 'assets')
  const shape = readJson(join(assetsDir, `tl-${lang}.json`), {})?.beats ?? {}
  const asset = buildTimelineAsset(timeline, copyLines, shape, wordMap)
  writeJson(join(assetsDir, `tl-${lang}.json`), asset)
  return asset
}