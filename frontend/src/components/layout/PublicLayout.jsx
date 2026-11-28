import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import Logo from '../Logo'
import Button from '../ui/Button'

/** Layout for public pages: landing, privacy, terms, contact. */
export default function PublicLayout({ children }) {
  const { user } = useAuth()

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="pt-safe sticky top-0 z-30 border-b border-line/70 bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center gap-6 px-4 sm:h-16 sm:px-8">
          <Link to="/" aria-label="UlcerTrace home" className="shrink-0">
            <Logo className="!h-[26px] sm:!h-7" />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-6 text-sm font-medium text-ink-2 md:flex">
            <a href="/#how" className="hover:text-ink">How it works</a>
            <a href="/#safety" className="hover:text-ink">Safety</a>
            <a href="/#faq" className="hover:text-ink">FAQ</a>
            <Link to="/contact" className="hover:text-ink">Contact</Link>
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {user ? (
              <Button to="/dashboard" size="sm" iconRight="arrow_forward">Open app</Button>
            ) : (
              <>
                <Link to="/login" className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-semibold text-ink hover:bg-surface-2">
                  Sign in
                </Link>
                <Button to="/signup" size="sm">Get started</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="pb-safe border-t border-line bg-surface">
        <div className="mx-auto grid max-w-[1120px] gap-8 px-4 py-10 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo className="!h-7" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-2">
              Foot-ulcer screening and tracking for people living with diabetes.
            </p>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-ink-3">
              A screening aid, not a diagnosis. In an emergency, call your local emergency number.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-ink-2">
              <li><a href="/#how" className="hover:text-ink">How it works</a></li>
              <li><a href="/#faq" className="hover:text-ink">FAQ</a></li>
              <li><Link to={user ? '/dashboard' : '/signup'} className="hover:text-ink">{user ? 'Open the app' : 'Create an account'}</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Company</p>
            <ul className="mt-3 space-y-2 text-sm text-ink-2">
              <li><Link to="/contact" className="hover:text-ink">Contact</Link></li>
              <li><Link to="/privacy" className="hover:text-ink">Privacy policy</Link></li>
              <li><Link to="/terms" className="hover:text-ink">Terms of use</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto max-w-[1120px] px-4 py-4 text-xs text-ink-3 sm:px-8">© {new Date().getFullYear()} UlcerTrace</p>
        </div>
      </footer>
    </div>
  )
}
