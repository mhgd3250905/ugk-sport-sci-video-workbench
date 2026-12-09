/**
 * PoseHub 来源（正式动作素材库入口）——Hark 2026-12-08 定。
 *
 * 结构（线上）：
 *  - 通道：`https://media.uuugk.win/pack/channels/{dev,beta,stable}.json`
 *    → 指向当前 pack 的 catalog（带 `catalog_sha256`）
 *  - catalog：每个动作有 `id`、`nameZh`、`muscleGroups`、`equipment`、`revision`、`files.video.{downloadUrl,sha256}`
 *  - 媒体地址：`pack/r2-v1/media/<id>/<rev>/<id>.rgb-alpha.mp4`，**版本号固定不变**
 *
 * 规则：
 *  - 输入只写 `id@rev`（rev 可以用 `r2-v20` 或完整 `t-wall-handstand-hold-r2-v20`），
 *    另可 `--pack r2-v39` 指定历史 pack；**绝不静默换最新版**
 *  - 读 catalog 先校验 `catalog_sha256`（通道里有）；历史 pack 没有公布 sha 时如实标 `catalogShaPinned: false`
 *  - 下载后校验文件 sha256（catalog 里有）；没有 sha 就下载→算 sha→记 gaps（这里返回 `sha256Unverified`）
 *  - revision 字段写 `PoseHub <pack> <rev> catalog <catalog sha>`，以后可复查
 *  - 只读：不改 PoseHub 仓库、不切指针、不上传
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson } from './atomic.js'
import { importRgbAlphaClip, updatePoseManifest } from './import-assets.js'

/** PoseHub 线上常量。 */
export const POSEHUB = Object.freeze({
  channelsBase: 'https://media.uuugk.win/pack/channels',
  packsBase: 'https://media.uuugk.win/pack',
  mediaBase: 'https://media.uuugk.win/pack/r2-v1',
})

/** 通道名（不写就用 stable）。 */
export const POSEHUB_CHANNELS = Object.freeze(['dev', 'beta', 'stable'])

/** 读一个通道清单。 */
export async function readChannel(name = 'stable') {
  const url = `${POSEHUB.channelsBase}/${name}.json`
  const body = await fetchJson(url)
  if (!body?.pack || !body?.catalog) throw new Error(`通道 ${name} 格式不对（缺 pack/catalog）：${url}`)
  return { ...body, channelUrl: url, channel: name }
}

/**
 * 读 catalog。
 *
 * @param {{channel?: string, pack?: string, localFile?: string, fetchImpl?: typeof fetch}} [options]
 */
export async function loadCatalog(options = {}) {
  if (options.localFile) {
    if (!existsSync(options.localFile)) throw new Error(`catalog 文件不存在：${options.localFile}`)
    const catalog = readJson(options.localFile, null)
    if (!catalog?.actions) throw new Error(`不是 catalog：${options.localFile}`)
    return {
      catalog,
      pack: catalog.pack ?? options.pack ?? '',
      catalogSha: sha256OfBuffer(readFileSync(options.localFile)),
      catalogShaPinned: false,
      catalogUrl: options.localFile,
      channel: options.channel ?? null,
    }
  }
  // pack 若是通道名（dev/beta/stable），按通道处理，避免拼成 /pack/stable/catalog.json 这种 404
  const packIsChannel = POSEHUB_CHANNELS.includes(String(options.pack ?? ''))
  // 指定了 pack 就直接按 pack 拉（历史 pack 用这个）
  if (options.pack && !packIsChannel) {
    const url = `${POSEHUB.packsBase}/${options.pack}/catalog.json`
    const { catalog, rawBytes } = await fetchJsonWithText(url, options.fetchImpl)
    if (!catalog?.actions) throw new Error(`不是 catalog：${url}`)
    return {
      catalog,
      pack: options.pack,
      catalogSha: sha256OfBuffer(rawBytes),
      // 历史 pack 没有公布在通道上的 sha，只能自己算，如实标未 pin
      catalogShaPinned: false,
      catalogUrl: url,
      channel: null,
    }
  }
  const channel = await readChannel(options.channel ?? (packIsChannel ? String(options.pack) : 'stable'))
  const { catalog, rawBytes } = await fetchJsonWithText(channel.catalog, options.fetchImpl)
  if (!catalog?.actions) throw new Error(`不是 catalog：${channel.catalog}`)
  // catalog_sha256 是对**原始字节**算的：response.text() 会做编码归一，必须用 arrayBuffer
  const actual = sha256OfBuffer(rawBytes)
  const pinned = actual === channel.catalog_sha256
  if (!pinned) {
    throw new Error(
      `catalog sha256 校验不过（通道 ${channel.channel}，${channel.pack}）：期望 ${channel.catalog_sha256}，实算 ${actual}`,
    )
  }
  return {
    catalog,
    pack: channel.pack,
    catalogSha: channel.catalog_sha256,
    catalogShaPinned: true,
    catalogUrl: channel.catalog,
    channel: channel.channel,
  }
}

