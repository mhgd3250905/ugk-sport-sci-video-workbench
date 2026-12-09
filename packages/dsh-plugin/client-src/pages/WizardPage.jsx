/**
 * 新建一期 · 4 步向导
 *   1) 期号 + 中文题目
 *   2) 选模板（默认 workbench/TEMPLATE/src）：显示模板段落（GET /template），创建时按模板播种文案骨架
 *   3) 选题三件套四问（受众必填，其余可后补）
 *   4) 汇总预览 → POST /projects（带 brief、templateSrc）→ 成功后由 App 切到看板
 *
 * 交互约定：提交中禁用按钮；出错用中文显示在表单里，不吞异常；回车=下一步/提交。
 * 模板路径清空 = 走空项目（文案为空，到「文案」页手动新建）；模板读不出来只警告不拦创建。
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from '../components/Icons.jsx'
import { Field } from '../components/FormField.jsx'

const STEPS = [
  { key: 1, label: '期号与标题' },
  { key: 2, label: '选模板' },
  { key: 3, label: '选题三件套' },
  { key: 4, label: '确认创建' },
]

const APP_OPTIONS = [
  { value: '', label: '请选择片尾 App（可后补）' },
  { value: 'Flare', label: 'Flare' },
  { value: '手腕训练助手', label: '手腕训练助手' },
  { value: 'HipLab', label: 'HipLab' },
  { value: '其他', label: '其他（手动填写）' },
]

export default function WizardPage({ defaults, projects = [], onCancel, onCreated }) {
  const uid = useId()
  const headingRef = useRef(null)

  const [step, setStep] = useState(1)
  const [episode, setEpisode] = useState(defaults?.episode ?? 'EP.07')
  const [title, setTitle] = useState('')
  const [audience, setAudience] = useState('')
  const [thesis, setThesis] = useState('')
  const [hook, setHook] = useState('')
  const [appChoice, setAppChoice] = useState('')
  const [appOther, setAppOther] = useState('')
  const [showErrors, setShowErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  /** 选模板（Hark 2026-12-08）：空字符串 = 建空项目；其余 = 按模板新建骨架。 */
  const [templateSrc, setTemplateSrc] = useState('')
  const [template, setTemplate] = useState({
    status: 'loading',
    src: '',
    scenes: [],
    keys: [],
    error: '',
  })

  const loadTemplate = useCallback(async (src = '') => {
    setTemplate((current) => ({ ...current, status: 'loading', error: '' }))
    try {
      const data = await api.getTemplate(src)
      const scenes = Array.isArray(data?.scenes) ? data.scenes : []
      setTemplate({
        status: 'ready',
        src: String(data?.src ?? ''),
        scenes,
        keys: Array.isArray(data?.keys) ? data.keys : scenes.map((scene) => scene.key),
        error: '',
      })
      // 首次打开：把 Host 解析出来的默认模板路径填进输入框。
      if (String(src).trim() === '' && data?.src) setTemplateSrc(String(data.src))
      return data
    } catch (cause) {
      setTemplate((current) => ({
        ...current,
        status: 'error',
        error: cause instanceof Error ? cause.message : String(cause),
      }))
      return null
    }
  }, [])

  useEffect(() => {
    loadTemplate('')
  }, [loadTemplate])

  useEffect(() => {
    headingRef.current?.focus()
  }, [step])

  const app = appChoice === '其他' ? appOther.trim() : appChoice
  const hasBriefDraft = Boolean(audience.trim() || thesis.trim() || hook.trim() || app)
  const episodeValue = episode.trim()
  const usedEpisodes = new Set(
    (projects ?? []).map((project) => String(project.episode ?? '').trim()).filter(Boolean),
  )

  const stepOneErrors = {
    episode: !episodeValue
      ? '期号不能为空。'
      : !/^EP\.\d{1,3}$/.test(episodeValue)
        ? '期号格式应为 EP.05 这种（EP. + 数字）。'
        : usedEpisodes.has(episodeValue)
          ? `期号 ${episodeValue} 已被使用，换一个期号。`
          : '',
    title: !title.trim()
      ? '题目不能为空。'
      : title.trim().length > 40
        ? '题目超过 40 字，短一点更像一期标题。'
        : '',
  }

  const stepTwoErrors = {
    audience: !audience.trim()
      ? '受众必填：越具体越少返工。'
      : audience.trim().length > 60
        ? '受众超过 60 字，压到一句里。'
        : '',
    thesis: thesis.trim().length > 40 ? '核心论点建议压到 40 字以内。' : '',
    hook: hook.trim().length > 30 ? '钩子要 3 秒内说完，建议压到 30 字以内。' : '',
    app:
      appChoice === '其他' && !appOther.trim()
        ? '选了「其他」就写一下 App 名字。'
        : appOther.trim().length > 20
          ? 'App 名字超过 20 字。'
          : '',
  }

  const currentErrors = step === 1 ? stepOneErrors : step === 3 ? stepTwoErrors : {}
  const hasError = Object.values(currentErrors).some(Boolean)

  const focusFirstInvalid = () => {
    const firstKey = Object.keys(currentErrors).find((key) => currentErrors[key])
    if (!firstKey) return
    const map = {
      episode: 'episode',
      title: 'title',
      audience: 'audience',
      thesis: 'thesis',
      hook: 'hook',
      app: 'app-other',
    }
    const id = `${uid}-${map[firstKey]}`
    window.setTimeout(() => document.getElementById(id)?.focus(), 0)
  }

  const goNext = () => {
    if (hasError) {
      setShowErrors(true)
      focusFirstInvalid()
      return
    }
    setShowErrors(false)
    setStep((value) => Math.min(STEPS.length, value + 1))
  }

  const goBack = () => {
    setShowErrors(false)
    setSubmitError('')
    setStep((value) => Math.max(1, value - 1))
  }

  const submit = async () => {
    if (submitting) return
    if (hasError) {
      setShowErrors(true)
      focusFirstInvalid()
      return
    }
    const brief = {}
    if (audience.trim()) brief.audience = audience.trim()
    if (thesis.trim()) brief.thesis = thesis.trim()
    if (hook.trim()) brief.hook = hook.trim()
    if (app) brief.app = app

    setSubmitting(true)
    setSubmitError('')
    try {
      const payload = {
        title: title.trim(),
        episode: episodeValue,
        fromTemplate: true,
        brief,
      }
      // 按模板新建（Hark 2026-12-08）：带 templateSrc 时 Host 会生成「段落键 + 中文段名、正文为空」的骨架。
      // 清空模板路径 → 不带 templateSrc，走空项目。
      if (templateSrc.trim() !== '') payload.templateSrc = templateSrc.trim()
      const result = await api.createProject(payload)
      onCreated?.(result)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : String(error))
      setSubmitting(false)
    }
  }

  const onSubmit = (event) => {
    event.preventDefault()
    if (submitting) return
    if (step < STEPS.length) goNext()
    else submit()
  }

  const templateChosen = templateSrc.trim() !== ''
  const templateSummary = !templateChosen
    ? '空项目：文案为空，到「文案」页手动新建'
    : template.status === 'ready' && template.scenes.length > 0
      ? `按模板新建：文案骨架 ${template.scenes.length} 段（${template.keys.slice(0, 3).join(' / ')} …）`
      : '按模板新建（模板段落还没读出来，创建后到文案页手动补）'

  const summaryRows = [
    ['期号', episodeValue || '（空）'],
    ['题目', title.trim() || '（空）'],
    ['受众', audience.trim() || '（未填，创建后可在看板补登）'],
    ['核心论点', thesis.trim() || '（未填）'],
    ['钩子', hook.trim() || '（未填）'],
    ['片尾 App', app || '（未填）'],
    ['文案起点', templateSummary],
    ['工程来源', '从 TEMPLATE 复制（fromTemplate: true）'],
    ['初始状态', hasBriefDraft ? '选题三件套 = 待开哥确认' : '选题三件套 = 未填（可直接进看板补登）'],
  ]

  return (
    <div className="vwb-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">新建一期</h2>
          <p className="vwb-page-sub">
            四步建好目录与选题三件套，创建后直接进看板。项目会建在{' '}
            <span className="vwb-mono">{defaults?.projectsRoot ?? '项目根目录'}</span>
          </p>
        </div>
        <div className="vwb-page-actions">
          <button type="button" className="vwb-btn vwb-btn--ghost" onClick={onCancel}>
            <Icon name="left" size={13} />
            返回项目列表
          </button>
        </div>
      </div>

      <form className="vwb-wizard" onSubmit={onSubmit} noValidate aria-label="新建一期向导">
        <ol className="vwb-stepper">
          {STEPS.map((item) => (
            <li
              key={item.key}
              className="vwb-step"
              data-state={step === item.key ? 'current' : step > item.key ? 'done' : 'todo'}
              aria-current={step === item.key ? 'step' : undefined}
            >
              <span className="vwb-step-num" aria-hidden="true">
                {step > item.key ? '✓' : item.key}
              </span>
              <span>{item.label}</span>
            </li>
          ))}
        </ol>

        <div className="vwb-wizard-body">
          <div>
            <h3 className="vwb-wizard-title" tabIndex={-1} ref={headingRef}>
              第 {step} 步 · {STEPS[step - 1].label}
            </h3>
            <p className="vwb-wizard-desc">
              {step === 1
                ? '期号默认取现有最大期号 +1，可以改。题目用开哥给的原话，别自己加戏。'
                : step === 2
                  ? '模板决定文案骨架：默认用工作台的 TEMPLATE/src，读出来的段落就是文案页的骨架行。清空路径 = 建空项目。'
                  : step === 3
                    ? '受众、核心论点、钩子、片尾 App：这四项决定后面整稿方向，能填就填清楚。'
                    : '确认无误后点「创建并进入看板」。创建后选题三件套自动进入「待开哥确认」。'}
            </p>
          </div>

          {step === 1 ? (
            <div className="vwb-field-grid">
              <Field
                id={`${uid}-episode`}
                label="期号"
                required
                hint="格式：EP. + 数字，例如 EP.07。默认已按现有最大期号 +1。"
                error={showErrors ? stepOneErrors.episode : ''}
              >
                <input
                  id={`${uid}-episode`}
                  className="vwb-input vwb-input--mono"
                  value={episode}
                  onChange={(event) => setEpisode(event.target.value)}
                  placeholder="EP.07"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={showErrors && Boolean(stepOneErrors.episode)}
                />
              </Field>

              <Field
                id={`${uid}-title`}
                label="中文题目"
                required
                count={title.trim().length}
                max={40}
                hint="例如「俯卧撑+：顶端多推一下」。目录 slug 由题目/期号自动生成。"
                error={showErrors ? stepOneErrors.title : ''}
              >
                <input
                  id={`${uid}-title`}
                  className="vwb-input"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="俯卧撑+：顶端多推一下"
                  autoComplete="off"
                  aria-invalid={showErrors && Boolean(stepOneErrors.title)}
                />
              </Field>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="vwb-field-grid">
              <Field
                id={`${uid}-template-src`}
                label="TEMPLATE src（按模板新建）"
                wide
                hint="默认用工作台的 TEMPLATE/src。创建后会按模板段落生成文案骨架（段落键 + 中文段名、正文为空）；清空这段路径 → 建空项目（文案为空）。"
              >
                <div className="vwb-tpl-src-row">
                  <input
                    id={`${uid}-template-src`}
                    className="vwb-input vwb-input--mono"
                    value={templateSrc}
                    onChange={(event) => setTemplateSrc(event.target.value)}
                    placeholder="E:\\AII-DeepSeek-Harness\\DS-Pose-Video-Worker\\workbench\\TEMPLATE\\src"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--sm"
                    onClick={() => loadTemplate(templateSrc)}
                    disabled={submitting || template.status === 'loading'}
                  >
                    <Icon name="refresh" size={12} className={template.status === 'loading' ? 'vwb-spin' : ''} />
                    读取段落
                  </button>
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--sm vwb-btn--ghost"
                    onClick={() => {
                      setTemplateSrc('')
                      setTemplate((current) => ({ ...current, status: 'idle', error: '' }))
                    }}
                    disabled={submitting}
                    title="清空模板路径：创建空项目（文案为空，到文案页手动新建）"
                  >
                    清空（建空项目）
                  </button>
                </div>
              </Field>

              {!templateChosen ? (
                <div className="vwb-tpl-preview vwb-tpl-preview--empty" role="status">
                  <Icon name="film" size={14} />
                  <span>
                    已清空模板路径 → 创建的是<strong>空项目</strong>：文案为空，创建后到「文案」页手动新建。
                  </span>
                </div>
              ) : template.status === 'loading' ? (
                <div className="vwb-tpl-preview" role="status">
                  <Icon name="refresh" size={13} className="vwb-spin" />
                  <span>正在读模板段落…</span>
                </div>
              ) : template.status === 'error' ? (
                <div className="vwb-form-error" role="alert">
                  <Icon name="alert" size={14} />
                  <span>
                    模板段落没读出来：{template.error}
                    。改对路径再点「读取段落」；也可以先建空项目，到文案页手动新建。
                  </span>
                </div>
              ) : (
                <div className="vwb-tpl-preview" role="status" aria-label="模板段落预览">
                  <p className="vwb-tpl-summary">
                    <strong>模板段落 {template.scenes.length} 段：</strong>
                    <span className="vwb-tpl-inline">
                      {template.scenes.map((scene) => `${scene.key} ${scene.name}`).join(' · ')}
                    </span>
                  </p>
                  <p className="vwb-tpl-note">
                    创建后文案页会按这 {template.scenes.length} 段生成「段落键 + 中文段名、正文为空」的骨架；
                    只填你要用的段落即可，没填的不进成片。
                  </p>
                </div>
              )}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="vwb-field-grid">
              <Field
                id={`${uid}-audience`}
                label="受众（处在哪个阶段）"
                required
                wide
                count={audience.trim().length}
                max={60}
                hint="具体到阶段，不要写「健身爱好者」。例：「还没压开、还在练开胯的初学者」。"
                error={showErrors ? stepTwoErrors.audience : ''}
              >
                <textarea
                  id={`${uid}-audience`}
                  className="vwb-textarea"
                  value={audience}
                  onChange={(event) => setAudience(event.target.value)}
                  placeholder="例：练了 1–2 年、开始练 powermove，但手腕一直没专门练过的 bboy"
                  aria-invalid={showErrors && Boolean(stepTwoErrors.audience)}
                />
              </Field>

              <Field
                id={`${uid}-thesis`}
                label="核心论点（一句话）"
                count={thesis.trim().length}
                max={40}
                hint="EP.06 例：「俯卧撑顶端再推一下，练到前锯肌，撑地更稳」。"
                error={showErrors ? stepTwoErrors.thesis : ''}
              >
                <input
                  id={`${uid}-thesis`}
                  className="vwb-input"
                  value={thesis}
                  onChange={(event) => setThesis(event.target.value)}
                  placeholder="一句话说清这期要证明什么"
                  autoComplete="off"
                />
              </Field>

              <Field
                id={`${uid}-hook`}
                label="钩子（开头 3 秒）"
                count={hook.trim().length}
                max={30}
                hint="要能 3 秒说完。例：「兄弟们，俯卧撑稍微改一下，就是 B-Boy 专用俯卧撑」。"
                error={showErrors ? stepTwoErrors.hook : ''}
              >
                <input
                  id={`${uid}-hook`}
                  className="vwb-input"
                  value={hook}
                  onChange={(event) => setHook(event.target.value)}
                  placeholder="开头第一句说什么"
                  autoComplete="off"
                />
              </Field>

              <Field
                id={`${uid}-app`}
                label="片尾 App"
                count={appChoice === '其他' ? appOther.trim().length : 0}
                max={appChoice === '其他' ? 20 : undefined}
                hint="片尾 Tag ≤ 3 秒，图标、名称、商店徽章在工程里配置。"
                error={showErrors ? stepTwoErrors.app : ''}
              >
                <select
                  id={`${uid}-app`}
                  className="vwb-select"
                  value={appChoice}
                  onChange={(event) => setAppChoice(event.target.value)}
                >
                  {APP_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>

              {appChoice === '其他' ? (
                <Field
                  id={`${uid}-app-other`}
                  label="App 名称"
                  count={appOther.trim().length}
                  max={20}
                  hint="填官方名称，不要写缩写。"
                  error={showErrors ? stepTwoErrors.app : ''}
                >
                  <input
                    id={`${uid}-app-other`}
                    className="vwb-input"
                    value={appOther}
                    onChange={(event) => setAppOther(event.target.value)}
                    placeholder="例如：髋部训练助手"
                    autoComplete="off"
                  />
                </Field>
              ) : null}
            </div>
          ) : null}

          {step === 4 ? (
            <>
              <div className="vwb-summary" role="group" aria-label="新建一期汇总">
                {summaryRows.map(([key, value]) => (
                  <div className="vwb-summary-row" key={key}>
                    <span className="vwb-summary-key">{key}</span>
                    <span
                      className="vwb-summary-value"
                      data-empty={String(value).startsWith('（') ? 'true' : 'false'}
                    >
                      {key === '工程来源' || key === '期号' ? (
                        <span className="vwb-mono">{value}</span>
                      ) : (
                        value
                      )}
                    </span>
                  </div>
                ))}
              </div>
              <div className="vwb-note-box">
                创建动作会做三件事：建项目目录并写 project.json；{templateChosen
                  ? '按所选模板生成文案骨架（段落键 + 中文段名、正文为空）；'
                  : '不播种模板内容（文案为空，之后手动新建）；'}
                把上面填的选题三件套写成 brief v001。旧版本一律不覆盖。
              </div>
            </>
          ) : null}

          {showErrors && hasError ? (
            <div className="vwb-form-error" role="alert">
              <Icon name="alert" size={14} />
              <span>有 {Object.values(currentErrors).filter(Boolean).length} 项需要先改：见字段下方红字。</span>
            </div>
          ) : null}

          {submitError ? (
            <div className="vwb-form-error" role="alert">
              <Icon name="alert" size={14} />
              <span>{submitError}</span>
            </div>
          ) : null}
        </div>

        <div className="vwb-wizard-actions">
          <button type="button" className="vwb-btn vwb-btn--ghost" onClick={onCancel} disabled={submitting}>
            取消
          </button>
          <div className="vwb-wizard-actions-right">
            {step > 1 ? (
              <button type="button" className="vwb-btn" onClick={goBack} disabled={submitting}>
                <Icon name="left" size={13} />
                上一步
              </button>
            ) : null}
            <button type="submit" className="vwb-btn vwb-btn--primary" disabled={submitting}>
              {submitting ? (
                <>
                  <Icon name="refresh" size={13} className="vwb-spin" />
                  创建中…
                </>
              ) : step < STEPS.length ? (
                <>
                  下一步
                  <Icon name="right" size={13} />
                </>
              ) : (
                '创建并进入看板'
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
