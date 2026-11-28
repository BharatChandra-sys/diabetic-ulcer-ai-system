import Logo from '../components/Logo'
import Button from '../components/ui/Button'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6 text-center">
      <Logo className="mb-10 !h-9" />
      <p className="font-display text-6xl font-semibold text-brand">404</p>
      <h1 className="mt-3 text-2xl font-semibold text-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-2">The page you’re looking for doesn’t exist or has moved.</p>
      <Button to="/dashboard" size="lg" className="mt-6" icon="home">Go to dashboard</Button>
    </div>
  )
}
