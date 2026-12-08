/**
 * W9 工位检查器：S14-archive（交付归档）。
 *
 * 逐条实现 stations/S14-archive/STATION.md §9.1：
 *  pushed / append-only / author / layout / no-mp4 / no-archive-files / size /
 *  audio / readme-row / readme-selfcheck / media-readme / worktree-clean / local-kept
 *
 * 只读命令：
 *  - 远端：`git ls-remote <remote> video/breaking-sci`（对不上 = fail；网络失败 = warn，写「需联网核对」）；
 *  - 本地对象（archive.json 的 repo/localRepo、VWB_POSEHUB_DIR、本机 3D-Pose-Hub）：
 *    `git show -s` / `git ls-tree -r -l` / `git diff --name-only` / `git worktree list`；
 *    没有本地对象也不联网时，相关项给 warn 而不是误判通过。
 *
 * 模型/归档产物只从 ctx.versionDir 读（archive.json），不回落项目目录。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runProcess } from '../../exec.js'
import { readTimeline } from '../../timeline.js'
import { applyLevels, fail, pass, summarize, warn } from './_shared.js'

export const stationId = 'S14-archive'

const BRANCH = 'video/breaking-sci'
const AUTHOR_EXPECT = 'uuugk2 <uuugk2@users.noreply.github.com>'
const NAME_RE = /^breaking-sci-ep\d{2}-[a-z0-9-]+-(zh|en)-1080x1920-v[\d.]+[a-z-]*\.mp4$/
const EPISODE_DIR_RE = /^breaking-sci\/ep\d{2}-[a-z0-9-]+$/
const MAX_SIZE_MB = 120
const NETWORK_HINT = '需联网核对（git ls-remote origin video/breaking-sci 失败）'
const jsonCache = new Map()

function json(file) {
  if (!file) return null
  if (jsonCache.has(file)) return jsonCache.get(file)
  let value = null
  try {
    value = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    value = null
  }
  jsonCache.set(file, value)
  return value
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(Number(value) * factor) / factor
}

function tail(value, length = 160) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  return text.length <= length ? text : `…${text.slice(-length)}`
}

async function git(args, cwd) {
  return runProcess({
    file: 'git',
    args,
    cwd: cwd ?? process.cwd(),
    timeoutMs: 60_000,
  })
}

async function probeDuration(file) {
  if (!file || !existsSync(file)) return null
  const result = await runProcess({
    file: 'ffprobe',
    args: ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', file],
    timeoutMs: 60_000,
  })
  if (result.code !== 0) return null
  try {
    const doc = JSON.parse(String(result.stdout))
    const value = Number(doc?.format?.duration)
    return Number.isFinite(value) ? value : null
  } catch {
    return null
  }
}

// ── 本地 git 对象 ──────────────────────────────────────────────────────────

/** 找本地 3D-Pose-Hub 仓库（只读）。 */
async function findRepo(ctx, archive) {
  const candidates = [
    archive?.repo,
    archive?.localRepo,
    archive?.repoDir,
    archive?.worktree,
    process.env.VWB_POSEHUB_DIR,
    'E:/AII-3D/3D-Pose-Hub',
    ctx.project.dir,
  ].filter((value) => typeof value === 'string' && value.trim())
  for (const dir of [...new Set(candidates)]) {
    if (!existsSync(dir)) continue
    const result = await git(['rev-parse', '--git-dir'], dir)
    if (result.code === 0) return { dir, gitDir: String(result.stdout).trim() }
  }
  return null
}

/** 读提交的父提交 + 作者；读不到返回 null。 */
async function commitInfo(repo, sha) {
  if (!repo || !/^[0-9a-f]{40}$/i.test(String(sha ?? ''))) return null
  const exists = await git(['cat-file', '-e', `${sha}^{commit}`], repo.dir)
  if (exists.code !== 0) return null
  const result = await git(['show', '-s', '--format=%P%x00%an%x00%ae%x00%H', sha], repo.dir)
  if (result.code !== 0) return null
  const [parents = '', name = '', email = '', hash = ''] = String(result.stdout).trim().split('\u0000')
  return {
    parents: parents.split(/\s+/).filter(Boolean),
    author: `${name} <${email}>`,
    hash: hash || String(sha),
  }
}

