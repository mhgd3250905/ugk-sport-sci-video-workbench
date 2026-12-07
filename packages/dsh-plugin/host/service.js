/**
 * 工作台业务服务：插件与 core 之间的唯一适配层。
 *
 * 每个方法都返回**可直接 JSON 化**的对象（Client 端不需要知道 core 的内部结构），
 * 时间字段一律附带 +08:00 的 `*Label`，浏览器不做时区换算。
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { core } from './core.js'
import { loadSettings, rootsOf, saveSettings } from './settings.js'

/**
 * @param {{config?: Record<string, any>, logger?: Console}} options
 */
export function createService({ config = {}, logger = console } = {}) {
  let settings = loadSettings(config)
  let roots = rootsOf(settings)

  const refresh = () => {
    settings = loadSettings(config)
    roots = rootsOf(settings)
    return roots
  }

  /** 项目根变了就重建 roots（设置页保存后调用）。 */
  const setSettings = (patch) => {
    settings = saveSettings(patch, config)
    roots = rootsOf(settings)
    core.ensureRoots(roots)
    return settings
  }

  const projectDirOf = (slug) => join(roots.projectsRoot, slug)

  /**
   * 把 core 的 Project 映射成 Client 契约里的 ProjectBrief。
   * @param {import('../../core/src/project.js').Project} project
   */
  const brief = (project) => {
    const summary = project.summary()
    const next = project.nextStage()
    return {
      slug: project.slug,
      title: project.data.title,
      episode: project.data.episode || '',
      createdAt: project.data.createdAt,
      createdAtLabel: core.formatShanghaiShort(project.data.createdAt),
      updatedAt: project.data.updatedAt,
      updatedAtLabel: core.formatShanghaiShort(project.data.updatedAt),
      progress: { done: summary.done, total: summary.total, counts: summary.counts },
      nextStage: next ? { id: next.id, title: next.title } : null,
    }
  }

  /** @param {import('../../core/src/project.js').Project} project */
  const detail = (project) => {
    const stages = core.STAGES.map((stage) => {
      const record = project.stage(stage.id)
      const readiness = project.stageReadiness(stage.id)
      return {
        id: stage.id,
        order: stage.order,
        title: stage.title,
        group: stage.group,
        gate: stage.gate,
        description: stage.description,
        state: record.state,
        stateLabel: core.STATE_LABEL[record.state],
        version: record.version,
        note: record.note ?? '',
        ready: readiness.ready,
        blockedReason: readiness.reason,
        dependsOn: stage.dependsOn,
        updatedAtLabel: core.formatShanghaiShort(record.updatedAt),
      }
    })
    return {
      ...brief(project),
      dir: project.dir,
      spec: project.data.spec,
      stages,
    }
  }

  /** @param {import('../../core/src/project.js').Project} project */
  const history = (project, limit = 20) =>
    project.recentHistory(limit).map((entry) => ({
      at: entry.at,
      atLabel: core.formatShanghaiShort(entry.at),
      action: entry.action,
      stage: entry.stage,
      version: entry.version,
      note: entry.note,
      by: entry.by,
    }))

  const resolveProject = (slug) => {
    if (typeof slug !== 'string' || !core.isValidSlug(slug)) {
      throw new Error('项目标识无效。')
    }
    const dir = projectDirOf(slug)
    if (!existsSync(join(dir, 'project.json'))) {
      throw new Error(`找不到项目「${slug}」。`)
    }
    return core.Project.load(dir)
  }

  return {
    get roots() {
      return roots
    },
    get settings() {
      return settings
    },
    get coreVersion() {
      return '0.1.0'
    },

    /** 首屏：设置 + 项目列表 + 向导默认值。 */
    bootstrap() {
      const projects = core.Project.list(roots.projectsRoot).map(brief)
      return {
        settings,
        projects,
        defaults: {
          episode: suggestEpisode(projects),
          projectsRoot: roots.projectsRoot,
        },
      }
    },

    listProjects() {
      return core.Project.list(roots.projectsRoot).map(brief)
    },

    getProject(slug) {
      const project = resolveProject(slug)
      return { project: detail(project), history: history(project) }
    },

    /**
     * 新建一期。可选：从 TEMPLATE 播种 + 同步写选题三件套。
     * @param {{title?: string, episode?: string, fromTemplate?: boolean, brief?: Record<string,string>}} input
     */
    async createProject(input = {}) {
      const title = String(input.title ?? '').trim()
      if (title === '') throw new Error('标题不能为空。')
      const episode = String(input.episode ?? '').trim()
      if (episode !== '' && !/^EP\.\d{1,3}$/.test(episode)) {
        throw new Error('期号格式应为 EP.05 这种（EP. + 数字）。')
      }
      const slug = makeSlug(title, episode)
      core.ensureRoots(roots)
      const project = core.Project.create({
        projectsRoot: roots.projectsRoot,
        slug,
        title,
        episode,
        roots: roots.projectsRoot,
      })

      let seeded = null
      const briefFields = input.brief ?? {}
      const hasBrief = Object.values(briefFields).some(
        (value) => typeof value === 'string' && value.trim() !== '',
      )
      if (input.fromTemplate !== false) {
        try {
          // 向导已经给了选题三件套就不再播种模板 brief，避免同阶段出现两个版本
          seeded = await core.seedFromTemplate(project, { brief: !hasBrief })
          project.recordHistory({
            action: 'seed',
            stage: 'copy',
            note: `从模板播种 ${seeded.seeded.map((item) => `${item.stage}/${item.version}`).join('、')}`,
          })
          project.save()
        } catch (error) {
          logger.warn?.(`video-workbench: 模板播种失败：${error instanceof Error ? error.message : error}`)
          seeded = null
        }
      }

      if (hasBrief) {
        const written = await core.writeBrief(project, briefFields, {
          note: '新建向导写入选题三件套',
          generator: '新建向导',
        })
        project.recordHistory({ action: 'run', stage: 'brief', version: written.version, note: '向导写入' })
        project.save()
      }

      const fresh = core.Project.load(project.dir)
      return { project: detail(fresh), seeded: Boolean(seeded) }
    },

    async writeBrief(slug, fields = {}) {
      const project = resolveProject(slug)
      const written = await core.writeBrief(project, fields, {
        note: '看板补登选题三件套',
        generator: '看板',
      })
      project.recordHistory({ action: 'run', stage: 'brief', version: written.version, note: '补登' })
      project.save()
      const fresh = core.Project.load(project.dir)
      return {
        project: detail(fresh),
        brief: { version: written.version, markdown: written.markdown, checks: written.checks },
      }
    },

    approve(slug, stageId, note) {
      const project = resolveProject(slug)
      project.approve(stageId, { note, by: '开哥' })
      const fresh = core.Project.load(project.dir)
      return { project: detail(fresh), history: history(fresh) }
    },

    reject(slug, stageId, note) {
      const project = resolveProject(slug)
      project.reject(stageId, { note, by: '开哥' })
      const fresh = core.Project.load(project.dir)
      return { project: detail(fresh), history: history(fresh) }
    },

    history(slug, limit) {
      const project = resolveProject(slug)
      return { history: history(project, Number(limit) > 0 ? Number(limit) : 20) }
    },

    getSettings() {
      return { settings }
    },

    updateSettings(patch) {
      const saved = setSettings(patch)
      return { settings: saved }
    },

    /**
     * 环境自检：与 `vwb doctor` 同一套判定，但只读、不建目录。
     */
    doctor() {
      refresh()
      /** @type {{name: string, ok: boolean, detail: string, fix: string}[]} */
      const checks = []
      const add = (name, ok, detail, fix) => checks.push({ name, ok, detail, fix })

      add('node', true, process.version, '')
      const python = core.probeVersion(settings.pythonPath, ['--version'])
      add('python', Boolean(python), python ?? `未找到 ${settings.pythonPath}`, '设置页里配置 python 路径')
      const edge = core.probeVersion(settings.pythonPath, ['-m', 'edge_tts', '--version'])
      add('edge-tts', Boolean(edge), edge ?? 'python -m edge_tts 不可用', 'pip install edge-tts')
      const ffmpeg = core.probeVersion(settings.ffmpegPath, ['-version'])
      add('ffmpeg', Boolean(ffmpeg), firstLine(ffmpeg) ?? `未找到 ${settings.ffmpegPath}`, '把 ffmpeg 加进 PATH 或填绝对路径')
      const ffprobe = core.probeVersion(settings.ffmpegPath.replace(/ffmpeg(\.exe)?$/i, 'ffprobe$1'), ['-version'])
      add('ffprobe', Boolean(ffprobe), firstLine(ffprobe) ?? '未找到 ffprobe', '与 ffmpeg 同目录')
      const template = core.defaultTemplateDir()
      add('TEMPLATE', existsSync(join(template, 'src')), template, '从仓库根同步 TEMPLATE/')
      add(
        '项目根',
        existsSync(settings.projectsRoot) || true,
        settings.projectsRoot,
        '',
      )
      add(
        '缓存重定向',
        core.IS_WINDOWS ? /^[Ee]:[\\/]/.test(settings.cacheRoot) : true,
        `TEMP → ${settings.cacheRoot}`,
        core.IS_WINDOWS ? 'Windows 上缓存必须在 E 盘（C 盘不写）' : '',
      )
      return { checks }
    },
  }
}

/** EP 号建议：现有最大 +1。 */
function suggestEpisode(projects) {
  let max = 0
  for (const project of projects) {
    const match = /^EP\.(\d+)$/.exec(project.episode ?? '')
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `EP.${String(max + 1).padStart(2, '0')}`
}

/** 从标题生成 slug；中文标题退化为 ep-NN。 */
function makeSlug(title, episode) {
  const fromTitle = core.slugify(title)
  if (fromTitle !== 'ep') return fromTitle
  const number = /^EP\.(\d+)$/.exec(episode)?.[1]
  return number ? `ep-${String(Number(number)).padStart(2, '0')}` : fromTitle
}

function firstLine(text) {
  if (!text) return null
  const line = String(text).split(/\r?\n/)[0].trim()
  return line.length > 70 ? `${line.slice(0, 70)}…` : line
}
