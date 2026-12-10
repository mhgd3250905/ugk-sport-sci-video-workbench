/**
 * ④ 分镜素材 · 派给 PoseHub 做（开哥 2026-12-10）：
 *  「我们是基于 PoseHub 项目的素材去制作视频需要的内容；新增素材可以保存在 PoseHub 的某个位置做分支保存，
 *   但是不能把 PoseHub 已有的东西修改改坏了」。
 * 这里只出任务书（落在 <项目>/materials/posehub/<id>/任务书.md）；开会话由插件用 DSH sessionController 做，cwd = PoseHub 目录。
 */
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ensureDir, readJson, writeJson, writeText } from './atomic.js'
import { renderMaterialListMarkdown } from './shot-materials.js'

export const POSEHUB_TASK_FILE = '任务书.md'
export const POSEHUB_REPORT_FILE = '交付说明.md'

export function poseHubTaskRoot(project) {
  return join(project.dir, 'materials', 'posehub')
}

function newId(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  const t = new Date(now.getTime() + 8 * 3600_000)
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}-${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}${pad(t.getUTCSeconds())}`
}

/** 期号 → 分支/目录用的短名（EP.947 → ep947）。 */
export function episodeTag(project) {
  const raw = String(project.data?.episode || project.slug || 'video')
  return raw.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'video'
}

/**
 * 任务书全文。
 * @param {any} list buildMaterialList 的结果（已按要派的镜过滤）
 * @param {{poseHubDir: string, branch: string, saveRel: string, worktree: string, taskDir: string, id: string}} o
 */
export function renderPoseHubTask(list, o) {
  const head = [list.project.episode, list.project.title].filter(Boolean).join(' ')
  const keys = list.shots.map((s) => '@' + s.key).join('、')
  return [
    `# PoseHub 素材任务｜${head} · ${o.id}`,
    '',
    '## 你在做什么',
    `视频工作台在做一期竖屏科普短视频，下面这几镜缺画面素材：${keys || '（无）'}。`,
    `**我们是基于 PoseHub 项目里已有的动作素材，去制作这条视频需要的画面**：先在 PoseHub 里找能用的现成动作（动作库、catalog、已渲染的成品），按每镜的要求选段、调机位、导出或渲染成工作台要的格式。PoseHub 本身是给 App 用的正式动作库，这次只是借用它的素材和工具。`,
    '',
    '## 铁规矩：PoseHub 已有的东西一点都不能改坏',
    `1. 仓库在 \`${o.poseHubDir}\`，别的 AI 也在里面干活。先 \`git status\` 看清现状；**不要**在当前分支上改，**不要** stash / reset / checkout / clean 掉任何未提交的改动。`,
    `2. 用独立工作树干活：\`git -C "${o.poseHubDir}" worktree add "${o.worktree}" -b ${o.branch} main\`（main 不存在就用当前 HEAD），之后所有操作都在这个工作树里。会话开在 \`${o.groupDir}\`（素材专用目录，不在 PoseHub 仓库里），PoseHub 只按绝对路径读。`,
    '3. 已有文件一个都不改、不删、不改名（动作数据、catalog、模型、贴图、脚本、发布配置都算）。现有脚本需要改才能用时，复制一份到下面的新目录再改。',
    `4. 新增的东西（导出/渲染脚本、参数、新动作草稿、中间产物清单）只放在工作树的 \`${o.saveRel}/\` 下，在分支 \`${o.branch}\` 提交并推到 origin 同名分支保存。大文件（mp4、帧序列）不要提交进 git，只在交付说明里写路径。`,
    '5. 不合并 main，不打 tag，不发 Release，不上传 R2/服务器，不切 dev/beta/stable 指针，不改 catalog。',
    '6. 渲染一次只跑一个，等这个跑完再跑下一个（显卡和内存有限）。',
    `7. 库里找不到合适动作、需要新做的：先出草稿（3–5 张关键帧或几秒低清预览，放 \`${o.saveRel}/drafts/<key>/\`），在交付说明里写清楚，**停下来等开哥验收**，不要直接正式渲染。`,
    '8. 做好的素材只复制到下面每镜写的「放哪」（工作台收件箱），文件名照写；工作台项目里别的东西不要动。',
    '',
    '## 做完交付',
    `写 \`${join(o.taskDir, POSEHUB_REPORT_FILE)}\`：每镜一行——用了 PoseHub 哪个动作（id@版本、起止帧）还是新做草稿、交付文件放哪、没做成的原因；最后写分支名和提交号。写完在会话里回一句「已交付」。`,
    '',
    ...renderContext(list.context),
    '---',
    '',
    renderMaterialListMarkdown(list),
  ].join('\n')
}