/** git ls-tree -r -l 的文件清单（path/size）。 */
async function treeFiles(repo, sha, pathPrefix) {
  if (!repo) return null
  const result = await git(['ls-tree', '-r', '-l', sha, '--', pathPrefix], repo.dir)
  if (result.code !== 0) return null
  const files = []
  for (const line of String(result.stdout).split(/\r?\n/)) {
    const match = /^\d+\s+\w+\s+[0-9a-f]+\s+(\d+|-)\t(.+)$/.exec(line.trimEnd())
    if (!match) continue
    files.push({ path: match[2].split('\\').join('/'), size: /^\d+$/.test(match[1]) ? Number(match[1]) : 0 })
  }
  return files
}

/** git show <sha>:<path> 取文本（README / tl json）。 */
async function showText(repo, sha, path) {
  if (!repo) return null
  const result = await git(['show', `${sha}:${path}`], repo.dir)
  return result.code === 0 ? String(result.stdout) : null
}

/** 提交相对父提交改了哪些 breaking-sci 下的路径。 */
async function changedPaths(repo, sha, parent) {
  if (!repo || !parent) return null
  const result = await git(['diff', '--name-only', parent, sha, '--', 'breaking-sci'], repo.dir)
  if (result.code !== 0) return null
  return String(result.stdout)
    .split(/\r?\n/)
    .map((line) => line.trim().split('\\').join('/'))
    .filter(Boolean)
}

// ── 逐条检查 ───────────────────────────────────────────────────────────────

async function checkPushed(ctx, archive) {
  const sha = String(archive?.sha ?? '').trim()
  if (!/^[0-9a-f]{40}$/i.test(sha)) return fail('pushed', 'archive.json 没写 40 位提交 SHA', '推完分支后把 git rev-parse HEAD 写进 archive.json.sha')
  const remote = String(archive?.remote ?? '').trim()
  if (!remote) return fail('pushed', 'archive.json 没写远端地址（remote）', '写 3D-Pose-Hub 的 remote（https://github.com/mhgd3250905/3D-Pose-Hub.git）')
  const result = await git(['ls-remote', remote, BRANCH], ctx.project.dir)
  if (result.code !== 0) {
    return warn('pushed', `${NETWORK_HINT}：${tail(result.stderr)}`, '联网后重跑；或把 archive.json.repo 指向本地 3D-Pose-Hub 克隆再检')
  }
  const match = new RegExp(`^([0-9a-f]{40})\\s+refs/heads/${BRANCH.replace('/', '\\/')}$`, 'm').exec(String(result.stdout))
  if (!match) return fail('pushed', `远端没有 ${BRANCH} 分支（或 ls-remote 没返回）`, '按卡 §5.2 推 HEAD:video/breaking-sci')
  if (match[1] !== sha) {
    return fail('pushed', `远端 ${BRANCH} = ${match[1].slice(0, 12)}… ≠ archive.json.sha ${sha.slice(0, 12)}…`, '重推；push 被拒要先 fetch 最新 origin 再在新 worktree 重做提交（不 force）')
  }
  return pass('pushed', `${BRANCH} @${sha.slice(0, 12)}… = archive.json.sha`)
}

async function checkAppendOnly(ctx, archive, repo) {
  const sha = String(archive?.sha ?? '').trim()
  const recordedParent = String(archive?.parent ?? '').trim()
  if (!/^[0-9a-f]{40}$/i.test(sha)) return fail('append-only', 'archive.json 没写提交 SHA，无法核对父提交', '交件前写 40 位 SHA')
  if (!recordedParent) return fail('append-only', 'archive.json 没写 parent（推送前的 origin SHA）', '推送前记录 git ls-remote origin video/breaking-sci 的 SHA 到 archive.json.parent')
  const info = await commitInfo(repo, sha)
  if (!info) {
    return warn('append-only', `本地没有 ${sha.slice(0, 12)}… 的提交对象，ls-remote 不返回父提交；${NETWORK_HINT}`, '在本地 3D-Pose-Hub 克隆上核对（archive.json.repo 或 VWB_POSEHUB_DIR），或联网 fetch 后复查')
  }
  const parent = info.parents[0] ?? ''
  if (!parent) return fail('append-only', `提交 ${sha.slice(0, 12)}… 没有父提交（是根提交？）`, '不能重开历史；在最新 origin 分支上追加提交')
  if (parent !== recordedParent) {
    return fail('append-only', `父提交 ${parent.slice(0, 12)}… ≠ archive.json.parent ${recordedParent.slice(0, 12)}…`, '不许 force/rebase；在最新 origin 分支上重新做一次提交')
  }
  return pass('append-only', `父提交 = ${parent.slice(0, 12)}…（只追加）`)
}

