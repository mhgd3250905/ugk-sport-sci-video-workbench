/**
 * core 的桥。
 *
 * 通过**工作区包名** `@ugk/vwb-core` 引用（不再用 `../../core/src/index.js` 相对路径）：
 *  - 仓库里跑测试/构建：pnpm workspace 把 packages/core 链接成依赖；
 *  - profile 里 link 安装：Node 从插件的真实路径向上找 node_modules，仍然命中
 *    仓库内的 workspace 链接，所以两条路都能解析。
 *
 * 这样 Web 端与 CLI 端跑的是同一份代码，不会出现"界面一个口径、命令行另一个口径"。
 */
import * as core from '@ugk/vwb-core'

export { core }
export const coreVersion = '0.1.0'
