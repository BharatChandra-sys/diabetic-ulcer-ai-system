import { useEffect, useState } from 'react'
import { getScanFeedback, submitScanFeedback, errorMessage } from '../services/api'
import { useToast } from '../contexts/ToastContext'
import Card from './ui/Card'
import Button from './ui/Button'
import Icon from './ui/Icon'

const LABELS = [
  { value: 'healthy', label: 'Healthy skin' },
  { value: 'diabetic_ulcer', label: 'Diabetic foot ulcer' },
  { value: 'other_wound', label: 'Another wound or sore' },
  { value: 'unsure', label: 'I’m not sure' },
]

function Choice({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-11 rounded-xl border px-3.5 text-sm font-medium transition-colors ${
        active ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-surface text-ink-2 hover:text-ink'
      }`}
    >
      {children}
    </button>
  )
}

/** "Was this result right?" — collects labels and consent for improving the model. */
export default function ScanFeedback({ historyId }) {
  const toast = useToast()
  const [form, setForm] = useState({ isCorrect: undefined, label: '', clinician: null, consent: false })
  const [saved, setSaved] = useState(null)
  const [editing, setEditing] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    getScanFeedback(historyId)
      .then((fb) => {
        if (!alive || !fb) return
        setSaved(fb)
        setEditing(false)
        setForm({ isCorrect: fb.is_correct, label: fb.user_label || '', clinician: fb.clinician_confirmed, consent: fb.consent_to_train })
      })
      .catch(() => {})
    return () => { alive = false }
  }, [historyId])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const submit = async () => {
    setBusy(true)
    try {
      const fb = await submitScanFeedback({
        prediction_id: Number(historyId),
        is_correct: form.isCorrect ?? null,
        user_label: form.isCorrect === false ? form.label || 'unsure' : null,
        clinician_confirmed: !!form.clinician,
        consent_to_train: form.consent,
      })
      setSaved(fb)
      setEditing(false)
      toast('Thanks — your feedback was saved')
    } catch (err) {
      toast(errorMessage(err, 'Couldn’t save your feedback.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (saved && !editing) {
    return (
      <Card className="flex items-start gap-3 p-4 sm:p-5">
        <Icon name="task_alt" fill className="mt-0.5 text-[22px] text-brand" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">Thanks for your feedback</p>
          <p className="mt-0.5 text-sm leading-snug text-ink-2">
            {saved.consent_to_train
              ? 'This photo may be used, privately, to improve UlcerTrace.'
              : 'Your photo won’t be used for training.'}
          </p>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="h-10 shrink-0 px-2 text-sm font-semibold text-brand hover:underline">
          Edit
        </button>
      </Card>
    )
  }

  const answered = form.isCorrect !== undefined && (form.isCorrect !== false || form.label)

  return (
    <Card className="p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-base font-semibold text-ink sm:text-base">
        <Icon name="rate_review" className="text-[22px] text-brand" /> Was this result right?
      </h2>
      <p className="mt-1 text-[13px] leading-5 text-ink-2 sm:text-sm">Your answer helps us make the AI more accurate.</p>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Choice active={form.isCorrect === true} onClick={() => set({ isCorrect: true, label: '' })}>Yes</Choice>
        <Choice active={form.isCorrect === false} onClick={() => set({ isCorrect: false })}>No</Choice>
        <Choice active={form.isCorrect === null} onClick={() => set({ isCorrect: null, label: '' })}>Not sure</Choice>
      </div>

      {form.isCorrect === false && (
        <div className="mt-4 animate-fade-in">
          <p className="mb-2 text-sm font-medium text-ink">What is it actually?</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {LABELS.map((l) => (
              <Choice key={l.value} active={form.label === l.value} onClick={() => set({ label: l.value })}>{l.label}</Choice>
            ))}
          </div>
        </div>
      )}

      {form.isCorrect !== undefined && form.isCorrect !== null && (
        <div className="mt-4 animate-fade-in">
          <p className="mb-2 text-sm font-medium text-ink">Has a doctor or nurse checked this area?</p>
          <div className="grid grid-cols-2 gap-2">
            <Choice active={form.clinician === true} onClick={() => set({ clinician: true })}>Yes, confirmed</Choice>
            <Choice active={form.clinician === false} onClick={() => set({ clinician: false })}>Not yet</Choice>
          </div>
        </div>
      )}

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl bg-surface-2/70 p-3 text-sm leading-snug text-ink-2">
        <input
          type="checkbox"
          checked={form.consent}
          onChange={(e) => set({ consent: e.target.checked })}
          className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[rgb(var(--brand))]"
        />
        <span>
          Allow UlcerTrace to use this photo, without your name or details, to train and improve its AI. You can turn this off at any time and it won’t be used for future training.
        </span>
      </label>

      <Button className="mt-4 w-full sm:w-auto" loading={busy} disabled={!answered} onClick={submit}>
        Send feedback
      </Button>
    </Card>
  )
}
