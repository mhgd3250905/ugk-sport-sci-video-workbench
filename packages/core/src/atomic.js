/**
 * 小工具：原子 JSON 读写、目录创建、时间戳。
 * 所有落盘都必须原子，避免进程被杀时留下半个 JSON。
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

/** 统一时间戳（ISO，毫秒）。 */
export function nowIso() {
  return new Date().toISOString()
}

/** 目录创建（幂等）。 */
export function ensureDir(dir) {
  mkdirSync(dir, { recursive: true })
  return dir
}

/** 读 JSON，缺失或损坏时返回 fallback。 */
export function readJson(file, fallback = undefined) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

/**
 * 原子写 JSON：先写 .tmp 再 rename，rename 在同盘上是原子的。
 * @param {string} file
 * @param {unknown} value
 */
export function writeJson(file, value) {
  ensureDir(dirname(file))
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
  renameSync(tmp, file)
  return file
}

/**
 * 原子写文本。
 * @param {string} file
 * @param {string} text
 */
export function writeText(file, text) {
  ensureDir(dirname(file))
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, text, 'utf8')
  renameSync(tmp, file)
  return file
}

/** 只追加文本（日志用，不需要原子）。 */
export function appendText(file, text) {
  ensureDir(dirname(file))
  writeFileSync(file, text, { encoding: 'utf8', flag: 'a' })
  return file
}

/** 读文本，缺失返回空串（用于解析人写的 Markdown）。 */
export function readFileSyncText(file) {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

/** 生成短 id（8 位十六进制）。 */
export function shortId() {
  return createHash('sha1').update(`${Date.now()}:${Math.random()}`).digest('hex').slice(0, 8)
}

/**
 * 用于「渲染队列用」的可读时间戳：20261208-004512
 */
export function stamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('')
}

/** 安全删除目录（仅用于测试与显式清理）。 */
export function removeDir(dir) {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true })
}

/** 拼路径的简写。 */
export function p(...parts) {
  return join(...parts)
}
