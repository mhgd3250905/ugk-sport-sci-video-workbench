/**
 * core 的桥。
 *
 * 插件装在 profile 里是 `link:` 到本仓库目录，所以相对导入会解析到仓库里的
 * `packages/core`。这样 Web 端与 CLI 端跑的是同一份代码，不会出现"界面一个口径、
 * 命令行另一个口径"。
 *
 * 注意：打包分发时这里要换成对 `@ugk/vwb-core` 的依赖声明。当前是本地 link 安装，
 * 相对路径是有意的选择（见 docs/DETAIL.md 的「限制」）。
 */
import * as core from '../../core/src/index.js'

export { core }
export const coreVersion = '0.1.0'
