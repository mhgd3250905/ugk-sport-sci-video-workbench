/**
 * 测试辅助：所有临时目录都落在 E 盘（C 盘一字节都不写）。
 */
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { stamp } from '../src/atomic.js'

/** 测试根目录：可用 VWB_TEST_ROOT 覆盖，默认 E 盘。 */
export const TEST_ROOT = resolve(
  process.env.VWB_TEST_ROOT ?? 'E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/_scratch/core-tests',
)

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
