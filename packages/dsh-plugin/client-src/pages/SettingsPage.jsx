/**
 * 设置：路径 / 音色 / 输出，保存后 toast；「运行环境自检」调 GET /doctor 显示 ✓/✗ 与修复建议。
 * 表单是受控的：只有改过（dirty）保存按钮才可点，提交中禁用；错误用中文就地显示。
 */
import React, { useCallback, useEffect, useId, useState } from 'react'
import * as api from '../api.js'
import Icon from '../components/Icons.jsx'
import { Field } from '../components/FormField.jsx'
import { ErrorPanel } from '../components/EmptyState.jsx'
import { SettingsSkeleton } from '../components/Skeleton.jsx'
import ModelPicker from '../components/ModelPicker.jsx'

const AI_STAGES = [
  ['topic', '选题', '聊方向、出选题卡、@ 改字段'],
  ['script', '口播稿', '写口播、审文案、逐句改'],
  ['storyboard', '分镜', '写分镜表、素材单'],
  ['preview', '分镜预览', '看关键帧、逐镜改'],
  ['produce', '出片', '看出片进度、QC 摘要'],
]

const PATH_FIELDS = [
  {
    key: 'projectsRoot',
    label: '项目根目录',
    hint: '每期一个子目录，project.json 是唯一事实来源。',
  },
  {
    key: 'cacheRoot',
    label: '缓存根目录',
    hint: 'TEMP/TMP、pip、npm、Playwright 缓存都重定向到这里（Windows 必须在 E 盘）。',
  },
  {
    key: 'pythonPath',
    label: 'Python 可执行文件',
    hint: 'edge-tts 与时间线脚本用它；可以只写 python（走 PATH）。',
  },
  {
    key: 'ffmpegPath',
    label: 'ffmpeg 可执行文件',
    hint: 'ffprobe 从同一目录找；可以只写 ffmpeg（走 PATH）。',
  },
  {
    key: 'nodePath',
    label: 'Node 可执行文件',
    hint: '工作台自身与渲染工具用它。',
  },
  {
    key: 'chromiumPath',
    label: 'Chromium / Playwright 浏览器目录',
    hint: '逐帧截图用。指向 PLAYWRIGHT_BROWSERS_PATH，例如 E:\\DevCaches\\playwright。',
  },
]

const VOICE_FIELDS = [
  {
    key: 'voiceZh',
    label: '中文音色',
    options: ['zh-CN-YunjianNeural', 'zh-CN-YunxiNeural', 'zh-CN-XiaoxiaoNeural'],
    hint: '系列规格：开哥已定 YunjianNeural（+6% / −2Hz）。换声线前先问开哥。',
  },
  {
    key: 'voiceEn',
    label: '英文音色',
    options: ['en-US-AndrewNeural', 'en-US-GuyNeural', 'en-US-AriaNeural'],
    hint: '系列规格：AndrewNeural（+4% / +0Hz）。换声线前先问开哥。',
  },
]

const NUMERIC_FIELDS = [
  { key: 'width', label: '宽（px）', min: 320, max: 4096, step: 2 },
  { key: 'height', label: '高（px）', min: 320, max: 4096, step: 2 },
  { key: 'fps', label: '帧率（fps）', min: 1, max: 120, step: 1 },
]

function formFromSettings(settings = {}) {
  return {
    projectsRoot: settings.projectsRoot ?? '',
    cacheRoot: settings.cacheRoot ?? '',
    pythonPath: settings.pythonPath ?? '',
    ffmpegPath: settings.ffmpegPath ?? '',
    nodePath: settings.nodePath ?? '',
    chromiumPath: settings.chromiumPath ?? '',
    voiceZh: settings.voiceZh ?? 'zh-CN-YunjianNeural',
    voiceEn: settings.voiceEn ?? 'en-US-AndrewNeural',
    encoder: settings.encoder === 'nvenc' ? 'nvenc' : 'x264',
    width: String(settings.width ?? 1080),
    height: String(settings.height ?? 1920),
    fps: String(settings.fps ?? 30),
  }
}

const EDITABLE_KEYS = [
  'projectsRoot',
  'cacheRoot',
  'pythonPath',
  'ffmpegPath',
  'nodePath',
  'chromiumPath',
  'voiceZh',
  'voiceEn',
  'encoder',
  'width',
  'height',
  'fps',
]

