import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { firebaseRegister, firebaseGoogleLogin } from '../firebase'
import { authErrorMessage, isPopupDismissed } from '../lib/user'
import AuthLayout, { GoogleButton, Divider } from '../components/layout/AuthLayout'
import { Input } from '../components/ui/Field'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import Icon from '../components/ui/Icon'
import StrengthMeter from '../components/StrengthMeter'

export default function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    fullName: '', email: '', password: '', confirmPassword: '',
    age: '', bmi: '', bloodSugar: '', diabetesDuration: '',
  })
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showHealth, setShowHealth] = useState(false)
  const [loading, setLoading] = useState(null) // 'email' | 'google' | null
  const [error, setError] = useState('')

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.fullName.trim()) return setError('Full name is required.')
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.')
    if (form.password.length < 8) return setError('Password must be at least 8 characters.')
    if (!acceptedTerms) return setError('Please confirm you understand UlcerTrace is a screening aid.')

    setLoading('email')
    try {
      await firebaseRegister(form.email, form.password, form.fullName)
      localStorage.setItem('patient_profile', JSON.stringify({
        full_name: form.fullName,
        email: form.email,
        age: form.age ? parseInt(form.age) : '',
        bmi: form.bmi ? parseFloat(form.bmi) : '',
        blood_sugar: form.bloodSugar ? parseInt(form.bloodSugar) : '',
        diabetes_duration: form.diabetesDuration !== '' ? parseInt(form.diabetesDuration) : '',
      }))
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(authErrorMessage(err, 'Unable to create account. Please try again.'))
      setLoading(null)
    }
  }

  const handleGoogle = async () => {
    setError('')
    setLoading('google')
    try {
      const user = await firebaseGoogleLogin()
      localStorage.setItem('patient_profile', JSON.stringify({ full_name: user.displayName || '', email: user.email }))
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (!isPopupDismissed(err)) setError(authErrorMessage(err, 'Google sign-up failed. Please try again.'))
      setLoading(null)
    }
  }

  return (
    <AuthLayout
      back="/login"
      title="Create your account"
      subtitle="Your scans are saved privately to your account."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-brand hover:underline">Sign in</Link></>}
    >
      {error && <Alert type="error" className="mb-5">{error}</Alert>}

      <GoogleButton onClick={handleGoogle} loading={loading === 'google'} label="Sign up with Google" />
      <Divider>or with email</Divider>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} required />
        <Input label="Email" type="email" inputMode="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        <div>
          <Input label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} hint="At least 8 characters." required />
          <StrengthMeter password={form.password} />
        </div>
        <Input label="Confirm password" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} required />

        {/* Optional health details — pre-fill future scans */}
        <div className="rounded-2xl border border-line bg-surface">
          <button
            type="button"
            onClick={() => setShowHealth((s) => !s)}
            aria-expanded={showHealth}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft">
              <Icon name="monitor_heart" className="text-[20px] text-brand" />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-semibold text-ink">Add health details</span>
              <span className="block text-xs text-ink-3">Optional · improves scan accuracy</span>
            </span>
            <Icon name={showHealth ? 'expand_less' : 'expand_more'} className="text-[22px] text-ink-3" />
          </button>
          {showHealth && (
            <div className="grid grid-cols-2 gap-3 border-t border-line p-4 animate-fade-in">
              <Input label="Age" type="number" inputMode="numeric" min="1" max="120" value={form.age} onChange={set('age')} suffix="yrs" />
              <Input label="BMI" type="number" inputMode="decimal" step="0.1" min="10" max="80" value={form.bmi} onChange={set('bmi')} />
              <Input label="Fasting sugar" type="number" inputMode="numeric" value={form.bloodSugar} onChange={set('bloodSugar')} suffix="mg/dL" />
              <Input label="Diabetes for" type="number" inputMode="numeric" min="0" max="80" value={form.diabetesDuration} onChange={set('diabetesDuration')} suffix="yrs" />
            </div>
          )}
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink-2">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded accent-[rgb(var(--brand))]"
          />
          <span>
            I understand UlcerTrace is a screening aid and doesn’t replace my doctor, and I agree to the{' '}
            <Link to="/terms" target="_blank" rel="noopener" className="font-semibold text-brand hover:underline">Terms</Link> and{' '}
            <Link to="/privacy" target="_blank" rel="noopener" className="font-semibold text-brand hover:underline">Privacy policy</Link>.
          </span>
        </label>

        <Button type="submit" size="lg" fullWidth loading={loading === 'email'} disabled={!!loading}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
