/** 环境注入：C 盘一字节都不写。 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { DEFAULT_ROOTS, childEnv, ensureRoots, isAllowedTarget, resolveRoots } from '../src/env.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

test('默认根目录都在 E 盘', () => {
  assert.match(DEFAULT_ROOTS.projectsRoot, /^E:\//i)
  assert.match(DEFAULT_ROOTS.cacheRoot, /^E:\//i)
  assert.match(DEFAULT_ROOTS.playwrightBrowsersPath, /^E:\//i)
})

test('resolveRoots 支持覆盖，并且缓存目录全部落在 cacheRoot 下', () => {
  const cacheRoot = 'E:/tmp-cache'
  const roots = resolveRoots({ cacheRoot })
  assert.equal(roots.cacheRoot.replace(/\\/g, '/'), 'E:/tmp-cache')
  for (const key of ['TEMP', 'TMP', 'PIP_CACHE_DIR', 'npm_config_cache', 'YARN_CACHE_FOLDER', 'HF_HOME']) {
    assert.match(
      roots.cacheDirs[key].replace(/\\/g, '/'),
      /^E:\/tmp-cache\//,
      `${key} 没指向 cacheRoot：${roots.cacheDirs[key]}`,
    )
  }
  assert.match(roots.cacheDirs.PLAYWRIGHT_BROWSERS_PATH.replace(/\\/g, '/'), /^E:\/DevCaches\/playwright$/)
})

test('childEnv 把 5 个关键变量全部改写进 E 盘，并注入 VWB_*', () => {
  const roots = resolveRoots({ cacheRoot: 'E:/x/cache' })
  const env = childEnv({ PATH: 'C:/windows', TEMP: 'C:/Users/x/Temp', TMP: 'C:/Users/x/Temp' }, roots)
  for (const key of ['TEMP', 'TMP', 'PIP_CACHE_DIR', 'PLAYWRIGHT_BROWSERS_PATH', 'npm_config_cache']) {
    assert.match(env[key].replace(/\\/g, '/'), /^E:\//i, `${key} 仍在 C 盘：${env[key]}`)
  }
  assert.equal(env.PATH, 'C:/windows', '必须保留父进程 PATH')
  assert.equal(env.VWB_CACHE_ROOT.replace(/\\/g, '/'), 'E:/x/cache')
})

test('ensureRoots 真的把目录建出来', () => {
  const root = makeTempDir('env-roots')
  try {
    const roots = resolveRoots({ projectsRoot: root, cacheRoot: `${root}/cache` })
    const created = ensureRoots(roots)
    for (const dir of created) assert.ok(existsSync(dir), `没建出来：${dir}`)
  } finally {
    cleanTempDir(root)
  }
})

test('isAllowedTarget：拦 C 盘、放行 E 盘', () => {
  assert.equal(isAllowedTarget('C:/Users/x/a.txt'), false)
  assert.equal(isAllowedTarget('E:/a/b.txt'), true)
  assert.equal(isAllowedTarget('relative/path'), true)
})
