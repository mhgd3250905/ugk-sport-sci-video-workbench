/**
 * 工位卡 station.json 里 inputs/outputs 的写法是给人看的描述，不全是路径（Hark 审 2026-12-09）：
 *   "voice/zh/NN-key.wav + .words.json"、"out/<name>.mp4"、"qc.json + 6 帧拼图"、
 *   "script.json（已定稿）"、"timing.json（可选）"、"PoseHub 动作目录"、"分支提交"。
 * 原来按整串当路径：S06/S11/S12/S14 交件时一个文件都找不到（直接拒绝交件），任务包把
 * 「script.json（已定稿）」报成缺。这里把描述拆成「路径（可带通配）」和「非文件输入」两类。
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, posix } from 'node:path'

const PATH_RE = /^[A-Za-z0-9_.<>\-/]+$/

function looksLikePath(token) {
  if (!PATH_RE.test(token)) return false
  return token.includes('/') || /\.[A-Za-z0-9]+$/.test(token)
}

/** 文件名里的占位（<name>、NN、key）→ 正则。 */
function nameRegex(base) {
  const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = escaped
    .replace(/<[^>]+>/g, '.+')
    .replace(/NN/g, '\\d{2}')
    .replace(/\bkey\b/g, '[a-z0-9][a-z0-9-]*')
  return new RegExp(`^${pattern}$`)
}

function hasPlaceholder(base) {
  return /<[^>]+>|NN|\bkey\b/.test(base)
}

/**
 * 拆一条描述。
 * @returns {{paths: string[], nonFile: string[], optional: boolean}}
 *   paths 是相对项目目录的路径（可带占位/目录，用 expandRef 展开）。
 */
export function parseRef(spec) {
  const raw = String(spec ?? '').trim()
  const optional = /可选|optional/i.test(raw)
  const cleaned = raw.replace(/（[^）]*）|\([^)]*\)/g, '').trim()
  const paths = []
  const nonFile = []
  let lastPath = null
  for (const part of cleaned.split(/\s*\+\s*/)) {
    const token = part.trim()
    if (!token) continue
    if (token.startsWith('.') && lastPath && looksLikePath(`x${token}`)) {
      // 「voice/zh/NN-key.wav + .words.json」：同目录同名换后缀
      const dir = posix.dirname(lastPath)
      const stem = posix.basename(lastPath).replace(/\.[A-Za-z0-9]+$/, '')
      paths.push(`${dir}/${stem}${token}`)
      continue
    }
    if (looksLikePath(token)) {
      paths.push(token)
      lastPath = token
    } else {
      nonFile.push(token)
    }
  }
  return { paths, nonFile, optional }
}

/** 把一条路径（可带占位、可是目录）展开成项目里实际存在的相对路径。 */
export function expandRef(projectDir, rel) {
  const clean = rel.replace(/\/+$/, '')
  const base = posix.basename(clean)
  if (!hasPlaceholder(base)) {
    return existsSync(join(projectDir, clean)) ? [clean] : []
  }
  const dir = posix.dirname(clean)
  const abs = join(projectDir, dir)
  if (!existsSync(abs) || !statSync(abs).isDirectory()) return []
  const re = nameRegex(base)
  return readdirSync(abs)
    .filter((name) => re.test(name))
    .sort()
    .map((name) => (dir === '.' ? name : `${dir}/${name}`))
}

