import { useRef, useState } from 'react'
import { assessHealth, errorMessage } from '../services/api'
import { loadProfile, saveProfile, bmiFrom } from '../lib/profile'
import { riskInfo, TONE } from '../lib/risk'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import Icon from '../components/ui/Icon'
import { Input } from '../components/ui/Field'
import { PageHeader, Disclaimer } from '../components/ui/Misc'
import RiskScale from '../components/RiskScale'
import { HEALTH_BANDS } from '../lib/riskBands'

const DETAILS = [
  ['bmi_category', 'BMI'],
  ['sugar_level', 'Blood sugar'],
  ['age_group', 'Age group'],
]

function validate(f) {
  const e = {}
  const age = Number(f.age), bmi = Number(f.bmi), sugar = Number(f.bloodSugar)
  if (!f.age || age < 1 || age > 120) e.age = 'Enter 1–120'
  if (!f.bmi || bmi < 10 || bmi > 80) e.bmi = 'Enter 10–80'
  if (!f.bloodSugar || sugar < 40 || sugar > 600) e.bloodSugar = 'Enter 40–600 mg/dL'
  if (f.diabetesDuration !== '' && (Number(f.diabetesDuration) < 0 || Number(f.diabetesDuration) > 80)) e.diabetesDuration = 'Enter 0–80'
  return e
}

export default function HealthCheck() {
  const resultRef = useRef(null)
  const [form, setForm] = useState(loadProfile)
  const [calc, setCalc] = useState({ open: false, height: '', weight: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const applyBmi = () => {
    const bmi = bmiFrom(calc.height, calc.weight)
    if (bmi) {
      setForm((f) => ({ ...f, bmi }))
      setCalc({ open: false, height: '', weight: '' })
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate(form)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setError('')
    setLoading(true)
    try {
      const data = await assessHealth(form)
      saveProfile(form)
      setResult(data)
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (err) {
      setError(errorMessage(err, 'Couldn’t run the health check.'))
    } finally {
      setLoading(false)
    }
  }

  const info = result ? riskInfo(result.risk_level) : null
  const tone = info ? TONE[info.tone] : null
  const previewBmi = bmiFrom(calc.height, calc.weight)

  return (
    <AppShell>
      <PageHeader title="Health check" subtitle="Estimate your foot-ulcer risk from four everyday numbers." />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-14">
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-6" noValidate>
          {error && <Alert type="error">{error}</Alert>}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Age" type="number" inputMode="numeric" suffix="yrs" value={form.age} onChange={set('age')} error={errors.age} />
            <Input label="Years with diabetes" type="number" inputMode="numeric" value={form.diabetesDuration} onChange={set('diabetesDuration')} error={errors.diabetesDuration} />
          </div>
          <Input label="Blood sugar (fasting)" type="number" inputMode="numeric" suffix="mg/dL" value={form.bloodSugar} onChange={set('bloodSugar')} error={errors.bloodSugar} />
          <div>
            <Input label="BMI" type="number" inputMode="decimal" step="0.1" value={form.bmi} onChange={set('bmi')} error={errors.bmi} />
            <button
              type="button"
              onClick={() => setCalc((c) => ({ ...c, open: !c.open }))}
              className="mt-1.5 text-[13px] font-semibold text-brand hover:underline"
              aria-expanded={calc.open}
            >
              {calc.open ? 'Hide calculator' : 'Don’t know your BMI? Work it out'}
            </button>
            {calc.open && (
              <div className="mt-3 rounded-xl bg-surface-2 p-3 animate-fade-in">
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Height" type="number" inputMode="decimal" suffix="cm" value={calc.height} onChange={(e) => setCalc((c) => ({ ...c, height: e.target.value }))} />
                  <Input label="Weight" type="number" inputMode="decimal" suffix="kg" value={calc.weight} onChange={(e) => setCalc((c) => ({ ...c, weight: e.target.value }))} />
                </div>
                <Button size="sm" variant="soft" className="mt-3" disabled={!previewBmi} onClick={applyBmi}>
                  {previewBmi ? `Use BMI ${previewBmi}` : 'Enter height and weight'}
                </Button>
              </div>
            )}
          </div>
          <Button type="submit" size="lg" fullWidth loading={loading}>{result ? 'Check again' : 'Check my risk'}</Button>
        </form>

        <div ref={resultRef} className="scroll-mt-16">
          {!result ? (
            <div className="hidden lg:block">
              <h2 className="text-lg font-semibold text-ink">What this tells you</h2>
              <ul className="mt-3 space-y-3 text-sm leading-relaxed text-ink-2">
                <li className="flex gap-3"><Icon name="check" className="mt-0.5 text-[20px] text-brand" />Your overall risk of developing a foot ulcer, from low to high.</li>
                <li className="flex gap-3"><Icon name="check" className="mt-0.5 text-[20px] text-brand" />Which of your numbers matter most right now.</li>
                <li className="flex gap-3"><Icon name="check" className="mt-0.5 text-[20px] text-brand" />Simple steps to lower your risk.</li>
              </ul>
              <p className="mt-6 text-sm text-ink-3">For a wound or sore spot, use a photo scan instead.</p>
            </div>
          ) : (
            <section className="animate-fade-up">
              <p className="text-[13px] text-ink-3">Your result</p>
              <h2 className={`mt-1 flex items-center gap-2.5 text-[22px] font-semibold leading-7 sm:text-[28px] sm:leading-9 ${tone.text}`}>
                <span aria-hidden="true" className={`h-3 w-3 rounded-full ${tone.dot}`} />
                {info.label}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2 sm:text-[15px]">{result.explanation}</p>

              <div className="mt-6"><RiskScale score={result.risk_score} bands={HEALTH_BANDS} /></div>

              {result.details && (
                <div className="mt-6 flex divide-x divide-line border-y border-line py-3">
                  {DETAILS.map(([k, label]) => (
                    <div key={k} className="min-w-0 flex-1 px-3 first:pl-0 last:pr-0">
                      <p className="truncate text-xs text-ink-3">{label}</p>
                      <p className="mt-0.5 truncate font-display text-base font-semibold text-ink">{result.details[k] || '—'}</p>
                    </div>
                  ))}
                </div>
              )}

              {result.recommendations?.length > 0 && (
                <div className="mt-6 rounded-2xl bg-brand-soft/70 p-4 sm:p-5">
                  <h3 className="text-base font-semibold text-ink">What you can do</h3>
                  <ul className="mt-3 space-y-2.5">
                    {result.recommendations.map((r, i) => (
                      <li key={i} className="flex gap-3 text-sm leading-snug text-ink">
                        <Icon name="check_circle" fill className="mt-px text-[20px] text-brand" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Button to="/scan" variant="secondary" icon="center_focus_strong" className="mt-5">Have a sore spot? Scan it</Button>
            </section>
          )}
          <Disclaimer className="mt-6" />
        </div>
      </div>
    </AppShell>
  )
}