async function checkAuthor(archive, repo) {
  const info = await commitInfo(repo, archive?.sha)
  const actual = info?.author ?? String(archive?.author ?? '').trim()
  if (!actual) return fail('author', '读不到提交作者（没有本地提交对象，archive.json 也没写 author）', 'archive.json 写 author = uuugk2 <uuugk2@users.noreply.github.com>')
  if (actual !== AUTHOR_EXPECT) {
    return fail('author', `作者「${actual}」不是 uuugk2 <uuugk2@users.noreply.github.com>`, '用 -c user.name=uuugk2 -c user.email=uuugk2@users.noreply.github.com 重提')
  }
  return pass('author', AUTHOR_EXPECT)
}

function episodeDirOf(archive) {
  const raw = String(archive?.episodeDir ?? '').trim().replace(/\\/g, '/').replace(/\/+$/, '')
  if (raw) return raw
  return null
}

async function checkLayout(archive, files, changed) {
  const episodeDir = episodeDirOf(archive)
  if (!episodeDir) return fail('layout', 'archive.json 没写 episodeDir（breaking-sci/epNN-<slug>）', '写清本期目录，如 breaking-sci/ep05-wrist')
  if (!EPISODE_DIR_RE.test(episodeDir)) {
    return fail('layout', `episodeDir「${episodeDir}」不符合 breaking-sci/epNN-<slug>`, '改成 breaking-sci/epNN-<slug>')
  }
  const paths = Array.isArray(changed) && changed.length > 0 ? changed : (Array.isArray(files) ? files.map((item) => item.path) : null)
  if (paths) {
    const allowed = (path) =>
      path === 'breaking-sci/README.md' || path.startsWith(`${episodeDir}/src/`) ||
      path.startsWith(`${episodeDir}/src-en/`) || path.startsWith(`${episodeDir}/media/`) ||
      path.startsWith(`${episodeDir}/audio/`)
    const outliers = paths.filter((path) => !allowed(path))
    if (outliers.length > 0) {
      return fail('layout', `${outliers.length} 个路径不在规定目录：${outliers.slice(0, 6).join('、')}`, '挪位置：只推 breaking-sci/README.md 和 breaking-sci/epNN-<slug>/{src,src-en,media,audio}/')
    }
    return pass('layout', `${paths.length} 个路径都在 breaking-sci/README.md 或 ${episodeDir}/{{src,src-en,media,audio}}/ 下`)
  }
  // 没有本地对象时按 archive.json 的 pushed 清单核对
  const pushed = Array.isArray(archive?.pushed) ? archive.pushed.map((item) => String(item).replace(/\\/g, '/').replace(/^\.\//, '')) : []
  if (pushed.length === 0) return fail('layout', 'archive.json 没写 pushed 清单，本地也没有提交对象', '写 pushed（src / src-en / media / audio/<lang>.m4a / breaking-sci/README.md）')
  const allowed = (path) =>
    path === 'breaking-sci/README.md' ||
    path === episodeDir ||
    path.startsWith(`${episodeDir}/`) ||
    /^(src|src-en|media)(\/|$)/.test(path) ||
    /^audio\/[a-z]{2,3}\.m4a$/.test(path)
  const outliers = pushed.filter((path) => !allowed(path))
  if (outliers.length > 0) {
    return fail('layout', `pushed 里有目录外的路径：${outliers.slice(0, 6).join('、')}`, '只推 breaking-sci/README.md 和本期目录的 src/src-en/media/audio')
  }
  return pass('layout', `pushed ${pushed.length} 项都在规定目录（按 archive.json 记录核对）`)
}

function checkNoMp4(files, archive) {
  const count = Number(archive?.mp4InBranch)
  if (Number.isFinite(count) && count > 0) {
    return fail('no-mp4', `archive.json 记了 mp4InBranch=${count}（分支里进了 mp4）`, '删掉 mp4 重推；分支只放 assets/pose webp + keypoints + index')
  }
  if (files) {
    const bad = files.filter((item) => {
      const path = item.path
      if (!/\.(mp4|mov|wav)$/i.test(path)) return false
      // voice/ 下配音 wav 例外（src/voice/<lang>/ 与 src/voice/<lang>-raw/）
      if (/\.wav$/i.test(path) && /\/voice\//.test(path)) return false
      return true
    })
    if (bad.length > 0) {
      return fail('no-mp4', `本期目录里有 mp4/mov/wav：${bad.slice(0, 6).map((item) => item.path).join('、')}`, '删掉；分支只放抽好的 assets/pose webp + keypoints + index（mp4 留在素材分支）')
    }
    return pass('no-mp4', '本期目录没有 mp4/mov/wav（voice 配音 wav 除外）')
  }
  return warn('no-mp4', `本地没有本期目录的文件清单（无提交对象），${NETWORK_HINT}`, '联网/在本地 PoseHub 克隆上核对 git ls-tree -r <sha> -- <episodeDir>')
}

function checkNoArchiveFiles(files) {
  if (!files) {
    return warn('no-archive-files', `本地没有本期目录的文件清单（无提交对象），${NETWORK_HINT}`, '联网/在本地 PoseHub 克隆上核对排除清单')
  }
  const patterns = [
    /-v\d/i,
    /(?:^|\/)pre\./i,
    /(?:^|\/)pre\d/i,
    /v1ph/i,
    /\.rejected\./i,
    /\/voice\/[a-z]+(?:-raw)?-v\d/i,
    /\/assets\/bcam\//i,
    /__pycache__/i,
  ]
  const bad = files.filter((item) => patterns.some((pattern) => pattern.test(item.path)))
  if (bad.length > 0) {
    return fail('no-archive-files', `${bad.length} 个留档/占位文件混进分支：${bad.slice(0, 6).map((item) => item.path).join('、')}`, '按卡 §5.2 的 exclude 清单排除后重推（只推当前版）')
  }
  return pass('no-archive-files', '没有 -vN / pre / v1ph / rejected / bcam / __pycache__ 路径')
}

function checkSize(files, archive) {
  const recorded = Number(archive?.sizeMB)
  if (Number.isFinite(recorded) && recorded > MAX_SIZE_MB) {
    return fail('size', `archive.json 记的 ${recorded} MB > ${MAX_SIZE_MB} MB`, '查混进来的大文件（mp4 / 留档）')
  }
  if (files) {
    const bytes = files.reduce((sum, item) => sum + item.size, 0)
    const mb = bytes / (1024 * 1024)
    if (mb > MAX_SIZE_MB) {
      return fail('size', `本期目录 ${round(mb, 1)} MB > ${MAX_SIZE_MB} MB`, '查混进来的 mp4/留档（EP.01–05 实测 42–84 MB）')
    }
    return pass('size', `本期目录 ${round(mb, 1)} MB ≤ ${MAX_SIZE_MB} MB`)
  }
  if (Number.isFinite(recorded) && recorded > 0) {
    return pass('size', `archive.json 记的 ${recorded} MB ≤ ${MAX_SIZE_MB} MB（本地无提交对象，按记录核对）`)
  }
  return warn('size', `量不到本期目录大小（本地无提交对象，archive.json 也没写 sizeMB），${NETWORK_HINT}`, '写 archive.json.sizeMB，或联网/在本地 PoseHub 克隆上核 ls-tree 大小')
}

/** 读分支里的 tl-<lang>.json duration（取不到用本地时间线）。 */
async function tlDurationFrom(repo, sha, episodeDir, lang, ctx) {
  if (repo && episodeDir) {
    for (const sub of ['src', 'src-en']) {
      for (const candidate of [`${episodeDir}/${sub}/assets/tl-${lang}.json`]) {
        const text = await showText(repo, sha, candidate)
        const doc = text ? safeParse(text) : null
        const value = Number(doc?.duration ?? doc?.totalSeconds)
        if (Number.isFinite(value) && value > 0) return { value, source: candidate }
      }
    }
  }
  const local = ctx.project.stage('timeline')?.version
  if (local) {
    const file = join(ctx.project.dir, 'stages', 'timeline', local, `tl-${lang}.json`)
    const doc = json(file)
    const value = Number(doc?.duration ?? doc?.totalSeconds)
    if (Number.isFinite(value) && value > 0) return { value, source: `本地 ${file}` }
  }
  const tl = readTimeline(ctx.project, { lang })
  if (tl.totalSeconds > 0) return { value: Number(tl.totalSeconds), source: '本地时间线' }
  return null
}

function safeParse(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function m4aCandidates(ctx, files, episodeDir, lang, archive) {
  const candidates = []
  if (files && episodeDir) {
    for (const item of files) {
      if (item.path === `${episodeDir}/audio/${lang}.m4a`) candidates.push({ path: item.path, file: null })
    }
  }
  if (archive?.localDir) candidates.push({ path: `audio/${lang}.m4a`, file: join(archive.localDir, 'audio', `${lang}.m4a`) })
  candidates.push({ path: `audio/${lang}.m4a`, file: join(ctx.project.dir, 'audio', `${lang}.m4a`) })
  candidates.push({ path: `audio/${lang}.m4a`, file: join(ctx.versionDir, 'audio', `${lang}.m4a`) })
  return candidates
}

async function checkAudio(ctx, archive, repo, files) {
  const episodeDir = episodeDirOf(archive)
  const langs = new Set()
  for (const row of Array.isArray(archive?.renderRows) ? archive.renderRows : []) {
    const match = /^(zh|en)\b/i.exec(String(row?.lang ?? '').trim())
    if (match) langs.add(match[1].toLowerCase())
  }
  if (langs.size === 0 && files) {
    for (const item of files) {
      const match = /\/audio\/(zh|en)\.m4a$/.exec(item.path)
      if (match) langs.add(match[1])
    }
  }
  if (langs.size === 0) return fail('audio', 'archive.json 没有 renderRows，找不到语言/audio 清单', '写 renderRows（含 lang）或推 audio/<lang>.m4a')
  const problems = []
  const unknown = []
  const checked = []
  for (const lang of langs) {
    const tl = await tlDurationFrom(repo, archive?.sha, episodeDir, lang, ctx)
    const candidates = m4aCandidates(ctx, files, episodeDir, lang, archive)
    const present = candidates.filter((item) => item.file && existsSync(item.file))
    const inTree = candidates.find((item) => item.file === null)
    if (present.length === 0) {
      if (inTree && tl) {
        unknown.push(`${lang}.m4a 在分支里（时长需联网/本地克隆核对）`)
        continue
      }
      problems.push(`${lang} 缺 audio/${lang}.m4a`)
      continue
    }
    if (!tl) {
      problems.push(`${lang} 找不到 tl 时长，无法核对 m4a`)
      continue
    }
    const duration = await probeDuration(present[0].file)
    if (duration === null) {
      problems.push(`${lang}.m4a ffprobe 读不出时长`)
      continue
    }
    const delta = Math.abs(duration - tl.value)
    if (delta > 0.05) {
      problems.push(`${lang}.m4a ${round(duration)}s ≠ tl ${round(tl.value)}s（差 ${round(delta)}s）`)
      continue
    }
    checked.push(`${lang}.m4a ${round(duration)}s`)
  }
  if (problems.length > 0) {
    return fail('audio', problems.join('；'), '用 S11 的 m4a（audio/<lang>.m4a 要与 src/assets/tl-<lang>.json 同一版，差 ≤0.05s）')
  }
  if (unknown.length > 0) {
    return warn('audio', `分支里 audio 存在，但本地没有 m4a 可量：${unknown.join('、')}`, `把 audio/<lang>.m4a 放回项目 audio/，或联网核对；${NETWORK_HINT}`)
  }
  return pass('audio', `${checked.join(' / ')} 与 tl 一致`)
}

function findSection(readme, keyword) {
  const sections = []
  const regex = /^##\s+.*$/gm
  const indices = []
  let match
  while ((match = regex.exec(readme)) !== null) indices.push({ index: match.index, title: match[0] })
  for (let i = 0; i < indices.length; i += 1) {
    const start = indices[i].index
    const end = i + 1 < indices.length ? indices[i + 1].index : readme.length
    sections.push({ title: indices[i].title, body: readme.slice(start, end) })
  }
  for (let i = sections.length - 1; i >= 0; i -= 1) {
    if (sections[i].title.includes(keyword)) return sections[i]
  }
  return sections.length > 0 ? sections[sections.length - 1] : null
}

function parseTableRows(sectionBody) {
  const rows = []
  for (const line of String(sectionBody ?? '').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('|')) continue
    const cells = trimmed.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())
    if (cells.length < 7) continue
    if (cells.some((cell) => /^-{2,}$/.test(cell) || /^:?-+:?$/.test(cell))) continue
    if (/^(期|episode)$/i.test(cells[0])) continue
    rows.push(cells)
  }
  return rows
}

async function readReadme(archive, repo, ctx) {
  const sha = archive?.sha
  const fromRepo = await showText(repo, sha, 'breaking-sci/README.md')
  if (fromRepo) return { text: fromRepo, source: `git show ${String(sha).slice(0, 12)}:breaking-sci/README.md` }
  const candidates = [
    join(archive?.localDir ?? '', 'breaking-sci', 'README.md'),
    join(ctx.project.dir, 'breaking-sci', 'README.md'),
    join(ctx.versionDir, 'breaking-sci', 'README.md'),
  ].filter((file) => file && existsSync(file))
  for (const file of candidates) return { text: readFileSync(file, 'utf8'), source: file }
  return null
}

async function checkReadmeRow(ctx, archive, repo) {
  const readme = await readReadme(archive, repo, ctx)
  if (!readme) return fail('readme-row', '找不到 breaking-sci/README.md', '在分支 README 末尾加「本轮任务」一节（7 列表格）')
  const section = findSection(readme.text, '本轮任务') ?? findSection(readme.text, '任务')
  if (!section) return fail('readme-row', 'README 里没有「本轮任务」一节', '照卡 §5.3 加一节：日期+期号+语言版本、改动、7 列表格、命令、自检抽帧')
  const rows = parseTableRows(section.body)
  if (rows.length === 0) return fail('readme-row', '「本轮任务」一节里没有任务表（7 列）', '表格 7 列：期/语言/工程/帧数/时长/音频（含 LUFS）/输出文件名')
  const problems = []
  for (const cells of rows) {
    const [episode, lang, project, framesRaw, durationRaw, audio, output] = cells
    const frames = Number(String(framesRaw).replace(/[^\d]/g, ''))
    const durationMatch = /([\d.]+)\s*s/.exec(durationRaw)
    const duration = durationMatch ? Number(durationMatch[1]) : null
    if (!Number.isFinite(frames) || frames <= 0) problems.push(`${lang || episode} 帧数「${framesRaw}」不是数字`)
    if (duration === null) problems.push(`${lang || episode} 时长「${durationRaw}」读不出秒数`)
    if (Number.isFinite(frames) && duration !== null && frames !== Math.round(duration * 30)) {
      problems.push(`${lang || episode} 帧数 ${frames} ≠ round(${duration}×30)=${Math.round(duration * 30)}`)
    }
    if (!NAME_RE.test(output)) problems.push(`${lang || episode} 输出文件名「${output}」不符合命名规则`)
    if (!/LUFS/i.test(audio)) problems.push(`${lang || episode} 音频列没写 LUFS`)
    if (!String(project ?? '').trim()) problems.push(`${lang || episode} 工程列为空`)
  }
  if (problems.length > 0) return fail('readme-row', problems.slice(0, 8).join('；'), '改表：帧数 = round(tl.duration×30)；输出名 breaking-sci-epNN-<slug>-<lang>-1080x1920-v<版本>.mp4；音频列写 LUFS')
  return pass('readme-row', `${rows.length} 行：帧数 / 输出名 / LUFS 都对得上`)
}

async function checkReadmeSelfcheck(ctx, archive, repo) {
  const readme = await readReadme(archive, repo, ctx)
  if (!readme) {
    const rows = Array.isArray(archive?.renderRows) ? archive.renderRows : []
    const checks = rows.filter((row) => Array.isArray(row?.selfCheck) && row.selfCheck.length >= 4)
    if (checks.length > 0 && checks.length === rows.length) return pass('readme-selfcheck', `${rows.length} 种语言各有 ≥4 个自检时间点（按 archive.renderRows）`)
    return fail('readme-selfcheck', '找不到 README，也没有完整的 selfCheck 记录', '新一节写自检抽帧：每种语言 ≥3 个关键时刻 + 1 个 tag 时间点')
  }
  const section = findSection(readme.text, '本轮任务') ?? findSection(readme.text, '任务')
  const body = String(section?.body ?? readme.text)
  const index = body.search(/自检抽帧/)
  const tailText = index >= 0 ? body.slice(index) : body
  const perLang = new Map()
  for (const line of tailText.split(/\r?\n/)) {
    const match = /^\s*[-*]?\s*(zh|en)\s*[：:]/i.exec(line)
    if (!match) continue
    const times = [...line.matchAll(/(\d+(?:\.\d+)?)\s*s/g)].map((item) => Number(item[1]))
    perLang.set(match[1].toLowerCase(), times.length)
  }
  if (perLang.size === 0) {
    const rows = Array.isArray(archive?.renderRows) ? archive.renderRows : []
    const checks = rows.filter((row) => Array.isArray(row?.selfCheck) && row.selfCheck.length >= 4)
    if (rows.length > 0 && checks.length === rows.length) return pass('readme-selfcheck', `${rows.length} 种语言各有 ≥4 个自检时间点（按 archive.renderRows）`)
    return fail('readme-selfcheck', 'README 的自检抽帧里没有 zh/en 时间点', '每种语言写一行：zh：41.4 s、51.9 s、54.5 s、78.0 s（含 tag）')
  }
  const short = [...perLang.entries()].filter(([, count]) => count < 4)
  if (short.length > 0) {
    return fail('readme-selfcheck', `${short.map(([lang, count]) => `${lang} 只有 ${count} 个`).join('、')}（要 ≥3 关键时刻 + 1 tag = 4）`, '每种语言补到 4 个时间点（含片尾 tag）')
  }
  return pass('readme-selfcheck', [...perLang.entries()].map(([lang, count]) => `${lang} ${count} 个`).join(' / '))
}

async function checkMediaReadme(ctx, archive, repo) {
  const episodeDir = episodeDirOf(archive)
  let content = episodeDir ? await showText(repo, archive?.sha, `${episodeDir}/media/README.md`) : null
  if (!content) {
    const candidates = [
      join(ctx.project.dir, 'media', 'README.md'),
      episodeDir ? join(ctx.project.dir, ...episodeDir.split('/'), 'media', 'README.md') : null,
      join(ctx.versionDir, 'media', 'README.md'),
    ].filter((file) => file && existsSync(file))
    if (candidates.length > 0) content = readFileSync(candidates[0], 'utf8')
  }
  if (!content) return fail('media-readme', '找不到本期 media/README.md', '补写：素材来源分支 @ 40 位 SHA 和目录、规格、mp4 不在分支的理由、改名表')
  const branch = /[a-z][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*/i.exec(content)
  const shaMatch = /\b[0-9a-f]{8,40}\b/i.exec(content)
  const problems = []
  if (!branch) problems.push('没写来源分支名（如 codex/vid-ep05-wrist）')
  if (!shaMatch) problems.push('没写 ≥8 位 SHA')
  if (problems.length > 0) return fail('media-readme', problems.join('；'), 'media/README.md 写清来源分支 @ SHA 和目录')
  return pass('media-readme', `media/README.md 有来源分支 ${branch[0]} @ ${shaMatch[0].slice(0, 8)}…`)
}

async function checkWorktreeClean(ctx, archive, repo) {
  const recorded = String(archive?.worktree ?? '').trim()
  if (repo) {
    const result = await git(['worktree', 'list', '--porcelain'], repo.dir)
    if (result.code === 0) {
      const worktrees = String(result.stdout)
        .split(/\r?\n/)
        .filter((line) => line.startsWith('worktree '))
        .map((line) => line.slice('worktree '.length).trim())
      const leftovers = worktrees.filter((path) => /(?:^|[\\/])(vbs|wt)-|vbs-\d+|breaking-sci-wt/i.test(path))
      if (leftovers.length > 0) {
        return fail('worktree-clean', `还有临时 worktree 没 remove：${leftovers.slice(0, 4).join('、')}`, 'git worktree remove <临时目录>（推完就删）')
      }
      return pass('worktree-clean', `本机仓库只有 ${worktrees.length} 个 worktree，没有临时残留`)
    }
    return warn('worktree-clean', `git worktree list 跑不了：${tail(result.stderr)}`, `检查本地 3D-Pose-Hub 仓库；${NETWORK_HINT}`)
  }
  if (recorded && existsSync(recorded)) {
    return fail('worktree-clean', `archive.json 记的临时 worktree 还在：${recorded}`, 'git worktree remove 掉再交件')
  }
  if (recorded) return pass('worktree-clean', `archive.json 记的 worktree ${recorded} 已不存在`)
  return warn('worktree-clean', `没有本地仓库可查 git worktree list，${NETWORK_HINT}`, '把 archive.json.repo 指向本地 PoseHub 克隆，或联网核对')
}

function checkLocalKept(ctx, archive) {
  const kept = Array.isArray(archive?.localKept) ? archive.localKept.map((item) => String(item).trim()).filter(Boolean) : []
  if (kept.length === 0) return fail('local-kept', 'archive.json 没有 localKept（本地留档清单）', '按卡 §5.1 列本地留档：上一版成片 / mix / tl / 稿子（改名 -vN，永不覆盖）')
  const bases = [archive?.localDir, ctx.project.dir, ctx.versionDir].filter((item) => typeof item === 'string' && item.trim())
  const missing = []
  for (const entry of kept) {
    const rel = entry.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '')
    const found = bases.some((base) => existsSync(join(base, rel)))
    if (!found) missing.push(entry)
  }
  if (missing.length > 0) {
    return fail('local-kept', `本地留档不见了：${missing.slice(0, 6).join('、')}`, '从 git 历史恢复并改名留档（-vN / rejected），被覆盖 = fail')
  }
  return pass('local-kept', `${kept.length} 项本地留档都在`)
}

// ── 入口 ───────────────────────────────────────────────────────────────────

export async function runChecks(ctx) {
  jsonCache.clear()
  const archive = json(join(ctx.versionDir, 'archive.json'))
  if (!archive) {
    return summarize(
      applyLevels(stationId, [
        'pushed',
        'append-only',
        'author',
        'layout',
        'no-mp4',
        'no-archive-files',
        'size',
        'audio',
        'readme-row',
        'readme-selfcheck',
        'media-readme',
        'worktree-clean',
        'local-kept',
      ].map((id) => fail(id, '交件目录里没有 archive.json', '推完分支后写 archive.json（branch/remote/parent/sha/author/episodeDir/pushed/renderRows/localKept）再交件'))),
    )
  }
  const repo = await findRepo(ctx, archive)
  const sha = String(archive.sha ?? '').trim()
  const episodeDir = episodeDirOf(archive)
  const [files, changed] = await Promise.all([
    episodeDir && repo ? treeFiles(repo, sha, episodeDir) : Promise.resolve(null),
    repo && archive.parent ? changedPaths(repo, sha, String(archive.parent)) : Promise.resolve(null),
  ])

  const results = []
  results.push(await checkPushed(ctx, archive))
  results.push(await checkAppendOnly(ctx, archive, repo))
  results.push(await checkAuthor(archive, repo))
  results.push(await checkLayout(archive, files, changed))
  results.push(checkNoMp4(files, archive))
  results.push(checkNoArchiveFiles(files))
  results.push(checkSize(files, archive))
  results.push(await checkAudio(ctx, archive, repo, files))
  results.push(await checkReadmeRow(ctx, archive, repo))
  results.push(await checkReadmeSelfcheck(ctx, archive, repo))
  results.push(await checkMediaReadme(ctx, archive, repo))
  results.push(await checkWorktreeClean(ctx, archive, repo))
  results.push(checkLocalKept(ctx, archive))
  // LEVELS.json 运行时读：后段 S06–S14 的 hard id 即使检查器给 WARN 也按 FAIL（Hark 审）
  return summarize(applyLevels(stationId, results))
}
