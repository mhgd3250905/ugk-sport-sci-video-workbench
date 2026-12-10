/**
 * `/video-workbench/*` HTTP 路由。
 *
 * 安全只有一处：每个请求先问 composition 的 `connection` 服务要一个拒绝判定
 * （Host/Origin 围栏 + 浏览器认证），拿不到围栏就整体拒绝而不是裸奔。这一层在
 * 本机 Feishu 插件里已经被验证过，照同一模式实现。
 *
 * 业务全部委托给 service，路由只做协议层的事：方法、media type、边长、字段形状。
 *
 * 注意：webServer 的 exact 路由**按 path 唯一**注册，同一个 path 只能注册一次。
 * 所以「GET 列表 + POST 新建」必须合并成一个 handler 内部分派，不能注册两次
 * （W2 首次安装就是因为这个报 `duplicate exact route`）。
 */
import { createReadStream } from 'node:fs'
import { extname } from 'node:path'

const PREFIX = '/video-workbench'
const MAX_BODY_BYTES = 256 * 1024
const BAD_BODY = Symbol('bad-body')

/** 媒体类型（预览用，够用就好）。 */
const MEDIA_TYPES = Object.freeze({
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
})

/** 路由表，导出给 Client 端共享（避免两边写错字符串）。 */
export const ROUTES = Object.freeze({
  bootstrap: `${PREFIX}/bootstrap`,
  projects: `${PREFIX}/projects`,
  trash: `${PREFIX}/trash`,
  settings: `${PREFIX}/settings`,
  doctor: `${PREFIX}/doctor`,
  model: `${PREFIX}/model`,
  stageModels: `${PREFIX}/stage-models`,
  queue: `${PREFIX}/queue`,
  media: `${PREFIX}/media`,
})

/**
 * 注册所有路由。
 *
 * 关键点：**不能**在 apply 时直接 `ctx.get('webServer')` 后就假设服务已就绪——
 * 插件可能在 webServer 挂载之前激活，那时拿到 undefined，路由就永远不会注册
 * （真机表现：面板能开，但 `/video-workbench/*` 全是 404）。
 * 所以用 `ctx.inject(['webServer'], …)`，等服务出现再挂；`connection` 也在每个请求里
 * 现取，避免同样的时序问题。
 *
 * @param {object} ctx
 * @param {{service: ReturnType<import('./service.js').createService>, logger: Console}} deps
 */
export function registerRoutes(ctx, { service, logger }) {
  const mount = (ctx2) => {
    const webServer = ctx2.get?.('webServer')
    if (!webServer) {
      logger.warn('video-workbench: 宿主没有 webServer 服务，界面路由不可用。')
      return
    }
    registerOn(ctx2, webServer, { service, logger })
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], mount)
  } else {
    mount(ctx)
  }
}

/**
 * @param {object} ctx
 * @param {{register: Function}} webServer
 * @param {{service: any, logger: Console}} deps
 */
