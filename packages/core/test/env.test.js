/** 环境注入：Windows 上 C 盘一字节都不写；其他平台落到 home 下。 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  DEFAULT_ROOTS,
  IS_WINDOWS,
  childEnv,
  ensureRoots,
  isAllowedTarget,
  resolveRoots,
} from '../src/env.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

test('默认根目录随平台走：Windows 落 E 盘，其他平台落 home 下', () => {
  if (IS_WINDOWS) {
    assert.match(DEFAULT_ROOTS.projectsRoot.replace(/\\/g, '/'), /^E:\//i)
    assert.match(DEFAULT_ROOTS.cacheRoot.replace(/\\/g, '/'), /^E:\//i)
    assert.match(DEFAULT_ROOTS.playwrightBrowsersPath.replace(/\\/g, '/'), /^E:\//i)
  } else {
    assert.ok(
      DEFAULT_ROOTS.projectsRoot.startsWith(homedir()),
      `非 Windows 应落在 home 下，实际 ${DEFAULT_ROOTS.projectsRoot}`,
    )
    assert.ok(DEFAULT_ROOTS.cacheRoot.startsWith(homedir()))
  }
})

test('resolveRoots 支持覆盖，且缓存目录全部落在 cacheRoot 下', () => {
  const base = makeTempDir('env-roots-resolve')
  try {
    const cacheRoot = join(base, 'cache')
    const roots = resolveRoots({ cacheRoot })
    assert.equal(roots.cacheRoot, cacheRoot)
    for (const key of ['TEMP', 'TMP', 'PIP_CACHE_DIR', 'npm_config_cache', 'YARN_CACHE_FOLDER', 'HF_HOME']) {
      assert.ok(
        roots.cacheDirs[key].startsWith(cacheRoot),
        `${key} 没指向 cacheRoot：${roots.cacheDirs[key]}`,
      )
    }
  } finally {
    cleanTempDir(base)
  }
})

test('childEnv 把缓存类变量全部改写进 cacheRoot，并注入 VWB_*', () => {
  const base = makeTempDir('env-child')
  try {
    const roots = resolveRoots({ cacheRoot: join(base, 'cache') })
    const env = childEnv({ PATH: '/usr/bin', TEMP: 'C:/Users/x/Temp', TMP: '/tmp' }, roots)
    for (const key of ['TEMP', 'TMP', 'PIP_CACHE_DIR', 'PLAYWRIGHT_BROWSERS_PATH', 'npm_config_cache']) {
      assert.ok(
        env[key].startsWith(roots.cacheRoot) ||
          env[key] === roots.playwrightBrowsersPath,
        `${key} 没被重定向：${env[key]}`,
      )
    }
    assert.equal(env.PATH, '/usr/bin', '必须保留父进程 PATH')
    assert.equal(env.VWB_CACHE_ROOT, roots.cacheRoot)
    assert.equal(env.PYTHONUTF8, '1', '中文 Windows 上必须强制 python 用 UTF-8 读文件')
    assert.equal(env.PYTHONIOENCODING, 'utf-8')
  } finally {
    cleanTempDir(base)
  }
})

test('ensureRoots 真的把目录建出来', () => {
  const root = makeTempDir('env-ensure')
  try {
    const roots = resolveRoots({ projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') })
    const created = ensureRoots(roots)
    for (const dir of created) assert.ok(existsSync(dir), `没建出来：${dir}`)
  } finally {
    cleanTempDir(root)
  }
})

test('isAllowedTarget：Windows 拦 C 盘放行 E 盘；其他平台一律放行', () => {
  if (IS_WINDOWS) {
    assert.equal(isAllowedTarget('C:/Users/x/a.txt'), false)
    assert.equal(isAllowedTarget('E:/a/b.txt'), true)
    assert.equal(isAllowedTarget('relative/path'), true)
    // 直接用 win32 判定，避免把 /home/x 误判成盘符路径
    assert.equal(isAllowedTarget('\\\\server\\share\\a.txt'), true)
  } else {
    assert.equal(isAllowedTarget('/tmp/a.txt'), true)
    assert.equal(isAllowedTarget('C:/Users/x/a.txt'), true)
  }
})
