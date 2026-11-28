import { useState } from 'react'
import { Link } from 'react-router-dom'
import { firebaseForgotPassword } from '../firebase'
import { authErrorMessage } from '../lib/user'
import AuthLayout from '../components/layout/AuthLayout'
import { Input } from '../components/ui/Field'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import Icon from '../components/ui/Icon'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await firebaseForgotPassword(email)
      setSent(true)
    } catch (err) {
      // Don't reveal whether an account exists.
      if (err?.code?.includes('user-not-found')) setSent(true)
      else setError(authErrorMessage(err, 'Unable to send reset email. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <AuthLayout back="/login" title="Check your inbox" footer={<Link to="/login" className="font-semibold text-brand hover:underline">Back to sign in</Link>}>
        <div className="rounded-2xl border border-line bg-surface p-6 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft">
            <Icon name="mark_email_read" className="text-[28px] text-brand" />
          </span>
          <p className="text-sm text-ink-2">
            A password reset link has been sent to <strong className="text-ink">{email}</strong>.
          </p>
          <p className="mt-3 text-sm text-ink-3">Didn’t get it? Check your spam folder, or try again in a minute.</p>
          <Button variant="secondary" className="mt-5" onClick={() => { setSent(false); setEmail('') }}>
            Use a different email
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      back="/login"
      title="Reset your password"
      subtitle="Enter the email you signed up with and we’ll send you a reset link."
      footer={<>Remembered it? <Link to="/login" className="font-semibold text-brand hover:underline">Back to sign in</Link></>}
    >
      {error && <Alert type="error" className="mb-5">{error}</Alert>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" size="lg" fullWidth loading={loading} disabled={!email}>Send reset link</Button>
      </form>
    </AuthLayout>
  )
}
