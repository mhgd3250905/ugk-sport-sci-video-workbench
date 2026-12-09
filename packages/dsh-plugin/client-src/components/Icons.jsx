/**
 * 内联 SVG 图标（currentColor 描边，随文字颜色走，无外部资源）。
 */
import React from 'react'

const PATHS = {
  logo: (
    <>
      <rect x="2.6" y="4.6" width="18.8" height="14.8" rx="3" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M9.8 9.1l5.1 2.9-5.1 2.9z" fill="currentColor" />
      <circle cx="6.3" cy="7.5" r="0.9" fill="currentColor" />
      <circle cx="6.3" cy="16.5" r="0.9" fill="currentColor" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15M9.5 7V5.2h5V7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 7l.9 11.2a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5L17.5 7M10.2 10.5v5.6M13.8 10.5v5.6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </>
  ),
  undo: <path d="M9 7L4.5 11.5 9 16M5 11.5h9.5a5 5 0 0 1 0 10H12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  plus: <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />,
  refresh: (
    <>
      <path
        d="M20 11a8 8 0 1 0-2.3 5.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M20 4.5V11h-6.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  folder: (
    <path
      d="M3.5 7.2a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M15.5 5.5h-9a2 2 0 0 0-2 2v9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </>
  ),
  check: <path d="M5 12.5l4.2 4L19 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
  close: <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />,
  left: <path d="M14.5 5.5L8 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />,
  right: <path d="M9.5 5.5L16 12l-6.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />,
  spark: (
    <path
      d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  ),
  alert: (
    <>
      <path d="M12 4.2l8.6 15.2H3.4z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M12 9.4v4.1M12 16.4v.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  inbox: (
    <>
      <path d="M4 7.2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9.6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4 13h4.2l1.5 2.2h4.6l1.5-2.2H20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 7.6V12l3 1.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  shield: (
    <path
      d="M12 3.6l7 2.6v5.1c0 4-2.9 7.3-7 9.1-4.1-1.8-7-5.1-7-9.1V6.2z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  ),
  film: (
    <>
      <rect x="3.4" y="5" width="17.2" height="14" rx="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 5v14M16 5v14M3.4 9.5h4.6M16 9.5h4.6M3.4 14.5h4.6M16 14.5h4.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 3.8v2M12 18.2v2M20.2 12h-2M5.8 12h-2M17.6 6.4l-1.4 1.4M7.8 16.2l-1.4 1.4M17.6 17.6l-1.4-1.4M7.8 7.8L6.4 6.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </>
  ),
}

export default function Icon({ name, size = 16, className = '', title }) {
  const path = PATHS[name] ?? PATHS.spark
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable="false"
      style={{ display: 'block', flex: 'none' }}
    >
      {title ? <title>{title}</title> : null}
      {path}
    </svg>
  )
}