function registerOn(ctx, webServer, { service, logger }) {
  /**
   * 信任围栏。返回 true 表示"已拒绝，别继续"。
   * @param {any} req
   * @param {any} res
   */
  const rejected = (req, res) => {
    // 每个请求现取 connection：它可能比 webServer 挂得更晚
    const connection = ctx.get?.('connection')
    if (!connection) {
      sendJson(res, 503, {
        ok: false,
        code: 'no-trust-fence',
        message: '宿主未提供连接信任服务，工作台暂不可用。',
      })
      return true
    }
    const rejection = connection.requestRejection(req)
    if (rejection === undefined) return false
    res.statusCode = rejection
    res.end()
    return true
  }

  /**
   * 一个 path 一个 handler，内部按 method 分派。
   * @param {{GET?: Function, POST?: Function}} handlers
   */
  const endpoint = (handlers) => async (req, res) => {
    const method = req.method === 'HEAD' ? 'GET' : String(req.method ?? 'GET').toUpperCase()
    const handler = handlers[method]
    if (!handler) {
      res.statusCode = 405
      res.setHeader('allow', Object.keys(handlers).join(', '))
      res.end()
      return
    }
    if (rejected(req, res)) return

    try {
      if (method === 'GET') {
        const url = new URL(String(req.url), 'http://localhost')
        sendJson(res, 200, { ok: true, ...(await handler({ url, req })) })
        return
      }
      // POST
      if (!isJsonRequest(req)) {
        sendJson(res, 415, {
          ok: false,
          code: 'unsupported-media-type',
          message: '请求必须使用 application/json。',
        })
        return
      }
      const body = await readJsonObject(req)
      if (body === BAD_BODY) {
        sendJson(res, 400, { ok: false, code: 'bad-request', message: '请求正文必须是 JSON 对象。' })
        return
      }
      const url = new URL(String(req.url), 'http://localhost')
      sendJson(res, 200, { ok: true, ...(await handler(body, { url, req })) })
    } catch (error) {
      sendFailure(res, error, logger)
    }
  }

  const register = (kind, path, handler, label) => {
    ctx.effect(() => webServer.register({ kind, path, handler }), `video-workbench: ${label}`)
  }

  // ── 无 slug 的路由（每个 path 只注册一次）───────────────────────────────
  register('exact', ROUTES.bootstrap, endpoint({ GET: () => service.bootstrap() }), 'GET bootstrap')

  register(
    'exact',
    ROUTES.projects,
    endpoint({
      GET: () => ({ projects: service.listProjects() }),
      POST: (body) => service.createProject(body),
    }),
    'GET/POST projects',
  )

  // 删除 / 最近删除：POST { op: 'delete', slugs: [] } | { op: 'restore', ids: [] }
  register(
    'exact',
    ROUTES.trash,
    endpoint({
      GET: () => service.listTrash(),
      POST: (body) => {
        if (body?.op === 'delete') return service.deleteProjects(body.slugs)
        if (body?.op === 'restore') return service.restoreProjects(body.ids)
        throw new Error('op 只能是 delete 或 restore。')
      },
    }),
    'GET/POST trash',
  )

  register(
    'exact',
    ROUTES.settings,
    endpoint({
      GET: () => service.getSettings(),
      POST: (body) => service.updateSettings(body),
    }),
    'GET/POST settings',
  )

  register('exact', ROUTES.doctor, endpoint({ GET: () => service.doctor() }), 'GET doctor')

  register('exact', ROUTES.model, endpoint({ GET: () => service.modelStatus() }), 'GET model')

  register(
    'exact',
    ROUTES.stageModels,
    endpoint({
      GET: () => service.stageModels(),
      POST: (body) => service.setStageModel(body),
    }),
    'GET/POST stage-models',
  )

  register(
    'exact',
    ROUTES.queue,
    endpoint({
      GET: () => service.getQueue(),
      POST: async (body) => {
        if (body.action === 'cancel') return service.cancelJob(body.id)
        if (body.action === 'resume') return service.resumeJob(body.id)
        throw new Error(`未知的队列操作：${body.action ?? '（空）'}`)
      },
    }),
    'GET/POST queue',
  )

  // 媒体字节流：<audio>/<video> 直接当 src 用，所以要原样吐字节而不是 JSON。
  register(
    'exact',
    ROUTES.media,
    async (req, res) => {
      if (rejected(req, res)) return
      if (req.method !== 'GET') {
        res.statusCode = 405
        res.setHeader('allow', 'GET')
        res.end()
        return
      }
      try {
        const url = new URL(String(req.url), 'http://localhost')
        const { file } = service.resolveMedia(url.searchParams.get('project') ?? '', url.searchParams.get('rel') ?? '')
        const type = MEDIA_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream'
        res.statusCode = 200
        res.setHeader('content-type', type)
        res.setHeader('cache-control', 'no-store')
        const stream = createReadStream(file)
        stream.on('error', () => {
          try {
            res.end()
          } catch {
            /* 已断开 */
          }
        })
        stream.pipe(res)
      } catch (error) {
        sendFailure(res, error, logger)
      }
    },
    'GET media',
  )

  // ── /projects/<slug>/…（prefix 只注册一次，内部按 method + 尾段分派）─────
  register(
    'prefix',
    ROUTES.projects,
    async (req, res) => {
      if (rejected(req, res)) return
      try {
        const url = new URL(String(req.url), 'http://localhost')
        const rest = url.pathname.slice(ROUTES.projects.length).replace(/^\/+|\/+$/g, '')
        const segments = rest === '' ? [] : rest.split('/')
        const slug = segments[0]

        // /projects 本身（exact 路由优先，这里只是兜底）
        if (!slug) {
          if (req.method === 'GET') {
            return sendJson(res, 200, { ok: true, projects: service.listProjects() })
          }
          return sendMethodNotAllowed(res, 'GET')
        }

        const action = segments.slice(1).join('/')

        if (req.method === 'GET') {
          if (action === '') return sendJson(res, 200, { ok: true, ...service.getProject(slug) })
          if (action === 'history') {
            return sendJson(res, 200, { ok: true, ...service.history(slug, url.searchParams.get('limit')) })
          }
          if (action === 'copy') return sendJson(res, 200, { ok: true, ...service.getCopy(slug) })
          if (action === 'copy/diff') {
            return sendJson(res, 200, {
              ok: true,
              ...service.copyDiff(slug, url.searchParams.get('from') ?? '', url.searchParams.get('to') ?? ''),
            })
          }
          if (action === 'voice') return sendJson(res, 200, { ok: true, ...service.getVoice(slug) })
          if (action === 'produce-plan') return sendJson(res, 200, { ok: true, ...service.getProducePlan(slug) })
          if (action === 'preflight') return sendJson(res, 200, { ok: true, ...service.getPreflight(slug, url.searchParams.get('action') ?? 'mix') })
          if (action === 'produce-flow') return sendJson(res, 200, { ok: true, ...service.getProduceFlow(slug) })
          if (action === 'timeline') {
            return sendJson(res, 200, {
              ok: true,
              ...service.getTimeline(slug, { buckets: url.searchParams.get('buckets') }),
            })
          }
          if (action === 'assets') return sendJson(res, 200, { ok: true, ...service.getAssets(slug) })
          if (action === 'chat/history') {
            return sendJson(res, 200, { ok: true, ...service.getChatHistory(slug, url.searchParams.get('stage') ?? 'script') })
          }
          if (action === 'chat/progress') {
            return sendJson(res, 200, { ok: true, ...service.getPreview(slug) })
          }
          if (action === 'chat') {
            return sendJson(res, 200, { ok: true, ...service.getChat(slug, Object.fromEntries(new URL(req.url, 'http://x').searchParams)) })
          }
          if (action === 'stations') return sendJson(res, 200, { ok: true, ...service.getStations(slug) })
          if (action.startsWith('stations/')) {
            const stationId = action.slice('stations/'.length)
            return sendJson(res, 200, { ok: true, ...service.getStation(slug, stationId) })
          }
          if (action === 'final') return sendJson(res, 200, { ok: true, ...service.getFinal(slug) })
          if (action === 'template') return sendJson(res, 200, { ok: true, ...service.getTemplateInfo(Object.fromEntries(new URL(req.url, 'http://x').searchParams).src) })
          if (action === 'asset-spec') return sendJson(res, 200, { ok: true, ...service.getAssetSpec(slug) })
          if (action === 'materials') return sendJson(res, 200, { ok: true, ...service.getMaterials(slug, { key: url.searchParams.get('key') ?? '' }) })
          // 视频模板库（模板库 + 本期当前模板）
          if (action === 'templates') return sendJson(res, 200, { ok: true, ...service.listVideoTemplates(slug) })
          if (action === 'import-assets') return sendJson(res, 200, { ok: true, ...service.getImportedAssets(slug) })
          if (action === 'posehub') return sendJson(res, 200, { ok: true, ...(await service.getPoseHubCatalog(slug, Object.fromEntries(new URL(req.url, 'http://x').searchParams))) })
          if (action === 'versions') return sendJson(res, 200, { ok: true, ...service.getVersions(slug) })
          if (action === 'import-run') return sendJson(res, 200, { ok: true, ...service.getImportedRun(slug) })
          if (action === 'storyboard') {
            return sendJson(res, 200, { ok: true, ...service.getStoryboard(slug) })
          }
          return sendJson(res, 404, { ok: false, code: 'not-found', message: `未知读取操作：${action}` })
        }

        if (req.method !== 'POST') return sendMethodNotAllowed(res, 'GET, POST')

        const body = await readJsonObject(req)
        if (body === BAD_BODY) {
          return sendJson(res, 400, { ok: false, code: 'bad-request', message: '请求正文必须是 JSON 对象。' })
        }
        if (action.startsWith('stations/')) {
          const rest = action.slice('stations/'.length)
          const [stationId, verb] = rest.split('/')
          if (!stationId || !verb) {
            return sendJson(res, 400, { ok: false, code: 'bad-request', message: '用法：stations/<工位>/claim|submit|check|reject|approve|run' })
          }
          if (verb === 'claim') return sendJson(res, 200, { ok: true, ...(await service.claimStation(slug, stationId, body)) })
          if (verb === 'submit') return sendJson(res, 200, { ok: true, ...(await service.submitStation(slug, stationId, body)) })
          if (verb === 'check') return sendJson(res, 200, { ok: true, ...(await service.checkStation(slug, stationId)) })
          if (verb === 'reject') return sendJson(res, 200, { ok: true, ...service.rejectStation(slug, stationId, body.note) })
          if (verb === 'approve') return sendJson(res, 200, { ok: true, ...service.approveStation(slug, stationId, body.note) })
          if (verb === 'run') return sendJson(res, 200, { ok: true, ...(await service.runStation(slug, stationId, body)) })
          return sendJson(res, 404, { ok: false, code: 'not-found', message: `未知工位操作：${verb}` })
        }
        if (action === 'approve') {
          return sendJson(res, 200, { ok: true, ...service.approve(slug, body.stage, body.note) })
        }
        if (action === 'reject') {
          return sendJson(res, 200, { ok: true, ...service.reject(slug, body.stage, body.note) })
        }
        if (action === 'brief') {
          return sendJson(res, 200, { ok: true, ...(await service.writeBrief(slug, body)) })
        }
        if (action === 'chat/ai') {
          try {
            return sendJson(res, 200, { ok: true, ...(await service.runChatAi(slug, body)) })
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            const stack = error instanceof Error ? String(error.stack).split('\n').slice(0, 4).join(' | ') : ''
            return sendJson(res, 500, { ok: false, code: 'chat-ai-failed', message: '对话坞 AI 失败：' + message + (stack ? '（' + stack + '）' : '') })
          }
        }
        if (action === 'chat/cancel') return sendJson(res, 200, { ok: true, ...service.cancelChatAi(slug, body) })
        if (action === 'chat/message') return sendJson(res, 200, { ok: true, ...service.appendChat(slug, body) })
        if (action === 'chat/preview-shot') {
          if (body.withdraw === true) {
            return sendJson(res, 200, { ok: true, ...service.withdrawPreviewShot(slug, body) })
          }
          return sendJson(res, 200, { ok: true, ...service.markPreviewShot(slug, body) })
        }
        // P3：给一镜生成样帧（逐镜引擎 → 成片抽帧 → 现有渲染队列，见 service.previewFrame）。
        // 分镜素材：扫 materials/inbox 导入（见 service.refreshMaterials）
        if (action === 'materials/refresh') return sendJson(res, 200, { ok: true, ...(await service.refreshMaterials(slug, body)) })
        // 派给 PoseHub 做素材（见 service.dispatchPoseHub）
        if (action === 'materials/posehub') return sendJson(res, 200, { ok: true, ...(await service.dispatchPoseHub(slug, body)) })
        if (action === 'preview-frame') return sendJson(res, 200, { ok: true, ...service.previewFrame(slug, body) })
        // 视频模板库：选用 / AI 新建 / 试帧 / 存入 / 放弃 / 软删
        if (action === 'templates/select') return sendJson(res, 200, { ok: true, ...service.selectVideoTemplate(slug, body) })
        if (action === 'templates/generate') return sendJson(res, 200, { ok: true, ...(await service.generateVideoTemplate(slug, body)) })
        if (action === 'templates/job') return sendJson(res, 200, { ok: true, ...service.templateJobStatus(body) })
        if (action === 'templates/trial') return sendJson(res, 200, { ok: true, ...service.renderTemplateTrial(slug, body) })
        if (action === 'templates/save') return sendJson(res, 200, { ok: true, ...service.saveVideoTemplate(slug, body) })
        if (action === 'templates/discard') return sendJson(res, 200, { ok: true, ...service.discardTemplateDraft(body) })
        if (action === 'templates/delete') return sendJson(res, 200, { ok: true, ...service.deleteVideoTemplate(body) })
        if (action === 'chat/state') return sendJson(res, 200, { ok: true, ...service.setChatState(slug, body) })
        if (action === 'chat/preview') {
          // 校验没过不是请求失败：ok 留给传输层，校验结论放 passed（开哥 21:52 看到「校验请求失败 HTTP 200」）
          const out = service.previewChatPatches(slug, body)
          return sendJson(res, 200, { ...out, ok: true, passed: out.ok })
        }
        if (action === 'chat/apply') return sendJson(res, 200, { ok: true, ...(await service.applyChatPatches(slug, body)) })
        if (action === 'copy') {
          return sendJson(res, 200, { ok: true, ...(await service.saveCopyDoc(slug, body.lines, body.note, { review: body.review === true })) })
        }
        if (action === 'copy/sections') return sendJson(res, 200, { ok: true, ...service.setCopySection(slug, body) })
        if (action === 'copy/analyze') {
          return sendJson(res, 200, { ok: true, ...service.analyzeCopyDraft(body.lines) })
        }
        if (action === 'copy/check') {
          return sendJson(res, 200, { ok: true, ...(await service.runCopyCheck(slug)) })
        }
        if (action === 'storyboard') {
          return sendJson(res, 200, {
            ok: true,
            ...(await service.saveStoryboardDoc(slug, body.rows, body.note, { confirm: body.confirm === true })),
          })
        }
        // 画面草稿逐镜批注 / 意图提示（不出新版、不动关卡）
        if (action === 'storyboard/hints') return sendJson(res, 200, { ok: true, ...service.updateShotHints(slug, body) })
        // 成片导演：查看 / 重新导演整片 / 重新导演一镜；成片制作包导出
        if (action === 'director') return sendJson(res, 200, { ok: true, ...(body.mode === 'get' ? service.getDirector(slug) : await service.redirectFilm(slug, body)) })
        if (action === 'final-cut') return sendJson(res, 200, { ok: true, ...(body.mode === 'import' ? await service.importFinalCut(slug, body) : service.getFinalCut(slug)) })
        if (action === 'script/external') return sendJson(res, 200, { ok: true, ...service.scriptExternalList(slug) })
        if (action === 'script/external/new') return sendJson(res, 200, { ok: true, ...service.scriptExternalCreate(slug) })
        if (action === 'script/external/use') return sendJson(res, 200, { ok: true, ...(await service.scriptExternalImport(slug, body.id)) })
        if (action === 'final/handoff') return sendJson(res, 200, { ok: true, ...(await service.createFinalHandoff(slug, body)) })
        if (action === 'final/inbox') return sendJson(res, 200, { ok: true, ...(await service.checkFinalInbox(slug)) })
        if (action === 'brief/export') return sendJson(res, 200, { ok: true, ...(await service.exportFilmBrief(slug, body)) })
        if (action === 'produce') return sendJson(res, 200, { ok: true, ...service.startProduce(slug, body) })
        if (action === 'picture-render') return sendJson(res, 200, { ok: true, ...service.startPictureRender(slug, body) })
        if (action === 'voice') {
          return sendJson(res, 200, { ok: true, ...service.startVoice(slug, body) })
        }
        if (action === 'timeline') {
          if (body.mode === 'build') return sendJson(res, 200, { ok: true, ...(await service.buildTimelineDoc(slug)) })
          return sendJson(res, 200, {
            ok: true,
            ...(await service.saveTimelineDoc(slug, body.scenes, body.note)),
          })
        }
        if (action === 'model') {
          return sendJson(res, 200, {
            ok: true,
            ...(await service.runModel(slug, body.action, body)),
          })
        }
        if (action === 'asset-spec') return sendJson(res, 200, { ok: true, ...(await service.runAssetSpec(slug)) })
        if (action === 'review-samples') return sendJson(res, 200, { ok: true, ...service.recordSampleReview(slug, body) })
        if (action === 'scaffold') return sendJson(res, 200, { ok: true, ...(await service.runScaffold(slug, body)) })
        if (action === 'compose') return sendJson(res, 200, { ok: true, ...(await service.runCompose(slug, body)) })
        if (action === 'contact-sheet') return sendJson(res, 200, { ok: true, ...(await service.runContactSheet(slug, body)) })
        if (action === 'import-assets') return sendJson(res, 200, { ok: true, ...(await service.importAssets(slug, body)) })
        if (action === 'posehub-import') return sendJson(res, 200, { ok: true, ...(await service.importPoseHubAction(slug, body)) })
        if (action === 'template-render') return sendJson(res, 200, { ok: true, ...service.startTemplateRender(slug, body) })
        if (action === 'mix') return sendJson(res, 200, { ok: true, ...service.startMix(slug) })
        if (action === 'render') return sendJson(res, 200, { ok: true, ...service.startRender(slug, body) })
        if (action === 'qc') return sendJson(res, 200, { ok: true, ...(await service.runQcNow(slug)) })
        if (action === 'versions') {
          return sendJson(res, 200, {
            ok: true,
            ...service.setCurrentVersion(slug, body.stage, body.version),
          })
        }
        if (action === 'versions/prune') {
          return sendJson(res, 200, { ok: true, ...service.pruneVersions(slug, body) })
        }
        if (action === 'import-run') {
          return sendJson(res, 200, { ok: true, ...(await service.importRunFrom(slug, body)) })
        }
        return sendJson(res, 404, { ok: false, code: 'not-found', message: `未知操作：${action}` })
      } catch (error) {
        sendFailure(res, error, logger)
      }
    },
    'prefix /projects',
  )

  logger.info('video-workbench: 已注册 /video-workbench/* 路由（bootstrap / projects / settings / doctor）')
}

