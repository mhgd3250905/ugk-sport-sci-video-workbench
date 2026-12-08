/**
 * W9 工位检查器：S04-assets（素材选取与新做单）。
 *
 * 逐条实现 `stations/S04-assets/STATION.md` §7.1 的机器检查：
 *  coverage / version-pinned / catalog-exists / reuse-check / id-format /
 *  spec-fields / no-vague / numbers / sec-frames / pair-aligned /
 *  keypoints-needed / sample-gate / round-limit / arrival / kp-name。
 *
 * 口径：
 *  - 模型工位：`assets.json` / `asset-spec.md` 只从 `ctx.versionDir` 读（交件快照），
 *    不回落项目目录；`samples/`、`arrival/`、keypoints 是到货原件，仍在项目目录。
 *  - 上游 S03 的 `storyboard.json` 用 `upstreamJson(ctx, 'S03-storyboard', ...)` 读。
 *  - catalog 无网络：用项目里的 `assets/pose.json` / `media/index.json` 已知 id 核对，
 *    msg 里明确标「本地 catalog」。
 *  - 本期有 new 素材且检查通过 → 顶层 `needsConfirm: true`（新素材样帧确认点）。
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { readJson } from '../../atomic.js'
import { fail, pass, summarize, upstreamJson, warn } from './_shared.js'

export const stationId = 'S04-assets'

const NEW_STATUSES = new Set(['spec-sent', 'samples-ok', 'delivered', 'checked'])
const POSHUB_RE = /^posehub:[a-z0-9-]+@r\d+-v\d+$/
const LOCAL_RE = /^local:.+@[0-9a-f]{8}$/i
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*(-[AB])?$/
const BODY_SUFFIX_RE = /-(A|B|side|q34|q34r|wrong-side|right-side)$/
const PLACEHOLDER_RE = /<[^>]*>/
const SHA_RE = /^[0-9a-f]{64}$/i
const VAGUE_WORDS = ['自然一点', '明显一点', '稍微', '适当', '尽量好看', '大概']
const SENTENCE_SPLIT_RE = /[。！？!?；;\n]/

/** 素材单 9 项（卡 §3.3）。 */
const SPEC_ITEMS = [
  { name: '状态', test: (block) => stripPunct(String(block).split('。')[0] ?? '').length >= 6 },
  { name: '侧面几何', test: (block) => /侧面/.test(block) },
  { name: '正面几何', test: (block) => /正面/.test(block) },
  { name: '主动/被动', test: (block) => /主动|被动/.test(block) },
  { name: '每段秒数', test: (block) => /(\d+(?:\.\d+)?\s*(?:s\b|秒))|(?:共\s*\d+\s*帧)|(?:\d+\s*帧)/.test(block) },
  { name: '只动哪里', test: (block) => /只动|只有[^。]{0,24}动/.test(block) },
  { name: '机位', test: (block) => /机位|\b(?:side|q34r?|front|back|turntable)\b/.test(block) },
  { name: '循环', test: (block) => /循环/.test(block) },
  { name: 'keypoints', test: (block) => /keypoints/i.test(block) },
]

/** 素材单文件头 6 项。 */
const HEADER_ITEMS = [
  { name: '分支', test: (text) => /分支\s*[：:]/.test(text) },
  { name: '交付', test: (text) => /交付/.test(text) },
  { name: '模型', test: (text) => /模型\s*[：:]/.test(text) },
  { name: '720×1440', test: (text) => /720\s*[×xX*]\s*1440/.test(text) },
  { name: '30fps', test: (text) => /30\s*fps/i.test(text) },
  { name: '样帧', test: (text) => /样帧/.test(text) },
]

function stripPunct(text) {
  return String(text ?? '').replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '')
}

function textOf(file) {
  try {
    return existsSync(file) ? readFileSync(file, 'utf8') : null
  } catch {
    return null
  }
}

function readVersionJson(ctx, rel) {
  return readJson(join(ctx.versionDir, rel), null)
}

function assetsOf(doc) {
  return Array.isArray(doc?.assets) ? doc.assets.filter((item) => item && typeof item === 'object') : []
}

/** 新做素材条目：source=new / 有 new 结构 / 状态在 new 的流程里。 */
function isNewEntry(entry) {
  if (!entry || typeof entry !== 'object') return false
  if (String(entry.source ?? '') === 'new') return true
  if (entry.new && typeof entry.new === 'object') return true
  return NEW_STATUSES.has(String(entry.status ?? ''))
}

