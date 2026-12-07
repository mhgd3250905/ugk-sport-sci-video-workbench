/**
 * 插件宿主入口。
 *
 * 职责刻意保持很小（薄适配）：
 *  1. 从 Config 里拿根目录与默认设置；
 *  2. 注册 `/video-workbench/*` HTTP 路由（已过 connection 信任围栏）；
 *  3. 把所有业务逻辑委托给 `packages/core`（纯 Node，不依赖 DSH）。
 *
 * 之所以不在这里写业务：开哥要「以后别的模型也能接手」，所以任何能跑 Node 的
 * 环境都应该能用 `vwb` CLI 做完一期；插件只是把同一套 core 暴露成界面。
 */
import { createService } from './host/service.js'
import { registerRoutes } from './host/routes.js'

export const name = 'video-workbench'

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{projectsRoot?: string, cacheRoot?: string, workbenchVersion?: string}} [config]
 */
export function apply(ctx, config = {}) {
  const logger = ctx.logger ?? console
  const service = createService({ config, logger })

  registerRoutes(ctx, { service, logger })

  logger.info(
    `video-workbench: 已挂载 /video-workbench/*（项目根 ${service.roots.projectsRoot}，core 版本 ${service.coreVersion}）`,
  )
}
