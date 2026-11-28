export default function Card({ children, className = '', ...rest }) {
  return (
    <div className={`card ${className}`} {...rest}>
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, icon }) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3 sm:mb-4">
      <div className="flex min-w-0 items-start gap-3">
        {icon}
        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-6 text-ink sm:text-base">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[13px] leading-5 text-ink-2 sm:text-sm">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