function sourceOf(entry) {
  return String(entry?.source ?? '').trim()
}

function posehubIdOf(source) {
  const match = String(source).match(/^posehub:([a-z0-9-]+)@(.+)$/)
  return match ? { id: match[1], rev: match[2] } : null
}

/** 本地 catalog：项目里已知的 id（assets/pose.json + slots.json + media/index.json + 交付清单）。 */
function loadLocalCatalog(project) {
  const known = new Map()
  const pose = readJson(join(project.dir, 'assets', 'pose.json'), null)
  for (const [id, entry] of Object.entries(pose?.actions ?? {})) {
    known.set(id, {
      frames: Number(entry?.frames ?? 0) || null,
      fps: Number(entry?.fps ?? 0) || null,
      step: Number(entry?.step ?? 0) || null,
      sha256: typeof entry?.sha256 === 'string' ? entry.sha256 : null,
      keypointsKnown: null,
      origin: 'assets/pose.json',
    })
  }
  const slots = readJson(join(project.dir, 'assets', 'slots.json'), null)
  for (const id of Object.keys(slots ?? {})) {
    if (!known.has(id)) known.set(id, { origin: 'assets/slots.json' })
  }
  const indexes = []
  for (const rel of ['media/index.json', 'media/index-delivered.json', 'index-delivered.json']) {
    const doc = readJson(join(project.dir, rel), null)
    if (doc) indexes.push({ rel, doc })
  }
  for (const { rel, doc } of indexes) {
    const clips = Array.isArray(doc?.clips)
      ? doc.clips
      : doc?.items && typeof doc.items === 'object'
        ? Object.entries(doc.items).map(([id, item]) => ({ id, ...item }))
        : []
    for (const clip of clips) {
      if (!clip || !clip.id) continue
      const id = String(clip.id)
      const previous = known.get(id) ?? {}
      known.set(id, {
        ...previous,
        frames: Number(clip.frames ?? 0) || (previous.frames ?? null),
        fps: Number(clip.fps ?? 0) || (previous.fps ?? null),
        sha256: typeof clip.sha256 === 'string' ? clip.sha256 : (previous.sha256 ?? null),
        keypointsKnown: 'keypoints' in clip ? Boolean(clip.keypoints) : (previous.keypointsKnown ?? null),
        origin: rel,
      })
    }
  }
  return known
}

/** 递归找某目录下的文件（限深度，跳过重量级目录）。 */
function walkFiles(root, options = {}) {
  const maxDepth = options.maxDepth ?? 4
  const skip = new Set(options.skip ?? ['node_modules', '.git', 'stages', 'stations-run', 'stations', 'out'])
  const files = []
  const walk = (dir, depth) => {
    if (depth > maxDepth) return
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (skip.has(entry.name) || entry.name.startsWith('.')) continue
        walk(join(dir, entry.name), depth + 1)
      } else {
        files.push(join(dir, entry.name))
      }
    }
  }
  if (existsSync(root)) walk(root, 0)
  return files
}

function findInProject(project, versionDir, name) {
  const candidates = [join(project.dir, name)]
  const dirs = ['media', 'arrival', 'assets', 'samples', 'src']
  for (const dir of dirs) {
    const root = join(project.dir, dir)
    for (const file of walkFiles(root, { maxDepth: 3 })) {
      if (basename(file) === name) candidates.push(file)
    }
  }
  if (versionDir) candidates.push(join(versionDir, name))
  return candidates.find((file) => existsSync(file)) ?? null
}

function sheetOf(project, versionDir, entry) {
  const id = String(entry.id ?? '')
  const declared = typeof entry?.arrival?.sheet === 'string' ? entry.arrival.sheet : ''
  const candidates = [
    declared ? join(project.dir, declared) : null,
    join(project.dir, 'arrival', `${id}-sheet.jpg`),
    versionDir ? join(versionDir, 'arrival', `${id}-sheet.jpg`) : null,
  ].filter(Boolean)
  return candidates.find((file) => existsSync(file)) ?? null
}

/** 解析素材单里的 `N<n> <id>：` 段。 */
function parseSpecBlocks(text) {
  const source = String(text ?? '')
  const re = /^[ \t]*N(\d+)[ \t]+([A-Za-z0-9][A-Za-z0-9-]*)[ \t]*[：:]/gm
  const matches = [...source.matchAll(re)]
  return matches.map((match, index) => ({
    n: `N${match[1]}`,
    id: match[2],
    start: match.index,
    end: index + 1 < matches.length ? matches[index + 1].index : source.length,
    text: source.slice(match.index, index + 1 < matches.length ? matches[index + 1].index : source.length),
    header: source.slice(0, matches[0].index),
  }))
}

