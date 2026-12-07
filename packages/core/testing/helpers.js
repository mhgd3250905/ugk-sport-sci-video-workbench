/**
 * 测试辅助：所有临时目录都落在 E 盘（C 盘一字节都不写）。
 */
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { stamp } from '../src/atomic.js'

/**
 * 测试根目录：可用 VWB_TEST_ROOT 覆盖。
 * Windows 默认落 E 盘（本机 C 盘余量紧张）；其他平台落系统临时目录——
 * 绝不把 `E:/…` 这种盘符路径当相对路径，否则 Linux 上会在包内建出名为 `E:` 的目录。
 */
function defaultTestRoot() {
  if (process.env.VWB_TEST_ROOT) return process.env.VWB_TEST_ROOT
  if (process.platform === 'win32') {
    return 'E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/_scratch/core-tests'
  }
  return join(tmpdir(), 'vwb-core-tests')
}

export const TEST_ROOT = resolve(defaultTestRoot())

/** 建一个独立的测试目录，返回路径。 */
export function makeTempDir(label = 'case') {
  const dir = join(TEST_ROOT, `${label}-${stamp()}-${Math.random().toString(16).slice(2, 8)}`)
  mkdirSync(dir, { recursive: true })
  return dir
}

/** 清理测试目录。 */
export function cleanTempDir(dir) {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true })
}

/** 收集 CLI 输出。 */
export function captureIo() {
  /** @type {string[]} */
  const outLines = []
  /** @type {string[]} */
  const errLines = []
  return {
    io: {
      out: (line) => outLines.push(String(line)),
      err: (line) => errLines.push(String(line)),
    },
    stdout: () => outLines.join('\n'),
    stderr: () => errLines.join('\n'),
    clear: () => {
      outLines.length = 0
      errLines.length = 0
    },
  }
}
