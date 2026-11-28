import Icon from './Icon'

export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} />
}

/**
 * Page title block. On detail pages (`detail`) the mobile header already shows
 * the title, so the h1 is desktop-only there.
 */
export function PageHeader({ title, subtitle, action, eyebrow, detail = false }) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[13px] font-medium text-brand sm:text-sm">{eyebrow}</p>}
        <h1 className={`text-xl font-semibold leading-7 text-ink sm:text-[26px] sm:leading-8 ${detail ? 'hidden lg:block' : ''}`}>
          {title}
        </h1>
        {subtitle && <p className={`max-w-2xl text-[13px] leading-relaxed text-ink-2 sm:text-[15px] ${detail ? 'lg:mt-1.5' : 'mt-1'}`}>{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 gap-2">{action}</div>}
    </div>
  )
}

export function EmptyState({ icon = 'inbox', title, children, action }) {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center sm:px-6 sm:py-12">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft">
        <Icon name={icon} className="text-[32px] text-brand" />
      </div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm text-ink-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Accessible segmented control (radio group). */
export function Segmented({ value, onChange, options, label, className = '' }) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex rounded-xl bg-surface-2 p-1 ${className}`}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${
              active ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'
            }`}
          >
            {o.icon && <Icon name={o.icon} className="text-[18px]" />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Disclaimer({ className = '' }) {
  return (
    <p className={`flex items-start gap-1.5 text-xs leading-relaxed text-ink-3 ${className}`}>
      <Icon name="info" className="mt-px text-[15px]" />
      A screening aid, not a diagnosis. If you have fever, spreading redness or a worsening wound, see a doctor.
    </p>
  )
}
