// Landing page for Firebase email action links (set as the custom action URL in the
// Firebase Console): https://<site>/reset-password?mode=resetPassword&oobCode=...&apiKey=...
// The query is read once and then removed from the address bar and history, so the
// one-time code and the (public) web API key don't linger in the URL.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { applyActionCode, verifyPasswordResetCode } from 'firebase/auth'
import { auth, firebaseConfirmPasswordReset } from '../firebase'
import { authErrorMessage } from '../lib/user'
import AuthLayout from '../components/layout/AuthLayout'
import { Input } from '../components/ui/Field'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import Icon from '../components/ui/Icon'
import StrengthMeter from '../components/StrengthMeter'

// Read once, on first render, before the URL is cleaned.
function readActionParams() {
  const p = new URLSearchParams(window.location.search)
  return { mode: p.get('mode') || 'resetPassword', oobCode: p.get('oobCode') }
}

function Status({ icon, tone = 'brand', title, children, action }) {
  return (
    <AuthLayout back="/login" title={title}>
      <div className="rounded-2xl border border-line bg-surface p-6 text-center">
        <span className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${tone === 'danger' ? 'bg-danger-soft' : 'bg-brand-soft'}`}>
          <Icon name={icon} className={`text-[28px] ${tone === 'danger' ? 'text-danger' : 'text-brand'}`} />
        </span>
        <div className="text-sm leading-relaxed text-ink-2">{children}</div>
        {action && <div className="mt-5">{action}</div>}
      </div>
    </AuthLayout>
  )
}

export default function ResetPassword() {
  const navigate = useNavigate()
  const [{ mode, oobCode }] = useState(readActionParams)
  const [state, setState] = useState(oobCode ? 'checking' : 'invalid') // checking | ready | invalid | done | verified
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const started = useRef(false)

  useEffect(() => {
    // Remove ?mode=&oobCode=&apiKey= from the address bar and history straight away.
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname)
    // Action codes are single-use: make sure the check runs once (React dev mode runs effects twice).
    if (!oobCode || started.current) return
    started.current = true
    const check = mode === 'verifyEmail'
      ? applyActionCode(auth, oobCode).then(() => setState('verified'))
      : verifyPasswordResetCode(auth, oobCode).then((addr) => { setEmail(addr); setState('ready') })
    check.catch(() => setState('invalid'))
  }, [mode, oobCode])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) return setError('Use at least 8 characters.')
    if (password !== confirmPassword) return setError('The two passwords don’t match.')
    setLoading(true)
    try {
      await firebaseConfirmPasswordReset(oobCode, password)
      setState('done')
    } catch (err) {
      const code = err?.code || ''
      if (code.includes('expired') || code.includes('invalid-action-code')) setState('invalid')
      else setError(authErrorMessage(err, 'We couldn’t update your password. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  const signIn = () => navigate('/login', { replace: true, state: { email } })

  if (state === 'checking') {
    return <Status icon="hourglass_top" title="Checking your link…">One moment.</Status>
  }

  if (state === 'invalid') {
    return (
      <Status
        icon="link_off"
        tone="danger"
        title="This link has expired"
        action={<Button to="/forgot-password" size="lg" fullWidth>Send a new link</Button>}
      >
        Reset links work once and expire after a while. Request a new one and use the latest email.
      </Status>
    )
  }

  if (state === 'verified') {
    return (
      <Status icon="verified" title="Email verified" action={<Button to="/login" size="lg" fullWidth>Continue to sign in</Button>}>
        Thanks — your email address is confirmed.
      </Status>
    )
  }

  if (state === 'done') {
    return (
      <Status icon="check_circle" title="Password updated" action={<Button size="lg" fullWidth onClick={signIn}>Sign in</Button>}>
        Your password for <strong className="text-ink">{email}</strong> has been changed.
      </Status>
    )
  }

  return (
    <AuthLayout
      back="/login"
      title="Choose a new password"
      subtitle={<>For <strong className="text-ink">{email}</strong>. Use at least 8 characters.</>}
      footer={<Link to="/login" className="font-semibold text-brand hover:underline">Back to sign in</Link>}
    >
      {error && <Alert type="error" className="mb-5">{error}</Alert>}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* lets password managers save the new password against the right account */}
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <div>
          <Input label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <StrengthMeter password={password} />
        </div>
        <Input label="Confirm new password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
        <Button type="submit" size="lg" fullWidth loading={loading}>Update password</Button>
      </form>
    </AuthLayout>
  )
}
