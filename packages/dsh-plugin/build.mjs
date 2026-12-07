/**
 * 构建插件的前端产物。
 *
 * 两件事：
 *  1. `client.js` —— DSH 浏览器模块加载器要的形态：
 *     `window.__ModuleLoader__.load({ id, factory(require){ ... } })`。
 *     `react` 保持 external（运行时由 DSH 模块表提供），所以这里用 CJS 打包再套壳。
 *  2. `dev/preview.build.js` —— 独立预览页（带 react + react-dom，含 mock 数据），
 *     没有 DSH 令牌时用它截图。
 *
 * 用法：
 *   node packages/dsh-plugin/build.mjs            # 只构建 client.js
 *   node packages/dsh-plugin/build.mjs --preview  # 同时构建 dev 预览
 */
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pkg = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'))
const withPreview = process.argv.includes('--preview')

const shared = {
  bundle: true,
  logLevel: 'silent',
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  loader: { '.css': 'text' },
  legalComments: 'none',
  charset: 'utf8',
}

/** 1) Client 产物：CJS + react external，再套 __ModuleLoader__ 外壳。 */
async function buildClient() {
  const result = await build({
    ...shared,
    entryPoints: [join(here, 'client-src', 'index.jsx')],
    format: 'cjs',
    platform: 'browser',
    target: ['chrome120'],
    external: ['react'],
    write: false,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const code = result.outputFiles[0].text
  const artifact = [
    `/* ${pkg.name} · 由 packages/dsh-plugin/build.mjs 生成，请勿手改 */`,
    'window.__ModuleLoader__.load({',
    `  id: ${JSON.stringify(pkg.name)},`,
    '  factory(require) {',
    '    const module = { exports: {} };',
    '    const exports = module.exports;',
    code,
    '    return module.exports;',
    '  },',
    '});',
    '',
  ].join('\n')
  const file = join(here, 'client.js')
  writeFileSync(file, artifact, 'utf8')
  return { file, bytes: Buffer.byteLength(artifact) }
}

/** 2) Dev 预览：IIFE + 自带 react/react-dom。 */
async function buildPreview() {
  const result = await build({
    ...shared,
    entryPoints: [join(here, 'dev', 'preview.jsx')],
    outfile: join(here, 'dev', 'preview.build.js'),
    format: 'iife',
    platform: 'browser',
    target: ['chrome120'],
    define: { 'process.env.NODE_ENV': '"development"' },
  })
  void result
  const file = join(here, 'dev', 'preview.build.js')
  const bytes = readFileSync(file).byteLength
  return { file, bytes }
}

const client = await buildClient()
console.log(`✓ client.js  ${(client.bytes / 1024).toFixed(1)} KB  ${client.file}`)
if (withPreview) {
  const preview = await buildPreview()
  console.log(`✓ preview    ${(preview.bytes / 1024).toFixed(1)} KB  ${preview.file}`)
}
