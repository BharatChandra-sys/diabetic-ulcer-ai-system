import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import useBack from '../../lib/useBack'
import Logo from '../Logo'
import Avatar from '../Avatar'
import { clearApiCache } from '../../services/api'
import Icon from '../ui/Icon'

const NAV = [
  { to: '/dashboard', icon: 'home', label: 'Home' },
  { to: '/scan', icon: 'center_focus_strong', label: 'New scan' },
  { to: '/history', icon: 'timeline', label: 'History' },
  { to: '/health-check', icon: 'monitor_heart', label: 'Health check' },
  { to: '/assistant', icon: 'forum', label: 'Assistant' },
]

const MOBILE_NAV = [
  { to: '/dashboard', icon: 'home', label: 'Home' },
  { to: '/history', icon: 'timeline', label: 'History' },
  { to: '/scan', icon: 'center_focus_strong', label: 'Scan', primary: true },
  { to: '/health-check', icon: 'monitor_heart', label: 'Health' },
  { to: '/assistant', icon: 'forum', label: 'Assistant' },
]

/** Desktop navigation on the brand navy, like the logo's ink. */
function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-panel text-white lg:flex">
      <Link to="/dashboard" className="flex h-24 items-center px-7" aria-label="UlcerTrace home">
        <Logo alwaysDark className="!h-[30px]" />
      </Link>

      <nav className="flex-1 space-y-1 px-4" aria-label="Main">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/scan"}
            className={({ isActive }) =>
              `relative flex h-11 items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors ${
                isActive ? 'bg-white/[0.08] text-white' : 'text-white/65 hover:bg-white/[0.05] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon name={item.icon} fill={isActive} className="text-[22px]" />
                {item.label}
                {isActive && <span aria-hidden="true" className="absolute right-4 h-2 w-2 rounded-full bg-mint" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mx-4 mb-4 border-t border-white/10 pt-4">
        <div className="flex items-center gap-1">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 transition-colors ${isActive ? 'bg-white/[0.08]' : 'hover:bg-white/[0.05]'}`
            }
          >
            <Avatar user={user} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.displayName || 'Your account'}</p>
              <p className="truncate text-xs text-white/55">Settings</p>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={async () => { await logout(); clearApiCache(); navigate('/login') }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white/55 hover:bg-white/[0.05] hover:text-white"
            aria-label="Sign out"
            title="Sign out"
          >
            <Icon name="logout" className="text-[20px]" />
          </button>
        </div>
      </div>
    </aside>
  )
}

/** Mobile header: logo on tab pages, back button + title on detail pages. */
function TopBar({ title, back, actions }) {
  const { user } = useAuth()
  const goBack = useBack(typeof back === 'string' ? back : '/dashboard')

  return (
    <header className="pt-safe sticky top-0 z-30 bg-bg/90 backdrop-blur-md lg:hidden">
      <div className="flex h-[52px] items-center gap-1 px-1.5">
        {back ? (
          <>
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink active:bg-surface-2"
            >
              <Icon name="arrow_back" className="text-[24px]" />
            </button>
            <h1 className="min-w-0 flex-1 truncate font-display text-sm font-semibold text-ink">{title}</h1>
          </>
        ) : (
          <Link to="/dashboard" aria-label="UlcerTrace home" className="flex-1 px-2">
            <Logo className="!h-[26px]" />
          </Link>
        )}
        {actions ? (
          <div className="flex shrink-0 items-center">{actions}</div>
        ) : (
          <Link to="/settings" aria-label="Account and settings" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
            <Avatar user={user} size="h-8 w-8 text-xs" />
          </Link>
        )}
      </div>
    </header>
  )
}

function DesktopBack({ back }) {
  const goBack = useBack(typeof back === 'string' ? back : '/dashboard')
  return (
    <button
      type="button"
      onClick={goBack}
      className="-ml-2 mb-5 hidden h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-ink-2 hover:bg-surface hover:text-ink lg:inline-flex"
    >
      <Icon name="arrow_back" className="text-[20px]" /> Back
    </button>
  )
}

function BottomNav() {
  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden">
      <div className="mx-auto grid h-[60px] max-w-md grid-cols-5">
        {MOBILE_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/scan"}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-ink' : 'text-ink-3 active:text-ink-2'
              }`
            }
          >
            {({ isActive }) =>
              item.primary ? (
                <>
                  <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-brand text-on-brand shadow-lift ring-4 ring-bg">
                    <Icon name={item.icon} className="text-[24px]" />
                  </span>
                  <span className={isActive ? 'text-brand' : ''}>{item.label}</span>
                </>
              ) : (
                <>
                  <Icon name={item.icon} fill={isActive} className={`text-[22px] ${isActive ? 'text-brand' : ''}`} />
                  {item.label}
                  {isActive && <span aria-hidden="true" className="absolute top-0 h-[3px] w-8 rounded-b-full bg-brand" />}
                </>
              )
            }
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

/**
 * Authenticated layout.
 * - `title` + `back` (fallback path or true): detail page with back buttons.
 * - `actions`: replaces the avatar in the mobile header.
 * - `bottomBar`: sticky mobile action bar shown instead of the tab bar.
 * - `fullHeight`: pin the page to the viewport (assistant composer).
 */
export default function AppShell({ children, title, back, actions, bottomBar, fullHeight = false }) {
  // The tab bar is always shown on phones; page actions (bottomBar) sit in a slim bar just above it.
  const mobilePad = bottomBar ? 'pb-[calc(8.5rem+env(safe-area-inset-bottom))]' : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]'

  return (
    <div className={fullHeight ? 'flex h-dvh flex-col lg:pl-[264px]' : 'min-h-dvh lg:pl-[264px]'}>
      <a href="#main" className="sr-only z-50 rounded-lg bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Sidebar />
      <TopBar title={title} back={back} actions={actions} />
      <main
        id="main"
        className={
          fullHeight
            ? 'mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] sm:px-8 lg:px-12 lg:pb-0'
            : `mx-auto w-full max-w-[1120px] px-4 pt-2 sm:px-8 sm:pt-6 lg:px-12 lg:pb-16 lg:pt-12 ${mobilePad} animate-fade-up`
        }
      >
        {back && !fullHeight && <DesktopBack back={back} />}
        {children}
      </main>
      {bottomBar && (
        <div className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface/95 px-4 py-2 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-md gap-2">{bottomBar}</div>
        </div>
      )}
      <BottomNav />
    </div>
  )
}