function findBlock(blocks, entry) {
  if (blocks.length === 0) return null
  const id = String(entry?.id ?? '')
  const byId = blocks.find((block) => block.id === id)
  if (byId) return byId
  const ref = String(entry?.spec ?? '')
  const refMatch = ref.match(/N(\d+)/)
  if (refMatch) {
    const byRef = blocks.find((block) => block.n === `N${refMatch[1]}`)
    if (byRef) return byRef
  }
  return null
}

function sectionsKey(sections) {
  return JSON.stringify(
    (Array.isArray(sections) ? sections : []).map((item) => [
      String(item?.phase ?? ''),
      Number(item?.startFrame ?? 0),
      Number(item?.endFrame ?? 0),
    ]),
  )
}

function loadStoryboard(ctx) {
  return upstreamJson(ctx, 'S03-storyboard', 'storyboard.json')
}

function storyboardKeys(storyboard) {
  return Array.isArray(storyboard?.keys) ? storyboard.keys.filter((row) => row && typeof row === 'object') : []
}

/** 每个 key 在 assets.json 里对应的条目。 */
function entriesForKey(list, storyboard, key) {
  const row = storyboardKeys(storyboard).find((item) => item.key === key)
  const ids = (row?.assets ?? []).map((asset) => String(asset?.id ?? '')).filter(Boolean)
  const byId = list.filter((entry) => ids.includes(String(entry.id ?? '')))
  const byKeys = list.filter((entry) => Array.isArray(entry.keys) && entry.keys.includes(key))
  return [...byId, ...byKeys.filter((entry) => !byId.includes(entry))]
}

function roleMap(storyboard) {
  const map = new Map()
  for (const row of storyboardKeys(storyboard)) {
    for (const asset of row.assets ?? []) {
      if (asset?.id) map.set(String(asset.id), String(asset.role ?? ''))
    }
  }
  return map
}