/** 解析 `id@rev`。 */
export function parseActionRef(text) {
  const raw = String(text ?? '').trim()
  if (!raw) throw new Error('动作引用不能为空，格式：id@rev（如 t-frog-stand@r2-v24）')
  const at = raw.indexOf('@')
  if (at <= 0) return { id: raw, rev: null }
  return { id: raw.slice(0, at), rev: raw.slice(at + 1) || null }
}

/**
 * 在 catalog 里按 id + rev 精确找动作；**找不到就报错，不回退到最新版**。
 *
 * @param {{actions: any[]}} catalog
 * @param {string} id
 * @param {string | null} rev
 */
export function findAction(catalog, id, rev) {
  const actions = Array.isArray(catalog?.actions) ? catalog.actions : []
  const action = actions.find((item) => item.id === id)
  if (!action) throw new Error(`PoseHub 库里没有这个动作 id：${id}`)
  if (!rev) return action
  const candidates = [action.revision, action.mediaRevision, action.sourceRevision, action.packRevision].filter(Boolean)
  const matched = candidates.some((value) => String(value) === rev || String(value).endsWith(`-${rev}`) || String(value) === `r2-v1-${rev}`)
  if (!matched) {
    throw new Error(
      `动作 ${id} 在 pack ${catalog.pack ?? '?'} 里没有 rev=${rev}（当前 revision=${action.revision}）。` +
        '请用 --pack 指定包含该版本的历史 pack，不能静默换最新版。',
    )
  }
  if (action.files?.video?.status && action.files.video.status !== 'ready') {
    throw new Error(`动作 ${id} 的媒体还没 ready（status=${action.files.video.status}）`)
  }
  return action
}