/** 本期上下文（新会话没有分镜会话的记忆，由工作台转述）。 */
function renderContext(ctx) {
  if (!ctx) return []
  const cell = (v) => String(v || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim() || '—'
  const out = ['## 这期在讲什么（先读，决定画面怎么做）']
  if (ctx.thesis) out.push(`- 核心论点：${ctx.thesis}`)
  if (ctx.hook) out.push(`- 钩子：${ctx.hook}`)
  if (ctx.audience) out.push(`- 给谁看：${ctx.audience}`)
  out.push('- 每镜的画面要帮观众看懂这一句口播在说什么；动作幅度要在手机上一眼看得出。')
  out.push('')
  if (ctx.board?.length) {
    out.push('## 整期分镜（★ = 这一单要做的镜）')
    out.push('')
    out.push('| # | 镜 | 画面 | 口播 | 素材 |')
    out.push('|---|---|---|---|---|')
    for (const row of ctx.board) out.push(`| ${row.index} | ${row.mine ? '★ ' : ''}@${row.key} | ${cell(row.picture)} | ${cell(row.voice)} | ${cell(row.asset)} |`)
    out.push('')
    out.push('前后镜要接得上：同一期的人物模型、画法、机位习惯、道具（比如同一把椅子）尽量一致。本期其他镜已交付的素材在工作台收件箱里，可以对照着做。')
    out.push('')
  }
  if (ctx.notes?.length) {
    out.push('## 开哥对这几镜的要求（必须照做）')
    for (const note of ctx.notes) out.push(`- @${note.key}（${note.kind}）：${note.text}`)
    out.push('')
  }
  return out
}

/** 新建一份任务书（每次新文件夹，不覆盖）。 */
export function createPoseHubTask(project, list, { poseHubDir, now = new Date() } = {}) {
  const root = poseHubTaskRoot(project)
  ensureDir(root)
  let id = newId(now)
  let n = 1
  while (existsSync(join(root, id))) id = `${newId(now)}-${++n}`
  const dir = join(root, id)
  ensureDir(dir)
  const tag = episodeTag(project)
  const branch = `video/${tag}-${id}`
  const saveRel = `video-assets/${tag}`
  const parent = String(poseHubDir).replace(/[\\/]+$/, '')
  // 每单一个目录 = DSH 里一个分组（分组按目录认）；工作树放在它下面的 repo/
  const groupDir = `${parent}-video/${tag}-${id}`
  const worktree = `${groupDir}/repo`
  const text = renderPoseHubTask(list, { poseHubDir, branch, saveRel, worktree, groupDir, taskDir: dir, id })
  writeText(join(dir, POSEHUB_TASK_FILE), text)
  const record = { id, keys: list.shots.map((s) => s.key), branch, saveRel, worktree, groupDir, poseHubDir, createdAt: now.toISOString(), agent: null }
  writeJson(join(dir, 'task.json'), record)
  return { ...record, dir, file: join(dir, POSEHUB_TASK_FILE), text }
}

export function updatePoseHubTask(project, id, patch) {
  const file = join(poseHubTaskRoot(project), id, 'task.json')
  const next = { ...(readJson(file, {}) ?? {}), ...patch }
  writeJson(file, next)
  return next
}

/** 已派的任务（新的在前），带是否已写交付说明。 */
export function listPoseHubTasks(project) {
  const root = poseHubTaskRoot(project)
  if (!existsSync(root)) return []
  return readdirSync(root)
    .map((id) => {
      const rec = readJson(join(root, id, 'task.json'), null)
      return rec ? { ...rec, dir: join(root, id), reported: existsSync(join(root, id, POSEHUB_REPORT_FILE)) } : null
    })
    .filter(Boolean)
    .sort((a, b) => b.id.localeCompare(a.id))
}
