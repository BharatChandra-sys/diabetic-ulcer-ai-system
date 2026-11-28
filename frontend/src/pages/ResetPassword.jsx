// Firebase password reset — the email link includes ?oobCode=..., which we
// pass to confirmPasswordReset(). No backend token needed.
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { firebaseConfirmPasswordReset } from '../firebase'
import { authErrorMessage } from '../lib/user'
import AuthLayout from '../components/layout/AuthLayout'
import { Input } from '../components/ui/Field'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import StrengthMeter from '../components/StrengthMeter'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const oobCode = params.get('oobCode')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password !== confirmPassword) return setError('Passwords do not match.')
    if (password.length < 8) return setError('Password must be at least 8 characters.')

    setLoading(true)
    try {
      await firebaseConfirmPasswordReset(oobCode, password)
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err) {
      setError(authErrorMessage(err, 'Failed to reset password. The link may have expired.'))
    } finally {
      setLoading(false)
    }
  }

  if (!oobCode) {
    return (
      <AuthLayout back="/login" title="Link not valid" subtitle="This reset link is missing or incomplete. Request a new one to continue.">
        <Button to="/forgot-password" size="lg" fullWidth>Request a new link</Button>
      </AuthLayout>
    )
  }

  if (success) {
    return (
      <AuthLayout title="Password updated" subtitle="Taking you to sign in…">
        <Button to="/login" size="lg" fullWidth>Sign in now</Button>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      back="/login"
      title="Choose a new password"
      subtitle="Use at least 8 characters."
      footer={<Link to="/login" className="font-semibold text-brand hover:underline">Back to sign in</Link>}
    >
      {error && <Alert type="error" className="mb-5">{error}</Alert>}
      <form onSubmit={handleSubmit} className="space-y-4">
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
