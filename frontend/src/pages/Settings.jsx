import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import { firebaseForgotPassword } from '../firebase'
import { clearApiCache } from '../services/api'
import { loadProfile, saveProfile } from '../lib/profile'
import { displayName } from '../lib/user'
import { formatDate } from '../lib/format'
import AppShell from '../components/layout/AppShell'
import Card, { CardHeader } from '../components/ui/Card'
import Button from '../components/ui/Button'
import Icon from '../components/ui/Icon'
import Avatar from '../components/Avatar'
import { Input } from '../components/ui/Field'
import { PageHeader, Segmented } from '../components/ui/Misc'

function Row({ icon, title, text, action }) {
  return (
    <div className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0 sm:py-4">
      <Icon name={icon} className="text-[22px] text-ink-3" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{title}</p>
        {text && <p className="truncate text-[13px] leading-snug text-ink-2 sm:text-sm">{text}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export default function Settings() {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(loadProfile)
  const [resetSent, setResetSent] = useState(false)
  const [busy, setBusy] = useState('')

  const usesPassword = user?.providerData?.some((p) => p.providerId === 'password')
  const set = (k) => (e) => setProfile((p) => ({ ...p, [k]: e.target.value }))

  const saveHealth = (e) => {
    e.preventDefault()
    saveProfile(profile)
    toast('Health details saved')
  }

  const sendReset = async () => {
    setBusy('reset')
    try {
      await firebaseForgotPassword(user.email)
      setResetSent(true)
      toast(`Reset link sent to ${user.email}`)
    } catch {
      toast('Couldn’t send the reset email. Try again later.', 'error')
    } finally {
      setBusy('')
    }
  }

  const signOut = async () => {
    setBusy('logout')
    await logout()
    clearApiCache()
    navigate('/login', { replace: true })
  }

  return (
    <AppShell title="Settings" back="/dashboard">
      <PageHeader detail title="Settings" subtitle="Your account, health details and preferences." />

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <div className="space-y-4 sm:space-y-5">
          <Card className="p-4 sm:p-6">
            <div className="flex items-center gap-4">
              <Avatar user={user} size="h-16 w-16 text-xl" />
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold text-ink">{displayName(user) || 'Your account'}</p>
                <p className="truncate text-sm text-ink-2">{user?.email}</p>
                {user?.metadata?.creationTime && (
                  <p className="mt-0.5 text-xs text-ink-3">Member since {formatDate(user.metadata.creationTime)}</p>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-6">
            <CardHeader title="Appearance" />
            <Segmented
              label="Theme"
              value={theme}
              onChange={setTheme}
              className="w-full"
              options={[
                { value: 'light', label: 'Light', icon: 'light_mode' },
                { value: 'dark', label: 'Dark', icon: 'dark_mode' },
                { value: 'system', label: 'Auto', icon: 'contrast' },
              ]}
            />
          </Card>

          <Card className="p-4 sm:p-6">
            <CardHeader title="Account & security" />
            <div className="divide-y divide-line">
              <Row icon="mail" title="Email" text={user?.email} />
              {usesPassword && (
                <Row
                  icon="password"
                  title="Password"
                  text={resetSent ? 'Check your inbox for the reset link.' : 'We’ll email you a secure link to change it.'}
                  action={<Button size="sm" variant="secondary" loading={busy === 'reset'} disabled={resetSent} onClick={sendReset}>{resetSent ? 'Link sent' : 'Change'}</Button>}
                />
              )}
              <Row
                icon="logout"
                title="Sign out"
                text="Signing out also clears health details saved on this device."
                action={<Button size="sm" variant="danger" loading={busy === 'logout'} onClick={signOut}>Sign out</Button>}
              />
            </div>
          </Card>

          <Card className="p-4 sm:p-6">
            <CardHeader title="Help & legal" />
            <div className="divide-y divide-line">
              {[
                ['/contact', 'mail', 'Contact us', 'Questions, feedback or delete my data'],
                ['/privacy', 'shield', 'Privacy policy', 'What we collect and how we use it'],
                ['/terms', 'gavel', 'Terms of use', 'Using UlcerTrace safely'],
              ].map(([to, icon, title, text]) => (
                <Link key={to} to={to} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                  <Icon name={icon} className="text-[22px] text-ink-3" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-ink">{title}</span>
                    <span className="block truncate text-[13px] text-ink-2">{text}</span>
                  </span>
                  <Icon name="chevron_right" className="text-[20px] text-ink-3" />
                </Link>
              ))}
            </div>
          </Card>
        </div>

        <Card className="p-4 sm:p-6">
          <CardHeader
            title="Health details"
            subtitle="Pre-filled into new scans and health checks. Stored on this device only."
            icon={<Icon name="monitor_heart" className="mt-0.5 text-[22px] text-brand" />}
          />
          <form onSubmit={saveHealth} className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <Input label="Age" type="number" inputMode="numeric" suffix="yrs" value={profile.age} onChange={set('age')} />
              <Input label="BMI" type="number" inputMode="decimal" step="0.1" value={profile.bmi} onChange={set('bmi')} />
              <Input label="Blood sugar" type="number" inputMode="numeric" suffix="mg/dL" value={profile.bloodSugar} onChange={set('bloodSugar')} />
              <Input label="Diabetes for" type="number" inputMode="numeric" suffix="yrs" value={profile.diabetesDuration} onChange={set('diabetesDuration')} />
            </div>
            <Button type="submit" icon="save">Save details</Button>
          </form>
        </Card>
      </div>
    </AppShell>
  )
}
