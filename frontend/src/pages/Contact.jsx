import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { sendContactMessage, errorMessage } from '../services/api'
import PublicLayout from '../components/layout/PublicLayout'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import Icon from '../components/ui/Icon'
import { Input, Select } from '../components/ui/Field'

const TOPICS = [
  { value: 'general', label: 'General question' },
  { value: 'support', label: 'Help with my account or the app' },
  { value: 'privacy', label: 'Privacy question' },
  { value: 'data_deletion', label: 'Delete my data' },
  { value: 'clinical', label: 'Question about a result' },
  { value: 'feedback', label: 'Feedback or idea' },
]

export default function Contact() {
  const { user } = useAuth()
  const [form, setForm] = useState({
    name: user?.displayName || '',
    email: user?.email || '',
    topic: 'general',
    message: '',
    website: '',          // honeypot for bots; hidden from people
  })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Enter your name'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Enter a valid email address'
    if (form.message.trim().length < 10) errs.message = 'Please write at least a few words'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setError('')
    setSending(true)
    try {
      await sendContactMessage({ ...form, name: form.name.trim(), email: form.email.trim(), message: form.message.trim() })
      setSent(true)
    } catch (err) {
      setError(errorMessage(err, 'Your message couldn’t be sent. Please try again.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <PublicLayout>
      <div className="mx-auto grid max-w-[1120px] gap-10 px-4 py-10 sm:px-8 sm:py-16 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight text-ink sm:text-4xl">Contact us</h1>
          <p className="mt-3 text-base leading-relaxed text-ink-2">
            Questions about the app, your account or your data? Send us a message and we’ll reply by email.
          </p>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-2">
            <p className="flex gap-3">
              <Icon name="emergency" className="mt-0.5 text-[20px] text-danger" />
              <span><strong className="text-ink">Not for emergencies.</strong> If you have fever, spreading redness, a bad smell or severe pain, contact your doctor or call your local emergency number.</span>
            </p>
            <p className="flex gap-3">
              <Icon name="medical_information" className="mt-0.5 text-[20px] text-brand" />
              <span>We can explain how the app and its results work, but we can’t give personal medical advice — please ask your doctor or foot-care team.</span>
            </p>
            <p className="flex gap-3">
              <Icon name="delete" className="mt-0.5 text-[20px] text-brand" />
              <span>To delete your data, choose “Delete my data” and send the message from the email address on your account.</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4 sm:p-6">
          {sent ? (
            <div className="py-6 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft">
                <Icon name="mark_email_read" className="text-[28px] text-brand" />
              </span>
              <h2 className="mt-4 text-xl font-semibold text-ink">Message sent</h2>
              <p className="mt-2 text-sm text-ink-2">Thanks, {form.name.split(' ')[0]}. We’ll reply to {form.email}.</p>
              <Button to={user ? '/dashboard' : '/'} variant="secondary" className="mt-6">{user ? 'Back to the app' : 'Back to home'}</Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              {error && <Alert type="error">{error}</Alert>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Your name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
                <Input label="Email" type="email" inputMode="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
              </div>
              <Select label="Topic" options={TOPICS} value={form.topic} onChange={set('topic')} />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-message" className="text-[13px] font-medium text-ink">Message</label>
                <textarea
                  id="contact-message"
                  rows={6}
                  maxLength={4000}
                  value={form.message}
                  onChange={set('message')}
                  aria-invalid={errors.message ? true : undefined}
                  className={`w-full rounded-xl border bg-surface px-3.5 py-3 text-base text-ink placeholder:text-ink-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 sm:text-sm ${errors.message ? 'border-danger' : 'border-line'}`}
                  placeholder="How can we help?"
                />
                {errors.message && <p className="text-[13px] text-danger">{errors.message}</p>}
              </div>
              {/* Honeypot: hidden from people, bots tend to fill it */}
              <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')} className="hidden" />
              <Button type="submit" size="lg" fullWidth loading={sending} icon="send">Send message</Button>
              <p className="text-center text-xs text-ink-3">
                We use your details only to reply. See our <Link to="/privacy" className="font-semibold text-brand hover:underline">privacy policy</Link>.
              </p>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  )
}
