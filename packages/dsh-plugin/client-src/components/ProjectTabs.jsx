/**
 * 一期内的二级导航。
 *
 * UI v2 P1：主界面只有「阶段工作台」一页（画布 + 对话坞）；14 站列表与旧页（看板 / 流水线 /
 * 文案 / 分镜 / 配音 / 时间线 / 素材 / 成片 / 版本 / 旧对话 / 确认点）收进「高级」折叠里，
 * 全部仍可达（docs/UI-V2.md §1 / §7：主界面不放 14 站列表）。
 *
 * 切换靠 hash（`#/p/<slug>/<tab>`），刷新和浏览器前进后退都能还原。
 */
import React, { useEffect, useState } from 'react'
import Icon from './Icons.jsx'

/** 高级折叠里的旧页（旧 tab 全部保留 + 旧对话 / 确认点两个已有页面）。 */
export const PROJECT_TABS = [
  { key: 'board', label: '看板', hint: '14 个阶段与开哥确认点' },
  { key: 'pipeline', label: '流水线', hint: '14 个工位：领工位 / 交件 / 检查 / 开哥确认' },
  { key: 'copy', label: '文案', hint: '逐句编辑、实时自检、版本对比' },
  { key: 'storyboard', label: '分镜', hint: '12 行分镜素材表' },
  { key: 'voice', label: '配音', hint: '逐句 TTS、队列进度、单句重配' },
  { key: 'timeline', label: '时间线', hint: '按配音排段、拖边界、波形与 issues' },
  { key: 'assets', label: '素材', hint: '素材网格与分镜对账' },
  { key: 'final', label: '成片', hint: '成片预览、QC 报告、渲染队列' },
  { key: 'versions', label: '版本', hint: '每个阶段的版本与最近操作' },
  { key: 'chat', label: '旧对话', hint: 'P1 之前的对话页（含 4 确认点紧凑带）' },
  { key: 'gates', label: '确认点', hint: '4 个确认点完整版：通过 / 退回（写原因）' },
]

export default function ProjectTabs({ slug, tab, project, onNavigate }) {
  const advanced = tab !== 'stage'
  const [advancedOpen, setAdvancedOpen] = useState(advanced)

  useEffect(() => {
    if (advanced) setAdvancedOpen(true)
  }, [advanced])

  return (
    <div className="vwb-project-shell">
      <div className="vwb-project-bar">
        <div className="vwb-project-id">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => onNavigate?.({ name: 'projects' })}
            aria-label="返回项目列表"
          >
            <Icon name="left" size={12} />
            项目列表
          </button>
          <span className="vwb-ep">{project?.episode || '未编号'}</span>
          <h2 className="vwb-project-name">{project?.title || slug}</h2>
          <span className="vwb-chip vwb-mono">{slug}</span>
        </div>

        <nav className="vwb-subnav" aria-label="这一期的页面">
          <button
            type="button"
            className="vwb-subnav-btn"
            aria-current={tab === 'stage' ? 'page' : undefined}
            title="画布 + 底部对话坞：每个阶段一页"
            onClick={() => onNavigate?.({ name: 'project', slug, tab: 'stage' })}
          >
            <Icon name="spark" size={12} />
            阶段工作台
          </button>
          <button
            type="button"
            className="vwb-subnav-btn vwb-adv-toggle"
            aria-expanded={advancedOpen}
            title="14 站列表、日志与旧页都在这里（主界面不展示）"
            onClick={() => setAdvancedOpen((open) => !open)}
          >
            <Icon name="folder" size={12} />
            高级
            <span className="vwb-adv-chip">14 站 / 旧页</span>
            <span aria-hidden="true">{advancedOpen ? '▴' : '▾'}</span>
          </button>
          {advancedOpen
            ? PROJECT_TABS.map((item) => {
                const current = item.key === tab
                return (
                  <button
                    key={item.key}
                    type="button"
                    className="vwb-subnav-btn vwb-adv-tab"
                    data-current={current ? 'true' : 'false'}
                    aria-current={current ? 'page' : undefined}
                    title={item.hint}
                    onClick={() => onNavigate?.({ name: 'project', slug, tab: item.key })}
                  >
                    {item.label}
                  </button>
                )
              })
            : null}
        </nav>
      </div>
    </div>
  )
}