// ── 协议工具 ──────────────────────────────────────────────────────────────

async function readJsonObject(req) {
  if (!isJsonRequest(req)) return BAD_BODY
  const text = await readBoundedBody(req)
  if (text === null) return BAD_BODY
  try {
    const value = text.trim() === '' ? {} : JSON.parse(text)
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? value : BAD_BODY
  } catch {
    return BAD_BODY
  }
}

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

function sendMethodNotAllowed(res, allow) {
  res.statusCode = 405
  res.setHeader('allow', allow)
  res.end()
}

function isJsonRequest(req) {
  const essence = String(req.headers['content-type'] ?? '')
    .split(';', 1)[0]
    .trim()
    .toLowerCase()
  return essence === 'application/json'
}

async function readBoundedBody(req) {  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > MAX_BODY_BYTES) {
      req.resume()
      return null
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, size).toString('utf8')
}

/**
 * 统一失败文案（Hark 2026-12-09）：中文前缀 + 原始错误（英文异常也附在中文后面），覆盖所有接口。
 * @param {unknown} error
 * @returns {{ code: string, message: string, hasChinese: boolean }}
 */
export function describeFailure(error) {
  const message = error instanceof Error ? error.message : String(error ?? '')
  const code = error && typeof error === 'object' && typeof error.code === 'string' ? error.code : 'operation-failed'
  const hasChinese = /[\u4e00-\u9fff]/u.test(message)
  const detail = message.trim() === '' ? '' : '：' + message.trim()
  return { code, message: hasChinese ? message : '工作台操作未完成，请查看宿主日志' + detail, hasChinese }
}

/**
 * 失败响应：中文前缀 + 原始错误（英文错误也附在中文后面）。
 */
function sendFailure(res, error, logger) {
  const { message, hasChinese, code } = describeFailure(error)
  if (!hasChinese) logger.error('video-workbench route failure:', error)
  sendJson(res, 400, { ok: false, code, message })
}
