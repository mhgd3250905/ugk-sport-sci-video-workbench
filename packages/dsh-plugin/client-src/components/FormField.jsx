/**
 * 表单字段壳：label 必须和控件用 htmlFor/id 关联；字数提示、错误提示都带 aria。
 * 输入控件本身仍是原生 <input>/<select>/<textarea>（键盘可达、移动端可输入）。
 */
import React from 'react'
import Icon from './Icons.jsx'

export function Field({
  id,
  label,
  required = false,
  hint,
  error,
  count,
  max,
  wide = false,
  children,
}) {
  const countText =
    typeof max === 'number' && typeof count === 'number' ? `${count} / ${max} 字` : null
  const over = typeof max === 'number' && typeof count === 'number' && count > max
  return (
    <div className={`vwb-field${wide ? ' vwb-field--wide' : ''}`}>
      <label className="vwb-field-label" htmlFor={id}>
        <span>
          {label}
          {required ? (
            <span className="vwb-req" aria-hidden="true">
              *
            </span>
          ) : null}
        </span>
        {countText ? (
          <span className="vwb-field-count" data-over={over ? 'true' : 'false'}>
            {countText}
          </span>
        ) : null}
      </label>
      {children}
      {hint ? <p className="vwb-field-hint">{hint}</p> : null}
      {error ? (
        <p className="vwb-field-error" role="alert">
          <Icon name="alert" size={12} />
          {error}
        </p>
      ) : null}
    </div>
  )
}
