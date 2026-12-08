/**
 * 一期内的二级导航（看板 / 文案 / 分镜 / 配音 / 时间线 / 素材 / 成片 / 版本），项目内各页面共用。
 *
 * 放在 App 的页面壳里而不是各页内部：这样 BoardPage 不用改，各页面也自动一致。
 * 切换靠 hash（`#/p/<slug>/<tab>`），刷新和浏览器前进后退都能还原。
 */
import React from 'react'
import Icon from './Icons.jsx'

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
]

export default function ProjectTabs({ slug, tab, project, onNavigate }) {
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
          {PROJECT_TABS.map((item) => {
            const current = item.key === tab
            return (
              <button
                key={item.key}
                type="button"
                className="vwb-subnav-btn"
                aria-current={current ? 'page' : undefined}
                title={item.hint}
                onClick={() => onNavigate?.({ name: 'project', slug, tab: item.key })}
              >
                {item.label}
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