/** 搜索 catalog（素材页浏览用）。 */
export function searchCatalog(catalog, query, limit = 50) {
  const text = String(query ?? '').trim().toLowerCase()
  const actions = Array.isArray(catalog?.actions) ? catalog.actions : []
  const picked = text
    ? actions.filter((action) => {
        const haystack = [
          action.id,
          action.nameZh,
          action.nameEn,
          ...(action.muscleGroups ?? []),
          ...(action.muscleGroupsZh ?? []),
          ...(action.equipment ?? []),
          ...(action.equipmentZh ?? []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(text)
      })
    : actions
  return picked.slice(0, limit).map((action) => ({
    id: action.id,
    nameZh: action.nameZh ?? '',
    nameEn: action.nameEn ?? '',
    revision: action.revision ?? '',
    mediaRevision: action.mediaRevision ?? '',
    muscleGroupsZh: action.muscleGroupsZh ?? action.muscleGroups ?? [],
    equipmentZh: action.equipmentZh ?? action.equipment ?? [],
    frames: action.rhythm?.frames ?? null,
    fps: action.rhythm?.fps ?? null,
    mediaBytes: action.files?.video?.bytes ?? null,
    mediaSha: action.files?.video?.sha256 ?? null,
    downloadUrl: action.files?.video?.downloadUrl ?? null,
  }))
}

/** 下载并校验 sha256；没有 sha 时返回 unverified（调用方写 gaps）。 */
export async function downloadVerified(url, destFile, expectedSha) {
  mkdirSync(join(destFile, '..'), { recursive: true })
  const response = await fetch(url)
  if (!response.ok) throw new Error(`下载失败 ${response.status}：${url}`)
  const buffer = Buffer.from(await response.arrayBuffer())
  writeFileSync(destFile, buffer)
  const actual = sha256OfBuffer(buffer)
  if (!expectedSha) return { ok: true, actual, unverified: true }
  return { ok: actual === expectedSha, expected: expectedSha, actual, unverified: false }
}

/**
 * 从 PoseHub 导入一个动作到 assets/。
 *
 * @param {object} options
 * @param {string} options.ref `id@rev`
 * @param {string} [options.pack] 历史 pack（如 r2-v39）
 * @param {string} [options.channel] 通道（默认 stable）
 * @param {string} options.assetsDir
 * @param {number} [options.start] 起始源帧
 * @param {number} [options.count] 取多少帧
 * @param {number} [options.step] 每隔几帧取一帧
 * @param {number} [options.fps] pose.json 里写的 fps（默认 30/step）
 * @param {any} [options.roots]
 * @param {(line: string) => void} [options.onLog]
 */
export async function importPoseHubAction(options) {
  const { id, rev } = parseActionRef(options.ref)
  const loaded = await loadCatalog({ channel: options.channel, pack: options.pack })
  const action = findAction(loaded.catalog, id, rev)
  const video = action.files?.video
  if (!video?.downloadUrl) throw new Error(`动作 ${id} 没有媒体下载地址（files.video 缺失）`)
  const step = Number(options.step) || 2
  const startFrame = Number.isFinite(options.start) ? Number(options.start) : null
  const count = Number.isFinite(options.count) ? Number(options.count) : null
  const mediaRevision = action.mediaRevision ?? action.revision ?? rev ?? ''

  options.onLog?.(
    `PoseHub：pack ${loaded.pack}${loaded.catalogShaPinned ? '' : '（历史 pack，catalog sha 本地自算）'} · ${id}@${mediaRevision}`,
  )
  const staging = join(options.assetsDir, '.posehub-download')
  mkdirSync(staging, { recursive: true })
  const dest = join(staging, video.assetName ?? `${id}.rgb-alpha.mp4`)
  const download = await downloadVerified(video.downloadUrl, dest, video.sha256)
  if (!download.ok && !download.unverified) {
    throw new Error(`动作 ${id} 下载 sha256 不一致：期望 ${download.expected}，实际 ${download.actual}`)
  }
  if (download.unverified) {
    options.onLog?.(`⚠️ catalog 里没有 ${id} 的媒体 sha256，已下载并算出：${download.actual}（记 gaps）`)
  }

  const result = await importRgbAlphaClip({
    id,
    video: dest,
    assetsDir: options.assetsDir,
    startFrame: startFrame ?? undefined,
    count: count ?? undefined,
    step,
    hands: options.hands !== false,
    revision: `PoseHub ${loaded.pack} ${mediaRevision} catalog ${loaded.catalogSha}${loaded.catalogShaPinned ? '' : ' (sha 本地自算)'}`,
    ffmpeg: options.ffmpeg,
    roots: options.roots,
    onLog: options.onLog,
  })
  result.entry.name = action.nameZh ?? id
  result.entry.mediaRevision = mediaRevision
  result.entry.catalogSha = loaded.catalogSha
  result.entry.pack = loaded.pack
  result.entry.url = video.downloadUrl
  result.entry.mediaSha256 = video.sha256 ?? download.actual
  rmSync(dest, { force: true })
  updatePoseManifest(options.assetsDir, [result])
  return {
    id,
    pack: loaded.pack,
    rev: mediaRevision,
    catalogSha: loaded.catalogSha,
    catalogShaPinned: loaded.catalogShaPinned,
    entry: result.entry,
    hands: result.entry.hands?.length ?? 0,
  }
}

function sha256OfBuffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex')
}

function sha256OfString(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

async function fetchJson(url, fetchImpl) {
  const impl = fetchImpl ?? fetch
  const response = await impl(url)
  if (!response.ok) throw new Error(`取 ${url} 失败：HTTP ${response.status}`)
  return response.json()
}

/** 取 JSON 同时保留原始文本（catalog_sha256 是对原始字节算的）。 */
async function fetchJsonWithText(url, fetchImpl) {
  const impl = fetchImpl ?? fetch
  const response = await impl(url)
  if (!response.ok) throw new Error(`取 ${url} 失败：HTTP ${response.status}`)
  const rawBytes = Buffer.from(await response.arrayBuffer())
  const catalog = JSON.parse(rawBytes.toString('utf8'))
  return { catalog, rawBytes }
}