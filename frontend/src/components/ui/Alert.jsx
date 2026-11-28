import Icon from './Icon'

const STYLES = {
  error: { box: 'bg-danger-soft/70 border-danger/25 text-ink', icon: 'error', iconCls: 'text-danger' },
  warning: { box: 'bg-warn-soft/70 border-warn/25 text-ink', icon: 'warning', iconCls: 'text-warn' },
  success: { box: 'bg-brand-soft/70 border-brand/25 text-ink', icon: 'check_circle', iconCls: 'text-brand' },
  info: { box: 'bg-surface-2 border-line text-ink', icon: 'info', iconCls: 'text-ink-2' },
}

export default function Alert({ type = 'info', title, children, action, className = '' }) {
  const s = STYLES[type]
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border p-3.5 text-sm ${s.box} ${className}`}>
      <Icon name={s.icon} fill className={`mt-px text-[20px] ${s.iconCls}`} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5 text-ink-2' : ''}>{children}</div>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  )
}
