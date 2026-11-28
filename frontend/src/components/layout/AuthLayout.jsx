import { Link } from 'react-router-dom'
import Logo from '../Logo'
import Icon from '../ui/Icon'
import useBack from '../../lib/useBack'

const POINTS = [
  { icon: 'photo_camera', text: 'Screen a foot photo for signs of ulcers in under a minute' },
  { icon: 'visibility', text: 'See exactly where the AI looked with heatmap explanations' },
  { icon: 'timeline', text: 'Track your risk over time and share reports with your care team' },
]

export default function AuthLayout({ title, subtitle, children, footer, back }) {
  const goBack = useBack(back || '/login')
  return (
    <div className="flex min-h-dvh bg-bg">
      {/* Brand panel — desktop only */}
      <aside className="relative hidden w-[44%] max-w-[620px] flex-col justify-between overflow-hidden bg-panel p-12 text-white lg:flex">
        {/* Traced contour lines, echoing the outline in the logo mark */}
        <svg aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/2 h-[640px] w-[640px] -translate-y-1/2 text-mint" viewBox="0 0 200 200" fill="none">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d="M60 40c22-14 44 4 58 18 10 10 26 6 34 18 10 16-4 34-16 48-14 16-30 34-56 30-24-4-38-26-40-50-2-22 2-50 20-64z"
              stroke="currentColor"
              strokeOpacity={0.22 - i * 0.03}
              strokeWidth="0.6"
              transform={`translate(${100 - 100 * (1 + i * 0.16)} ${100 - 100 * (1 + i * 0.16)}) scale(${1 + i * 0.16})`}
            />
          ))}
          <circle cx="152" cy="76" r="3" fill="currentColor" fillOpacity="0.5" />
        </svg>
        <Link to="/" className="relative" aria-label="UlcerTrace home">
          <Logo alwaysDark className="!h-10" />
        </Link>

        <div className="relative">
          <h2 className="max-w-md font-display text-4xl font-semibold leading-[1.15]">
            Spot foot problems early. <span className="text-mint">Track healing clearly.</span>
          </h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map((p) => (
              <li key={p.icon} className="flex items-start gap-3 text-sm leading-relaxed text-white/80">
                <Icon name={p.icon} className="mt-0.5 text-[20px] text-mint" />
                {p.text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">
          UlcerTrace is a screening aid and does not replace professional medical advice.
        </p>
      </aside>

      {/* Form */}
      <main className="pt-safe pb-safe flex flex-1 flex-col">
        {/* Mobile top bar: back button (when there is somewhere to go) + logo */}
        <div className="flex h-14 items-center gap-1 px-2 lg:hidden">
          {back ? (
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink active:bg-surface-2"
            >
              <Icon name="arrow_back" className="text-[24px]" />
            </button>
          ) : (
            <span className="w-2" />
          )}
          <Link to="/" aria-label="UlcerTrace home" className={back ? '' : 'px-2'}>
            <Logo className="!h-7" />
          </Link>
        </div>

        <div className="flex flex-1 flex-col items-center px-5 pb-10 pt-4 sm:justify-center sm:px-8 sm:py-10">
          <div className="w-full max-w-[420px] animate-fade-up">
            {back && (
              <button
                type="button"
                onClick={goBack}
                className="-ml-2 mb-6 hidden h-9 items-center gap-1 rounded-lg px-2 text-sm font-medium text-ink-2 hover:bg-surface-2 hover:text-ink lg:inline-flex"
              >
                <Icon name="arrow_back" className="text-[18px]" /> Back
              </button>
            )}
            <h1 className="text-[22px] font-semibold leading-7 text-ink sm:text-2xl">{title}</h1>
            {subtitle && <p className="mt-2 text-sm leading-relaxed text-ink-2">{subtitle}</p>}
            <div className="mt-7 sm:mt-8">{children}</div>
            {footer && <div className="mt-7 text-center text-sm text-ink-2 sm:mt-8">{footer}</div>}
            <p className="mt-8 flex justify-center gap-4 text-xs text-ink-3">
              <Link to="/privacy" className="hover:text-ink">Privacy</Link>
              <Link to="/terms" className="hover:text-ink">Terms</Link>
              <Link to="/contact" className="hover:text-ink">Contact</Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

export function GoogleButton({ onClick, loading, label = 'Continue with Google' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface text-sm font-semibold text-ink transition-colors hover:bg-surface-2 disabled:opacity-50"
    >
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.87 2.68-6.62z" />
        <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.83.86-3.04.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18z" />
        <path fill="#FBBC05" d="M3.96 10.71a5.41 5.41 0 0 1 0-3.42V4.96H.96a9 9 0 0 0 0 8.08l3-2.33z" />
        <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.96l3 2.33C4.67 5.16 6.66 3.58 9 3.58z" />
      </svg>
      {label}
    </button>
  )
}

export function Divider({ children = 'or' }) {
  return (
    <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-ink-3">
      <span className="h-px flex-1 bg-line" />
      {children}
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}
