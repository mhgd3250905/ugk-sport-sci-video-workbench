/**
 * Slot 级错误边界：一个组件抛错会让**整个** slot 条目白屏，所以每个 slot 组件
 * 都包一层，出错时显示中文兜底 + 重试，而不是把界面搞没。
 */
import React from 'react'

export default class SlotBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // 只写 console：宿主会把 slot 崩溃打到自己的日志里，这里不重复上报。
    console.error(`[video-workbench] slot「${this.props.name ?? '?'}」崩溃`, error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="vwb-crash" role="alert">
        <div className="vwb-crash-title">出片工作台出错了</div>
        <div className="vwb-crash-body">
          {this.props.name ? `位置：${this.props.name}。` : ''}
          界面已降级显示，不会影响其他功能。可以重试，或去 DSH 日志里看具体报错。
        </div>
        <div className="vwb-crash-detail">{String(this.state.error?.message ?? this.state.error)}</div>
        <button
          type="button"
          className="vwb-btn"
          onClick={() => {
            this.setState({ error: null })
            this.props.onRetry?.()
          }}
        >
          重试
        </button>
      </div>
    )
  }
}
