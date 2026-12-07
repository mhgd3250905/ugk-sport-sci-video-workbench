/**
 * 页面级错误边界。每个页面各包一层：一页崩了只影响这一页，不白屏、不连坐。
 * 兜底文案写清楚「数据没丢 + 怎么恢复」，并提供「重试」按钮。
 */
import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[video-workbench] 页面崩溃', error, info)
  }

  retry = () => {
    this.setState({ error: null })
    this.props.onRetry?.()
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div className="vwb-crash" role="alert">
        <div className="vwb-crash-title">这一页没能显示出来</div>
        <div className="vwb-crash-body">
          {this.props.label ? `${this.props.label}：` : ''}
          界面渲染时出错，但项目数据没有丢，可以点「重试」重新加载；如果反复失败，去设置页跑一次「运行环境自检」。
        </div>
        <div className="vwb-crash-detail">{String(error?.message ?? error)}</div>
        <button type="button" className="vwb-btn vwb-btn--primary" onClick={this.retry}>
          重试
        </button>
      </div>
    )
  }
}
