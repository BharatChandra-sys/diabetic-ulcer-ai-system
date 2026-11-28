import { Link } from 'react-router-dom'
import Icon from './Icon'
import Spinner from './Spinner'

const VARIANTS = {
  primary: 'bg-brand text-on-brand hover:bg-brand-strong shadow-sm',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface-2',
  soft: 'bg-brand-soft text-brand-ink hover:bg-brand-soft/70',
  ghost: 'text-ink-2 hover:bg-surface-2 hover:text-ink',
  danger: 'bg-danger-soft text-danger hover:bg-danger-soft/70',
  navy: 'bg-navy text-white hover:bg-navy/90 dark:bg-white dark:text-navy dark:hover:bg-white/90',
}

const SIZES = {
  sm: 'h-10 sm:h-9 px-3 text-sm gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
}

/** Renders a <button>, or a router <Link> when `to` is given. */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  fullWidth = false,
  className = '',
  to,
  type = 'button',
  disabled,
  ...rest
}) {
  const cls = `inline-flex select-none items-center justify-center font-semibold transition-colors
    disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${fullWidth ? 'w-full' : ''} ${className}`
  const iconSize = size === 'sm' ? 'text-[18px]' : 'text-[20px]'
  const content = (
    <>
      {loading ? <Spinner className="h-4 w-4" /> : icon && <Icon name={icon} className={iconSize} />}
      {children}
      {iconRight && !loading && <Icon name={iconRight} className={iconSize} />}
    </>
  )

  if (to) {
    return <Link to={to} className={cls} {...rest}>{content}</Link>
  }
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={cls} {...rest}>
      {content}
    </button>
  )
}