export async function runChecks(ctx) {
  const results = []

  const assetsDoc = readVersionJson(ctx, 'assets.json')
  if (!assetsDoc || typeof assetsDoc !== 'object') {
    return summarize([
      fail(
        'coverage',
        'ctx.versionDir 里没有 assets.json（或不是合法 JSON）',
        '按 S04 卡的 output.example.json 写 assets.json，交件后再跑检查',
      ),
    ])
  }

  const list = assetsOf(assetsDoc)
  const newEntries = list.filter(isNewEntry)
  const specText = textOf(join(ctx.versionDir, 'asset-spec.md'))
  const blocks = specText ? parseSpecBlocks(specText) : []
  const catalog = loadLocalCatalog(ctx.project)
  const storyboard = loadStoryboard(ctx)
  const sbMissing = !storyboard || storyboardKeys(storyboard).length === 0
  if (sbMissing) {
    results.push(
      fail(
        'upstream',
        '上游 S03 的 storyboard.json 读不到（state 里没有 S03-storyboard 的通过版本，或文件坏了）',
        '先让 S03-storyboard 通过，再按它的 keys[].assets 写素材单',
      ),
    )
  }

  // ── coverage ────────────────────────────────────────────────────────────
  if (!sbMissing) {
    const requirements = []
    for (const row of storyboardKeys(storyboard)) {
      for (const asset of row.assets ?? []) {
        if (!asset || (!asset.id && !asset.new)) continue
        requirements.push({
          key: String(row.key ?? ''),
          role: String(asset.role ?? ''),
          id: asset.id ? String(asset.id) : '',
          isNew: Boolean(asset.new),
        })
      }
    }
    const matched = (req) =>
      list.some((entry) => {
        if (req.id && String(entry.id ?? '') === req.id) return true
        if (!req.isNew) return false
        if (!isNewEntry(entry)) return false
        if (!Array.isArray(entry.keys) || !entry.keys.includes(req.key)) return false
        const shape = entry.new
        if (shape && typeof shape === 'object' && req.role && !req.id) {
          const hint = String(shape.shot ?? shape.role ?? '')
          if (hint && hint !== req.role) return false
        }
        return true
      })
    const missing = requirements.filter((req) => !matched(req))
    results.push(
      missing.length === 0
        ? pass('coverage', `${requirements.length} 个素材需求都有条目`)
        : fail(
            'coverage',
            `缺 ${missing.length} 条：${missing
              .slice(0, 6)
              .map((req) => `${req.key}/${req.role || '-'}${req.id ? `(${req.id})` : ''}`)
              .join('、')}`,
            `补上 ${missing.slice(0, 3).map((req) => `${req.key}/${req.role || '-'}`).join('、')} 的素材条目`,
          ),
    )
  }

  // ── version-pinned ──────────────────────────────────────────────────────
  const badPin = []
  for (const entry of list) {
    const source = sourceOf(entry)
    if (!source || source === 'new') continue
    if (source.includes('@stable') || source.includes('@beta') || source.includes('@dev')) {
      badPin.push(`${entry.id}(${source}：用了通道名)`)
      continue
    }
    if (source.startsWith('posehub:')) {
      if (!POSHUB_RE.test(source)) badPin.push(`${entry.id}(${source})`)
      continue
    }
    if (source.startsWith('local:')) {
      if (!LOCAL_RE.test(source)) badPin.push(`${entry.id}(${source})`)
      continue
    }
    // 复用条目只认 posehub:/local: 两种带版本写法
    if (String(entry.status ?? '') === 'reuse' || String(entry.status ?? '').length === 0) {
      badPin.push(`${entry.id}(${source}：没有锁版本)`)
    }
  }
  results.push(
    badPin.length === 0
      ? pass('version-pinned', '来源都带了具体版本')
      : fail(
          'version-pinned',
          `来源没锁版本：${badPin.slice(0, 6).join('、')}`,
          '写具体版本号，例 @r2-v24；不写 @stable/@beta/@dev，也不要漏 @',
        ),
  )

  // ── catalog-exists（本地 catalog）────────────────────────────────────────
  const catMissing = []
  for (const entry of list) {
    const source = sourceOf(entry)
    if (!source.startsWith('posehub:')) continue
    const parsed = posehubIdOf(source)
    if (!parsed) continue
    if (!catalog.has(parsed.id)) catMissing.push(`${entry.id}→${parsed.id}@${parsed.rev}`)
  }
  if (list.some((entry) => sourceOf(entry).startsWith('posehub:')) && catalog.size === 0) {
    results.push(
      warn(
        'catalog-exists',
        '没有本地 catalog（assets/pose.json、media/index.json 都空），无法核对 posehub id（本地 catalog）',
        '联网时用 PoseHub catalog 复核；本机先把已导入素材的 pose.json 带上',
      ),
    )
  } else {
    results.push(
      catMissing.length === 0
        ? pass('catalog-exists', 'posehub id 都在本地 catalog')
        : fail(
            'catalog-exists',
            `本地 catalog 没有：${catMissing.slice(0, 6).join('、')}（本地 catalog：assets/pose.json + media/index.json）`,
            'id 或版本不存在，别编造；联网 catalog 复核后再交',
          ),
    )
  }

  // ── reuse-check ─────────────────────────────────────────────────────────
  const badReuse = []
  for (const entry of list) {
    if (String(entry.status ?? '') !== 'reuse') continue
    const check = entry.reuseCheck
    const missing = ['activePassive', 'direction', 'contact', 'state'].filter(
      (field) => !String(check?.[field] ?? '').trim(),
    )
    if (missing.length) badReuse.push(`${entry.id}(缺 ${missing.join('/')})`)
    else if (check?.ok !== true) badReuse.push(`${entry.id}(四项没确认 ok)`)
  }
  results.push(
    badReuse.length === 0
      ? pass('reuse-check', '复用素材四项核对齐全')
      : fail('reuse-check', `复用核对不全：${badReuse.slice(0, 6).join('、')}`, '逐项对口播核对 activePassive/direction/contact/state 后填写'),
  )

  // ── id-format（+ 与 S03 建议 id 一致）──────────────────────────────────
  const badIds = []
  const roleOfId = roleMap(storyboard)
  for (const entry of newEntries) {
    const id = String(entry.id ?? '')
    if (!ID_RE.test(id)) {
      badIds.push(`${id}(格式不对)`)
      continue
    }
    const kind = String(entry.new?.kind ?? 'body')
    if (kind === 'prop') {
      if (!id.startsWith('props-')) badIds.push(`${id}(prop 要以 props- 开头)`)
    } else if (!BODY_SUFFIX_RE.test(id) && !id.startsWith('hook-')) {
      badIds.push(`${id}(body 要以 -A/-B/-side/-q34/-q34r/-wrong-side/-right-side 结尾)`)
    }
    if (sbMissing) continue
    const keys = Array.isArray(entry.keys) ? entry.keys : []
    const sameId = roleOfId.has(id)
    if (!sameId) {
      const suggested = storyboardKeys(storyboard)
        .filter((row) => keys.includes(row.key))
        .flatMap((row) => (row.assets ?? []).filter((asset) => asset?.new && asset.id))
        .map((asset) => String(asset.id))
      const clash = suggested.find((suggestedId) => suggestedId !== id)
      if (clash) badIds.push(`${id}(与 S03 建议的 ${clash} 不一致)`)
    }
  }
  results.push(
    badIds.length === 0
      ? pass('id-format', newEntries.length ? `${newEntries.length} 个新素材 id 合法` : '没有新素材')
      : fail('id-format', `id 不合规：${badIds.slice(0, 6).join('、')}`, '按 <类>-<动作>-<机位> 命名，id 沿用 S03；prop 用 props- 前缀'),
  )

  // ── spec-fields / no-vague / numbers / pair-aligned ─────────────────────
  if (newEntries.length === 0) {
    results.push(pass('spec-fields', '没有新做素材，不需要素材单'))
    results.push(pass('numbers', '没有新做素材'))
    results.push(pass('pair-aligned', '没有错/对一对'))
  } else if (!specText) {
    results.push(
      fail(
        'spec-fields',
        `有 ${newEntries.length} 个新做素材，但 ctx.versionDir 里没有 asset-spec.md`,
        '按模板 C 写 asset-spec.md：文件头 6 项 + 每个 N<n> <id>：段 9 项',
      ),
    )
    results.push(warn('numbers', '没有 asset-spec.md，跳过数字密度核对'))
    results.push(warn('pair-aligned', '没有 asset-spec.md，跳过错/对一对核对'))
  } else {
    const specProblems = []
    const headerMissing = HEADER_ITEMS.filter((item) => !item.test(blocks[0]?.header ?? specText))
    if (headerMissing.length) specProblems.push(`文件头缺：${headerMissing.map((item) => item.name).join('、')}`)
    for (const entry of newEntries) {
      const block = findBlock(blocks, entry)
      if (!block) {
        specProblems.push(`${entry.id} 缺素材单段（没有 "N<n> ${entry.id}："）`)
        continue
      }
      const missing = SPEC_ITEMS.filter((item) => !item.test(block.text)).map((item) => item.name)
      if (missing.length) specProblems.push(`${entry.id} 缺 ${missing.join('、')}`)
    }
    results.push(
      specProblems.length === 0
        ? pass('spec-fields', `素材单 ${newEntries.length} 段 9 项齐，文件头 6 项齐`)
        : fail(
            'spec-fields',
            specProblems.slice(0, 6).join('；'),
            '每个 N<n> <id>：段写全 9 项（状态/侧面/正面/主动被动/秒数/只动/机位/循环/keypoints），文件头写全 6 项',
          ),
    )

    // no-vague：形容词句里没有数字 → 不合格
    const vagueHits = []
    for (const sentence of specText.split(SENTENCE_SPLIT_RE)) {
      const line = String(sentence ?? '').trim()
      if (!line) continue
      for (const word of VAGUE_WORDS) {
        if (line.includes(word) && !/\d/.test(line)) vagueHits.push(`${word}（${line.slice(0, 24)}）`)
      }
    }
    results.push(
      vagueHits.length === 0
        ? pass('no-vague', '没有「只写形容词不给数字」的句子')
        : fail('no-vague', `形容词没给数字：${vagueHits.slice(0, 6).join('、')}`, '把形容词换成角度/cm/秒'),
    )

    // numbers：每个新素材段至少 3 个带单位数字
    const thin = []
    for (const entry of newEntries) {
      const block = findBlock(blocks, entry)
      if (!block) continue
      const numbers = (block.text.match(/(\d+(?:\.\d+)?)\s*(?:°|度|cm|厘米|mm|毫米|s\b|秒|帧|fps)/gi) ?? []).length
      if (numbers < 3) thin.push(`${entry.id}(${numbers} 个)`)
    }
    results.push(
      thin.length === 0
        ? pass('numbers', '每段至少 3 个带单位的数字')
        : fail('numbers', `带单位数字不足 3 个：${thin.join('、')}`, '几何和秒数写成数字（°、cm、s、帧）'),
    )

    // pair-aligned
    const pairProblems = []
    for (const entry of newEntries) {
      const pairWith = String(entry.new?.pairWith ?? '')
      if (!pairWith) continue
      const other = list.find((item) => String(item.id ?? '') === pairWith)
      if (!other) {
        pairProblems.push(`${entry.id} 的 pairWith=${pairWith} 不在 assets.json`)
        continue
      }
      if (String(entry.new?.camera ?? '') !== String(other.new?.camera ?? '')) {
        pairProblems.push(`${entry.id}/${pairWith} camera 不同`)
      }
      if (Number(entry.new?.frames ?? -1) !== Number(other.new?.frames ?? -2)) {
        pairProblems.push(`${entry.id}/${pairWith} frames 不同`)
      }
      if (sectionsKey(entry.new?.sections) !== sectionsKey(other.new?.sections)) {
        pairProblems.push(`${entry.id}/${pairWith} sections 不同`)
      }
      const combined = [entry, other].map((item) => findBlock(blocks, item)?.text ?? '').join('\n')
      if (!/逐帧对齐/.test(combined) || !/只差/.test(combined)) {
        pairProblems.push(`${entry.id} 素材单段缺「逐帧对齐」或「只差」`)
      }
    }
    results.push(
      pairProblems.length === 0
        ? pass('pair-aligned', `错/对 ${newEntries.filter((item) => item.new?.pairWith).length} 对同机位同帧数同分段`)
        : fail('pair-aligned', pairProblems.slice(0, 6).join('；'), '错/对必须同机位、同帧数、同 sections，素材单写「逐帧对齐」+「只差」'),
    )
  }

  // ── sec-frames ──────────────────────────────────────────────────────────
  const secProblems = []
  for (const entry of newEntries) {
    const shape = entry.new
    if (!shape || typeof shape !== 'object') {
      secProblems.push(`${entry.id} 缺 new{seconds,frames,sections}`)
      continue
    }
    const seconds = Number(shape.seconds)
    const frames = Number(shape.frames)
    if (!Number.isFinite(seconds) || !Number.isFinite(frames)) {
      secProblems.push(`${entry.id} seconds/frames 不是数字`)
      continue
    }
    if (frames !== Math.round(seconds * 30)) {
      secProblems.push(`${entry.id} frames=${frames} ≠ round(${seconds}×30)=${Math.round(seconds * 30)}`)
    }
    const sections = Array.isArray(shape.sections) ? shape.sections : []
    if (sections.length) {
      const sum = sections.reduce((acc, item) => {
        const start = Number(item?.startFrame)
        const end = Number(item?.endFrame)
        return Number.isFinite(start) && Number.isFinite(end) ? acc + (end - start + 1) : acc
      }, 0)
      if (sum !== frames) secProblems.push(`${entry.id} 分段帧数之和 ${sum} ≠ frames=${frames}`)
    }
    const block = findBlock(blocks, entry)
    const declared = block ? block.text.match(/共\s*(\d+)\s*帧/) : null
    if (declared && Number(declared[1]) !== frames) {
      secProblems.push(`${entry.id} 素材单写共 ${declared[1]} 帧 ≠ frames=${frames}`)
    }
  }
  results.push(
    secProblems.length === 0
      ? pass('sec-frames', '秒数×30 与 frames、sections 一致')
      : fail('sec-frames', `秒数相加与总帧数对不上：${secProblems.slice(0, 6).join('；')}`, '每段秒数相加 = seconds（±0.05），frames = round(seconds×30)'),
  )

  // ── keypoints-needed（S08 叠加关节）─────────────────────────────────────
  const shots = readJson(join(ctx.project.dir, 'shots.json'), null)
  if (!shots || !Array.isArray(shots.keys)) {
    results.push(pass('keypoints-needed', '没有 S08 shots.json（还没做画面编排），跳过叠加关节核对'))
  } else {
    const problems = []
    const roles = roleMap(storyboard)
    let overlayCount = 0
    for (const row of shots.keys) {
      if (!row || !row.key) continue
      const joints = []
      for (const shot of row.shots ?? []) {
        for (const overlay of shot?.overlays ?? []) {
          const type = String(overlay?.type ?? '')
          if (!['ring', 'arc-arrow', 'line-arrow'].includes(type)) continue
          if (overlay.joint) joints.push({ joint: String(overlay.joint), on: String(overlay.on ?? '') })
          if (overlay.path?.joint) joints.push({ joint: String(overlay.path.joint), on: String(overlay.on ?? '') })
          if (type === 'line-arrow') {
            for (const field of ['from', 'to']) {
              const value = overlay[field]
              if (typeof value === 'string' && /^[a-z][A-Za-z0-9]+$/.test(value)) joints.push({ joint: value, on: '' })
            }
          }
        }
      }
      if (!joints.length) continue
      overlayCount += joints.length
      const candidates = entriesForKey(list, storyboard, row.key)
      if (candidates.length === 0) continue
      for (const { joint, on } of joints) {
        const narrowed = on
          ? candidates.filter((entry) => {
              const id = String(entry.id ?? '')
              if (roles.get(id) === on) return true
              if (id.endsWith(`-${on}`) || String(entry.new?.shot ?? '') === on) return true
              return false
            })
          : candidates
        const scope = narrowed.length ? narrowed : candidates
        const has = scope.some((entry) => (entry.keypoints ?? []).map(String).includes(joint))
        if (!has) problems.push(`${row.key}:${joint}（${scope.map((entry) => entry.id).join('/')} 的 keypoints 里没有）`)
      }
    }
    // 复用素材本地 catalog 明确没有 keypoints 时，keypoints[] 必须为空
    for (const entry of list) {
      if (String(entry.status ?? '') !== 'reuse') continue
      const parsed = posehubIdOf(sourceOf(entry))
      const id = parsed?.id ?? String(entry.id ?? '')
      const ref = catalog.get(id) ?? catalog.get(String(entry.id ?? ''))
      if (ref && ref.keypointsKnown === false && (entry.keypoints ?? []).length > 0) {
        problems.push(`${entry.id}：复用素材 catalog 没有 keypoints，但 keypoints[] 不为空`)
      }
    }
    results.push(
      problems.length === 0
        ? pass('keypoints-needed', overlayCount ? `${overlayCount} 个叠加关节都在素材 keypoints 里` : '没有叠加关节要核对')
        : fail('keypoints-needed', problems.slice(0, 6).join('；'), '补 keypoints 或去掉该叠加层'),
    )
  }

  // ── sample-gate / round-limit ────────────────────────────────────────────
  const sampleProblems = []
  const roundProblems = []
  for (const entry of newEntries) {
    const status = String(entry.status ?? '')
    if (!['samples-ok', 'delivered', 'checked'].includes(status)) continue
    const samples = entry.samples ?? {}
    const missing = ['approvedBy', 'approvedAt', 'quote'].filter((field) => !String(samples[field] ?? '').trim())
    if (missing.length) sampleProblems.push(`${entry.id}(缺 ${missing.join('/')})`)
    const rounds = Number(samples.rounds ?? 0)
    const reference = samples.reference ?? samples.ref ?? samples.referenceImage ?? samples.referenceImages
    if (Number.isFinite(rounds) && rounds >= 3 && !reference) {
      roundProblems.push(`${entry.id}(rounds=${rounds})`)
    }
  }
  results.push(
    sampleProblems.length === 0
      ? pass('sample-gate', newEntries.some((entry) => ['samples-ok', 'delivered', 'checked'].includes(String(entry.status))) ? '样帧已过开哥' : '没有到样帧阶段的新素材')
      : fail('sample-gate', `样帧没过开哥：${sampleProblems.slice(0, 6).join('、')}`, '写 samples.approvedBy / approvedAt / quote（开哥原话）'),
  )
  results.push(
    roundProblems.length === 0
      ? pass('round-limit', '试做轮次没超 2 轮')
      : fail('round-limit', `同一效果 ≥3 轮还在试：${roundProblems.join('、')}`, '停下问开哥要示意图或换画法，不派第 3 轮'),
  )

  // ── arrival / kp-name ───────────────────────────────────────────────────
  const arrivalProblems = []
  const kpProblems = []
  for (const entry of list) {
    if (String(entry.status ?? '') !== 'checked') continue
    const id = String(entry.id ?? '')
    const arrival = entry.arrival
    if (!arrival || typeof arrival !== 'object') {
      arrivalProblems.push(`${id}(缺 arrival 到货抽查记录)`)
      continue
    }
    const sheet = sheetOf(ctx.project, ctx.versionDir, entry)
    if (!sheet) arrivalProblems.push(`${id}(缺 arrival/${id}-sheet.jpg)`)
    if (!String(arrival.direction ?? '').trim()) arrivalProblems.push(`${id}(缺 direction 方向结论)`)
    const size = Array.isArray(arrival.size) ? arrival.size.map(Number) : null
    if (!size || size.length !== 2 || size[0] !== 720 || size[1] !== 1440) {
      arrivalProblems.push(`${id}(size≠[720,1440])`)
    }
    if (Number(arrival.fps) !== 30) arrivalProblems.push(`${id}(fps≠30)`)
    const frames = Number(arrival.frames)
    const newFrames = Number(entry.new?.frames)
    if (!Number.isFinite(frames) || frames <= 0) arrivalProblems.push(`${id}(arrival.frames 不是正数)`)
    else if (Number.isFinite(newFrames) && newFrames !== frames) {
      arrivalProblems.push(`${id}(arrival.frames=${frames} ≠ new.frames=${newFrames})`)
    }
    const sha = String(arrival.sha256 ?? '').trim()
    if (!sha) arrivalProblems.push(`${id}(缺 sha256)`)
    else if (PLACEHOLDER_RE.test(sha) || !SHA_RE.test(sha)) {
      arrivalProblems.push(`${id}(sha256 不是实际的 64 位十六进制)`)
    }
    const parsed = posehubIdOf(sourceOf(entry))
    const ref = catalog.get(id) ?? (parsed ? catalog.get(parsed.id) : null)
    if (ref) {
      if (ref.sha256 && sha && sha !== ref.sha256) arrivalProblems.push(`${id}(sha256 与本地 catalog/交付清单不一致)`)
      if (ref.frames && Number.isFinite(frames) && ref.frames !== frames) {
        arrivalProblems.push(`${id}(frames=${frames} ≠ catalog/清单 ${ref.frames})`)
      }
    }
  }
  if (arrivalProblems.length === 0) {
    const checked = list.filter((entry) => String(entry.status ?? '') === 'checked').length
    results.push(pass('arrival', checked ? `${checked} 条到货抽查齐（sha/尺寸/帧数/拼图/方向）` : '没有到货素材'))
  } else {
    results.push(fail('arrival', `到货抽查不全：${arrivalProblems.slice(0, 6).join('、')}`, '按卡 §3.6 重做到货抽查（sha/720×1440/30fps/帧数/拼图/方向结论）'))
  }

  // kp-name：到货目录不能留 *.kp.json；要 keypoints 的素材要有 <id>.keypoints.json
  const strayKp = []
  for (const dir of ['media', 'arrival', 'assets', 'samples', 'src']) {
    for (const file of walkFiles(join(ctx.project.dir, dir), { maxDepth: 4 })) {
      if (file.endsWith('.kp.json')) strayKp.push(relative(ctx.project.dir, file).split('\\').join('/'))
    }
  }
  if (strayKp.length) kpProblems.push(`还有 *.kp.json 原名：${strayKp.slice(0, 4).join('、')}`)
  for (const entry of newEntries) {
    const id = String(entry.id ?? '')
    const needed = (entry.keypoints ?? []).length > 0 || (entry.new?.keypoints ?? []).length > 0
    if (!needed) continue
    const status = String(entry.status ?? '')
    if (!['checked', 'delivered', 'samples-ok'].includes(status)) continue
    const file = findInProject(ctx.project, ctx.versionDir, `${id}.keypoints.json`)
    if (!file) {
      if (status === 'checked') kpProblems.push(`${id}(缺 ${id}.keypoints.json)`)
      continue
    }
    const doc = readJson(file, null)
    const frameCount = Array.isArray(doc?.frames) ? doc.frames.length : null
    const expected = Number(entry.new?.frames)
    if (frameCount === null) kpProblems.push(`${id}(${id}.keypoints.json 没有 frames 数组)`)
    else if (Number.isFinite(expected) && frameCount !== expected) {
      kpProblems.push(`${id}(keypoints frames=${frameCount} ≠ 素材帧数 ${expected})`)
    }
  }
  results.push(
    kpProblems.length === 0
      ? pass('kp-name', 'keypoints 命名与帧数都合规')
      : fail('kp-name', `keypoints 不合规：${kpProblems.slice(0, 6).join('、')}`, '改名 <id>.keypoints.json，frames 长度 = 素材帧数；不留 *.kp.json'),
  )

  const summary = summarize(results)
  const withNew = newEntries.length > 0
  return {
    ...summary,
    ...(summary.ok && withNew
      ? { needsConfirm: true, needsConfirmReason: '本期有新做素材，样帧待开哥确认' }
      : {}),
  }
}
