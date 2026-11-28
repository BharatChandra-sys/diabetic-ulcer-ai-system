import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { ToastProvider } from './contexts/ToastContext'

const Login = lazy(() => import('./pages/Login'))
const Signup = lazy(() => import('./pages/Signup'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const NewScan = lazy(() => import('./pages/NewScan'))
const ScanResults = lazy(() => import('./pages/ScanResults'))
const History = lazy(() => import('./pages/History'))
const HealthCheck = lazy(() => import('./pages/HealthCheck'))
const Assistant = lazy(() => import('./pages/Assistant'))
const Settings = lazy(() => import('./pages/Settings'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Landing = lazy(() => import('./pages/Landing'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Terms = lazy(() => import('./pages/Terms'))
const Contact = lazy(() => import('./pages/Contact'))

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-bg" role="status" aria-label="Loading">
      <img src="/mark.png" alt="" className="h-14 animate-pulse dark:hidden" />
      <img src="/mark-dark.png" alt="" className="hidden h-14 animate-pulse dark:block" />
      <div className="relative h-1 w-40 overflow-hidden rounded-full bg-surface-2">
        <div className="absolute inset-y-0 w-1/2 rounded-full bg-brand animate-shimmer" />
      </div>
    </div>
  )
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Splash />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}

// Home: visitors see the landing page; signed-in users go straight to their dashboard.
function Home() {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  if (user) return <Navigate to="/dashboard" replace />
  return <Landing />
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Splash />
  if (user) return <Navigate to={location.state?.from?.pathname || '/dashboard'} replace />
  return children
}

// Old URLs from the previous UI keep working.
function LegacyScanResults() {
  const [params] = useSearchParams()
  const id = params.get('id')
  return <Navigate to={id ? `/scan/${id}` : '/history'} replace />
}

const TITLES = {
  '/login': 'Sign in',
  '/signup': 'Create account',
  '/forgot-password': 'Reset password',
  '/reset-password': 'Set new password',
  '/dashboard': 'Dashboard',
  '/scan': 'New scan',
  '/history': 'Scan history',
  '/health-check': 'Health check',
  '/assistant': 'Care assistant',
  '/settings': 'Settings',
  '/privacy': 'Privacy policy',
  '/terms': 'Terms of use',
  '/contact': 'Contact',
}

function useDocumentTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    const t = TITLES[pathname] || (pathname.startsWith('/scan/') ? 'Scan result' : null)
    document.title = t ? `${t} · UlcerTrace` : 'UlcerTrace — AI Diabetic Foot Ulcer Screening'
    window.scrollTo(0, 0)
  }, [pathname])
}

function AppRoutes() {
  useDocumentTitle()
  const guarded = (el) => <RequireAuth>{el}</RequireAuth>
  const guest = (el) => <GuestOnly>{el}</GuestOnly>

  return (
    <Suspense fallback={<Splash />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={guest(<Login />)} />
        <Route path="/signup" element={guest(<Signup />)} />
        <Route path="/forgot-password" element={guest(<ForgotPassword />)} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route path="/dashboard" element={guarded(<Dashboard />)} />
        <Route path="/scan" element={guarded(<NewScan />)} />
        <Route path="/scan/:id" element={guarded(<ScanResults />)} />
        <Route path="/history" element={guarded(<History />)} />
        <Route path="/health-check" element={guarded(<HealthCheck />)} />
        <Route path="/assistant" element={guarded(<Assistant />)} />
        <Route path="/settings" element={guarded(<Settings />)} />

        <Route path="/foot-scan-analysis" element={<Navigate to="/scan" replace />} />
        <Route path="/scan-results" element={<LegacyScanResults />} />
        <Route path="/chatbot" element={<Navigate to="/assistant" replace />} />
        <Route path="/account-settings" element={<Navigate to="/settings" replace />} />
        <Route path="/health-metrics-results" element={<Navigate to="/health-check" replace />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
