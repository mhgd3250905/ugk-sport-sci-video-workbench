/**
 * P3 分镜预览：从项目里的候选图片路径挑出一张「关键帧 / 样帧」。
 *
 * 纯函数（可单测）：输入全部是相对路径字符串，不碰文件系统；路径一律用 `/` 分隔。
 * 扫描优先级（Hark 2026-12-09 改单）：
 *   1) render/template/frames/<id>-*.png|jpg
 *   2) out/frames/<id>-*.png|jpg
 *   3) assets/frames/<id>-*.png|jpg
 *   4) assets/<asset>.png|jpg（素材封面 / 交付文件兜底）
 * 同一目录命中多张时按文件名排序取第一张（带数字排序，f0010 不排到 f0002 前）。
 */

const IMAGE_RE = /\.(png|jpe?g)$/i

/** 前三个目录：文件名必须以 `<id>-` 开头（`<id>` 原样比较，区分大小写）。 */
export const FRAME_DIRS = Object.freeze(['render/template/frames', 'out/frames', 'assets/frames'])

/** 兜底目录：`assets/<asset>.png|jpg`（只认顶层、扩展名不区分大小写）。 */
export const ASSET_DIR = 'assets'

function normalize(value) {
  return String(value ?? '').trim().replace(/\\/g, '/')
}

function isImagePath(rel) {
  return IMAGE_RE.test(rel)
}

/** 数字友好的排序：把连续数字切成数值比较，`f0010` > `f0002`。 */
export function compareFramePaths(a, b) {
  const left = String(a ?? '')
  const right = String(b ?? '')
  return left.localeCompare(right, 'zh-Hans-CN', { numeric: true, sensitivity: 'base' })
}

/**
 * 从文件清单里挑出这一镜的样帧相对路径。
 *
 * @param {{ id?: string, asset?: string, files?: string[] }} input
 *   id：镜 key（storyboard 的 scene）；asset：镜的素材 id；files：项目内候选图片相对路径。
 * @returns {string | null}
 */
export function pickFrameRel(input = {}) {
  const id = normalize(input.id)
  const asset = normalize(input.asset)
  const files = Array.isArray(input.files) ? input.files.map(normalize).filter(isImagePath) : []
  if (files.length === 0) return null

  if (id !== '') {
    const prefix = `${id}-`
    for (const dir of FRAME_DIRS) {
      const bucket = files
        .filter((rel) => {
          const slash = rel.lastIndexOf('/')
          if (slash < 0) return false
          if (rel.slice(0, slash) !== dir) return false
          return rel.slice(slash + 1).startsWith(prefix)
        })
        .sort(compareFramePaths)
      if (bucket.length > 0) return bucket[0]
    }
  }

  if (asset !== '') {
    const wanted = asset.toLowerCase()
    const hits = files
      .filter((rel) => {
        const slash = rel.lastIndexOf('/')
        if (slash < 0 || rel.slice(0, slash) !== ASSET_DIR) return false
        const base = rel.slice(slash + 1)
        const dot = base.lastIndexOf('.')
        return (dot < 0 ? base : base.slice(0, dot)).toLowerCase() === wanted
      })
      .sort(compareFramePaths)
    if (hits.length > 0) return hits[0]
  }
  return null
}

/**
 * 把「每镜的 id / asset」批量套到候选文件清单上。
 *
 * @param {{ id?: string, asset?: string }[]} shots
 * @param {string[]} files
 * @returns {Record<string, string>} id → frameRel（没命中的镜不出现）
 */
export function mapFrameRels(shots, files) {
  const out = {}
  for (const shot of Array.isArray(shots) ? shots : []) {
    const id = normalize(shot?.id)
    if (id === '') continue
    const rel = pickFrameRel({ id, asset: shot?.asset, files })
    if (rel) out[id] = rel
  }
  return out
}
