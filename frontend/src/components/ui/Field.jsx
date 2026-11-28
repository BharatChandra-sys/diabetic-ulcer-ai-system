import { useId, useState } from 'react'
import Icon from './Icon'

const control =
  // 16px text on mobile stops iOS Safari zooming in on focus.
  'w-full h-11 rounded-xl border bg-surface px-3.5 text-base sm:text-sm text-ink placeholder:text-ink-3 transition-colors ' +
  'focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand disabled:opacity-60'

function Wrapper({ id, label, hint, error, optional, children }) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="flex items-baseline justify-between text-[13px] font-medium text-ink">
          {label}
          {optional && <span className="text-xs font-normal text-ink-3">Optional</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-msg`} className="flex items-center gap-1 text-[13px] text-danger">
          <Icon name="error" className="text-[16px]" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="text-[13px] text-ink-3">{hint}</p>
      ) : null}
    </div>
  )
}

export function Input({ label, hint, error, optional, suffix, type = 'text', className = '', id: idProp, ...rest }) {
  const autoId = useId()
  const id = idProp || autoId
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'

  return (
    <Wrapper id={id} label={label} hint={hint} error={error} optional={optional}>
      <div className="relative">
        <input
          id={id}
          type={isPassword && show ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className={`${control} ${error ? 'border-danger' : 'border-line'} ${isPassword || suffix ? 'pr-14' : ''} ${className}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-ink-3 hover:text-ink"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            <Icon name={show ? 'visibility_off' : 'visibility'} className="text-[20px]" />
          </button>
        )}
        {suffix && !isPassword && (
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-ink-3">{suffix}</span>
        )}
      </div>
    </Wrapper>
  )
}

export function Select({ label, hint, error, optional, options, className = '', id: idProp, ...rest }) {
  const autoId = useId()
  const id = idProp || autoId
  return (
    <Wrapper id={id} label={label} hint={hint} error={error} optional={optional}>
      <div className="relative">
        <select
          id={id}
          className={`${control} appearance-none pr-10 ${error ? 'border-danger' : 'border-line'} ${className}`}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <Icon name="expand_more" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-ink-3" />
      </div>
    </Wrapper>
  )
}
