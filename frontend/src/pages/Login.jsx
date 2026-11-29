import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { firebaseLogin, firebaseGoogleLogin } from '../firebase'
import { authErrorMessage, isPopupDismissed } from '../lib/user'
import AuthLayout, { GoogleButton, Divider } from '../components/layout/AuthLayout'
import { Input } from '../components/ui/Field'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/dashboard'

  const [email, setEmail] = useState(location.state?.email || localStorage.getItem('remember_email') || '')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(!!localStorage.getItem('remember_email'))
  const [loading, setLoading] = useState(null) // 'email' | 'google' | null
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading('email')
    try {
      await firebaseLogin(email, password)
      rememberMe ? localStorage.setItem('remember_email', email) : localStorage.removeItem('remember_email')
      navigate(from, { replace: true })
    } catch (err) {
      setError(authErrorMessage(err, 'Sign-in failed. Please try again.'))
      setLoading(null)
    }
  }

  const handleGoogle = async () => {
    setError('')
    setLoading('google')
    try {
      await firebaseGoogleLogin()
      navigate(from, { replace: true })
    } catch (err) {
      if (!isPopupDismissed(err)) setError(authErrorMessage(err, 'Google sign-in failed. Please try again.'))
      setLoading(null)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to see your scans and foot-health trends."
      footer={<>New to UlcerTrace? <Link to="/signup" className="font-semibold text-brand hover:underline">Create an account</Link></>}
    >
      {error && <Alert type="error" className="mb-5">{error}</Alert>}

      <GoogleButton onClick={handleGoogle} loading={loading === 'google'} />
      <Divider>or with email</Divider>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="flex items-center justify-between pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-2">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded accent-[rgb(var(--brand))]"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-sm font-semibold text-brand hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" fullWidth loading={loading === 'email'} disabled={!email || !password || !!loading}>
          Sign in
        </Button>
      </form>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-ink-3">
        <span className="icon text-[16px]" aria-hidden="true">lock</span>
        Secured by Firebase Authentication
      </p>
    </AuthLayout>
  )
}