function validate(form) {
  const errors = {}
  for (const field of PATH_FIELDS) {
    if (!String(form[field.key] ?? '').trim()) errors[field.key] = '不能为空。'
  }
  for (const field of NUMERIC_FIELDS) {
    const value = Number(form[field.key])
    if (!Number.isFinite(value)) errors[field.key] = '要填数字。'
    else if (!Number.isInteger(value)) errors[field.key] = '要填整数。'
    else if (value < field.min || value > field.max)
      errors[field.key] = `范围 ${field.min}–${field.max}。`
  }
  return errors
}

export default function SettingsPage({ pushToast }) {
  const uid = useId()
  const [form, setForm] = useState(null)
  const [baseline, setBaseline] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [doctor, setDoctor] = useState({ status: 'idle', checks: [], error: '' })

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await api.getSettings()
      const next = formFromSettings(data.settings)
      setForm(next)
      setBaseline(next)
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const setField = (key, value) => {
    setForm((current) => (current ? { ...current, [key]: value } : current))
    setSaveError('')
  }

  const errors = form ? validate(form) : {}
  const invalid = Object.keys(errors).length > 0
  const dirty =
    Boolean(form) &&
    Boolean(baseline) &&
    EDITABLE_KEYS.some((key) => String(form[key] ?? '') !== String(baseline[key] ?? ''))

  const save = async () => {
    if (!form || saving) return
    const nextErrors = validate(form)
    if (Object.keys(nextErrors).length > 0) {
      setShowErrors(true)
      pushToast?.('有字段不合法，先把红字改掉再保存。', 'warn')
      const firstKey = Object.keys(nextErrors)[0]
      window.setTimeout(() => document.getElementById(`${uid}-${firstKey}`)?.focus(), 0)
      return
    }
    setSaving(true)
    setSaveError('')
    try {
      const patch = {
        projectsRoot: form.projectsRoot.trim(),
        cacheRoot: form.cacheRoot.trim(),
        pythonPath: form.pythonPath.trim(),
        ffmpegPath: form.ffmpegPath.trim(),
        nodePath: form.nodePath.trim(),
        chromiumPath: form.chromiumPath.trim(),
        voiceZh: form.voiceZh,
        voiceEn: form.voiceEn,
        encoder: form.encoder,
        width: Number(form.width),
        height: Number(form.height),
        fps: Number(form.fps),
      }
      const result = await api.saveSettings(patch)
      const saved = formFromSettings(result.settings)
      setForm(saved)
      setBaseline(saved)
      setShowErrors(false)
      pushToast?.('设置已保存。路径变更会在下一次读取项目时生效。', 'ok')
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause)
      setSaveError(message)
      pushToast?.(`保存失败：${message}`, 'bad')
    } finally {
      setSaving(false)
    }
  }

  const reset = () => {
    if (!baseline) return
    setForm({ ...baseline })
    setShowErrors(false)
    setSaveError('')
  }

  const runDoctor = async () => {
    if (doctor.status === 'loading') return
    setDoctor({ status: 'loading', checks: [], error: '' })
    try {
      const data = await api.runDoctor()
      const checks = Array.isArray(data.checks) ? data.checks : []
      setDoctor({ status: 'done', checks, error: '' })
      const failed = checks.filter((check) => !check.ok).length
      pushToast?.(
        failed === 0 ? `环境自检 ${checks.length} 项全部通过。` : `环境自检：${failed} 项需要处理。`,
        failed === 0 ? 'ok' : 'warn',
      )
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause)
      setDoctor({ status: 'error', checks: [], error: message })
      pushToast?.(`自检没跑起来：${message}`, 'bad')
    }
  }

  if (loading) {
    return (
      <div className="vwb-page">
        <div className="vwb-page-head">
          <div>
            <h2 className="vwb-page-title">设置</h2>
            <p className="vwb-page-sub">正在读取工作台设置…</p>
          </div>
        </div>
        <SettingsSkeleton />
      </div>
    )
  }

  if (loadError || !form) {
    return (
      <div className="vwb-page">
        <div className="vwb-page-head">
          <div>
            <h2 className="vwb-page-title">设置</h2>
            <p className="vwb-page-sub">路径、声线、编码与自检</p>
          </div>
        </div>
        <ErrorPanel
          title="设置没加载出来"
          message={loadError || '没有拿到设置数据。'}
          onRetry={load}
          retryLabel="重新加载"
        />
      </div>
    )
  }

  const doctorPassed = doctor.checks.filter((check) => check.ok).length
  const doctorFailed = doctor.checks.length - doctorPassed

  return (
    <div className="vwb-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">设置</h2>
          <p className="vwb-page-sub">
            路径、声线、编码与运行环境自检。改动只在点「保存设置」后生效。
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn"
            onClick={reset}
            disabled={!dirty || saving}
            title={dirty ? '还原到上次保存的值' : '没有未保存的改动'}
          >
            还原
          </button>
          <button
            type="button"
            className="vwb-btn vwb-btn--primary"
            onClick={save}
            disabled={!dirty || saving}
            title={dirty ? '保存设置' : '没有改动'}
          >
            {saving ? '保存中…' : '保存设置'}
          </button>
        </div>
      </div>

      <div className="vwb-settings">
        {saveError ? (
          <div className="vwb-form-error" role="alert">
            <Icon name="alert" size={14} />
            <span>{saveError}</span>
          </div>
        ) : null}

        <section className="vwb-section" aria-labelledby={`${uid}-ai`}>
          <div className="vwb-section-head">
            <h3 className="vwb-section-title" id={`${uid}-ai`}>
              各环节 AI
            </h3>
            <p className="vwb-section-desc">
              每一步用哪个模型、什么推理等级。没单独选的跟随 DSH 默认；在各环节 AI 助手底部也能改，改了立即生效。
            </p>
          </div>
          <div className="vwb-ai-stage-table">
            {AI_STAGES.map(([key, label, hint]) => (
              <div className="vwb-ai-stage-row" key={key}>
                <span className="vwb-ai-stage-name">{label}</span>
                <span className="vwb-ai-stage-hint">{hint}</span>
                <ModelPicker stage={key} stageLabel={label} placement="down" />
              </div>
            ))}
          </div>
        </section>

        <section className="vwb-section" aria-labelledby={`${uid}-paths`}>
          <div className="vwb-section-head">
            <h3 className="vwb-section-title" id={`${uid}-paths`}>
              路径
            </h3>
            <p className="vwb-section-desc">
              本机工具链入口。缺什么就用下面的「运行环境自检」查出来，再回来改这里。
            </p>
          </div>
          <div className="vwb-field-grid">
            {PATH_FIELDS.map((field) => (
              <Field
                key={field.key}
                id={`${uid}-${field.key}`}
                label={field.label}
                wide={field.key === 'projectsRoot' || field.key === 'cacheRoot'}
                hint={field.hint}
                error={showErrors ? errors[field.key] : ''}
              >
                <input
                  id={`${uid}-${field.key}`}
                  className="vwb-input vwb-input--mono"
                  value={form[field.key]}
                  onChange={(event) => setField(field.key, event.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={showErrors && Boolean(errors[field.key])}
                />
              </Field>
            ))}
          </div>
        </section>

        <section className="vwb-section" aria-labelledby={`${uid}-voice`}>
          <div className="vwb-section-head">
            <h3 className="vwb-section-title" id={`${uid}-voice`}>
              音色
            </h3>
            <p className="vwb-section-desc">
              声线是系列规格，只影响之后新生成的配音；已出的成片不会重配。
            </p>
          </div>
          <div className="vwb-field-grid">
            {VOICE_FIELDS.map((field) => {
              const options = field.options.includes(form[field.key])
                ? field.options
                : [form[field.key], ...field.options]
              return (
                <Field
                  key={field.key}
                  id={`${uid}-${field.key}`}
                  label={field.label}
                  hint={field.hint}
                >
                  <select
                    id={`${uid}-${field.key}`}
                    className="vwb-select"
                    value={form[field.key]}
                    onChange={(event) => setField(field.key, event.target.value)}
                  >
                    {options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </Field>
              )
            })}
          </div>
        </section>

        <section className="vwb-section" aria-labelledby={`${uid}-output`}>
          <div className="vwb-section-head">
            <h3 className="vwb-section-title" id={`${uid}-output`}>
              输出
            </h3>
            <p className="vwb-section-desc">
              母版规格默认 1080×1920 / 30 fps / x264 crf18。NVENC 只用于草稿和预览，换母版编码要先问开哥。
            </p>
          </div>
          <div className="vwb-field-grid">
            <Field
              id={`${uid}-encoder`}
              label="编码器"
              wide
              hint={
                form.encoder === 'nvenc'
                  ? '已选 NVENC（草稿/预览用）。母版仍应为 x264 crf18。'
                  : 'x264 crf18 是母版默认；NVENC 更快但只建议草稿/预览。'
              }
            >
              <select
                id={`${uid}-encoder`}
                className="vwb-select"
                value={form.encoder}
                onChange={(event) => setField('encoder', event.target.value)}
              >
                <option value="x264">x264（母版默认，libx264 crf18）</option>
                <option value="nvenc">NVENC（草稿 / 预览）</option>
              </select>
            </Field>
            {NUMERIC_FIELDS.map((field) => (
              <Field
                key={field.key}
                id={`${uid}-${field.key}`}
                label={field.label}
                hint={`${field.min}–${field.max}`}
                error={showErrors ? errors[field.key] : ''}
              >
                <input
                  id={`${uid}-${field.key}`}
                  className="vwb-input vwb-input--mono"
                  type="number"
                  inputMode="numeric"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={form[field.key]}
                  onChange={(event) => setField(field.key, event.target.value)}
                  aria-invalid={showErrors && Boolean(errors[field.key])}
                />
              </Field>
            ))}
          </div>
        </section>

        <section className="vwb-section" aria-labelledby={`${uid}-doctor`}>
          <div className="vwb-section-head">
            <h3 className="vwb-section-title" id={`${uid}-doctor`}>
              运行环境自检
            </h3>
            <p className="vwb-section-desc">
              和 vwb doctor 同一套判定：node / python / edge-tts / ffmpeg / Chromium / TEMPLATE /
              缓存重定向。✗ 的行下面会给一条能直接照做的修复建议。
            </p>
          </div>
          <div className="vwb-form-actions">
            <button
              type="button"
              className="vwb-btn"
              onClick={runDoctor}
              disabled={doctor.status === 'loading'}
            >
              <Icon
                name="shield"
                size={14}
                className={doctor.status === 'loading' ? 'vwb-spin' : ''}
              />
              {doctor.status === 'loading' ? '自检中…' : '运行环境自检'}
            </button>
            {doctor.status === 'done' ? (
              <span className="vwb-dirty-hint" role="status">
                共 {doctor.checks.length} 项 ·{' '}
                <span style={{ color: 'var(--vwb-ok)' }}>{doctorPassed} 通过</span>
                {doctorFailed > 0 ? (
                  <>
                    {' · '}
                    <span style={{ color: 'var(--vwb-bad)' }}>{doctorFailed} 需处理</span>
                  </>
                ) : null}
              </span>
            ) : null}
          </div>

          {doctor.status === 'error' ? (
            <ErrorPanel
              title="自检没跑起来"
              message={doctor.error}
              onRetry={runDoctor}
              retryLabel="再跑一次"
            />
          ) : null}

          {doctor.status === 'done' && doctor.checks.length > 0 ? (
            <ul className="vwb-doctor-list" aria-label="环境自检结果">
              {doctor.checks.map((check, index) => (
                <li className="vwb-check" data-ok={check.ok ? 'true' : 'false'} key={`${check.name}-${index}`}>
                  <span className="vwb-check-icon" aria-hidden="true">
                    {check.ok ? '✓' : '✗'}
                  </span>
                  <span className="vwb-check-name">
                    {check.name}
                    <span className="vwb-visually-hidden">{check.ok ? '：通过' : '：未通过'}</span>
                  </span>
                  <span className="vwb-check-detail">{check.detail}</span>
                  {!check.ok && check.fix ? (
                    <span className="vwb-check-fix">{check.fix}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}

          {doctor.status === 'idle' ? (
            <p className="vwb-muted" style={{ fontSize: 11.5 }}>
              还没跑过自检。第一次装好或换电脑后先跑一次。
            </p>
          ) : null}
        </section>
      </div>
    </div>
  )
}
