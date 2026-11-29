import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { analyzeScan, errorMessage } from '../services/api'
import { loadProfile, saveProfile } from '../lib/profile'
import { validateImage, prepareImage } from '../lib/image'
import { useToast } from '../contexts/ToastContext'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import Icon from '../components/ui/Icon'
import { Input, Select } from '../components/ui/Field'
import { PageHeader, Disclaimer } from '../components/ui/Misc'
import Viewfinder from '../components/Viewfinder'

const TIPS = [
  { icon: 'light_mode', text: 'Bright, even light' },
  { icon: 'straighten', text: '15–20 cm away' },
  { icon: 'pan_tool', text: 'Hold the phone steady' },
  { icon: 'water_drop', text: 'Clean, dry skin' },
]

const STAGES = [
  { after: 0, text: 'Uploading your photo…' },
  { after: 2500, text: 'Checking the photo…' },
  { after: 9000, text: 'Building the heatmap…' },
  { after: 20000, text: 'Still working — this can take up to a minute.' },
]

const INFECTION = [
  { value: 'none', label: 'No signs of infection' },
  { value: 'mild', label: 'Mild — slight redness or warmth' },
  { value: 'moderate', label: 'Moderate — swelling, pus or smell' },
  { value: 'severe', label: 'Severe — spreading redness, fever' },
]

function detailsSummary(d) {
  const parts = []
  if (d.age) parts.push(`Age ${d.age}`)
  if (d.bmi) parts.push(`BMI ${d.bmi}`)
  if (d.diabetesDuration !== '' && d.diabetesDuration != null) parts.push(`${d.diabetesDuration} yrs diabetes`)
  return parts.join(' · ')
}

export default function NewScan() {
  const navigate = useNavigate()
  const toast = useToast()
  const fileRef = useRef(null)
  const cameraRef = useRef(null)
  const abortRef = useRef(null)

  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [details, setDetails] = useState(() => ({ infectionSigns: 'none', ...loadProfile() }))
  const [showDetails, setShowDetails] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState(0)

  useEffect(() => {
    if (!busy) return
    setStage(0)
    const timers = STAGES.slice(1).map((s, i) => setTimeout(() => setStage(i + 1), s.after))
    return () => timers.forEach(clearTimeout)
  }, [busy])

  const pick = (f) => {
    const problem = validateImage(f)
    if (problem) return setError(problem)
    setError('')
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const clear = () => { setFile(null); setPreview(null); setError('') }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files?.[0]
    if (f) pick(f)
  }

  const setField = (k) => (e) => setDetails((d) => ({ ...d, [k]: e.target.value }))

  const analyze = async () => {
    if (!file) return setError('Add a photo first.')
    setError('')
    setBusy(true)
    if (remember) saveProfile(details)
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const upload = await prepareImage(file)
      const result = await analyzeScan(upload, details, { signal: controller.signal })
      if (!result?.id) throw new Error('No result id')
      if (result.saved_to_history === false) toast('Result ready, but it couldn’t be saved to your history.', 'info')
      navigate(`/scan/${result.id}`, { state: { result, preview } })
    } catch (err) {
      if (!controller.signal.aborted) {
        const code = err?.response?.data?.detail?.code
        // Rejected by the photo check: drop the photo so the next tap retakes it
        if (code === 'not_a_foot' || code === 'unreadable_image') { setFile(null); setPreview(null) }
        setError(errorMessage(err, 'We couldn’t analyse this photo. Please try again.'))
      }
      setBusy(false)
    }
  }

  const cancel = () => { abortRef.current?.abort(); setBusy(false) }

  const summary = detailsSummary(details)
  const action = busy ? (
    <>
      <Button variant="secondary" onClick={cancel}>Cancel</Button>
      <Button loading className="flex-1">Analysing…</Button>
    </>
  ) : file ? (
    <Button icon="biotech" fullWidth onClick={analyze}>Analyse photo</Button>
  ) : null

  return (
    <AppShell title="New scan" back="/dashboard" bottomBar={action}>
      <PageHeader detail title="New scan" subtitle="Photograph the area you’re worried about. It takes about a minute." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
        <div className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}

          {/* Capture area framed like the logo's viewfinder */}
          <Viewfinder
            tone={preview ? 'white' : 'brand'}
            className={`overflow-hidden rounded-3xl ${preview ? 'bg-panel' : dragging ? 'bg-brand-soft' : 'bg-surface'} ${preview ? '' : 'border border-line'}`}
          >
            {preview ? (
              <div className="relative">
                <img src={preview} alt="Selected photo" className="mx-auto aspect-[4/5] w-full object-contain sm:aspect-[4/3]" />
                {busy && (
                  <div className="absolute inset-0 bg-panel/40">
                    <div aria-hidden="true" className="absolute inset-x-6 h-0.5 bg-mint shadow-[0_0_18px_3px_rgba(207,240,234,0.7)] animate-scan" />
                    <p aria-live="polite" className="absolute inset-x-6 bottom-6 rounded-xl bg-black/55 px-3 py-2 text-center text-sm font-medium text-white backdrop-blur">
                      {STAGES[stage].text}
                    </p>
                  </div>
                )}
                {!busy && (
                  <button
                    type="button"
                    onClick={clear}
                    className="absolute bottom-5 left-1/2 inline-flex h-10 -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/60 px-4 text-sm font-medium text-white backdrop-blur hover:bg-black/75"
                  >
                    <Icon name="refresh" className="text-[18px]" /> Retake
                  </button>
                )}
              </div>
            ) : (
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className="flex aspect-[4/5] flex-col items-center justify-center px-8 text-center sm:aspect-[4/3]"
              >
                <Icon name="footprint" className="text-[44px] text-brand/80" />
                <p className="mt-3 text-sm font-semibold text-ink sm:text-base">Fit the area inside the frame</p>
                <p className="mt-1 text-sm text-ink-2">
                  Close-up, in focus<span className="hidden sm:inline"> — or drop a photo here</span>
                </p>
                <div className="mt-6 flex w-full max-w-xs flex-col gap-2">
                  <Button icon="photo_camera" size="lg" fullWidth onClick={() => cameraRef.current?.click()}>Take photo</Button>
                  <Button icon="image" size="lg" variant="secondary" fullWidth onClick={() => fileRef.current?.click()}>Choose from gallery</Button>
                </div>
              </div>
            )}
          </Viewfinder>

          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { e.target.files?.[0] && pick(e.target.files[0]); e.target.value = '' }} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { e.target.files?.[0] && pick(e.target.files[0]); e.target.value = '' }} />

          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
            {TIPS.map((t) => (
              <li key={t.icon} className="flex items-center gap-2 text-[13px] text-ink-2">
                <Icon name={t.icon} className="text-[18px] text-brand" />
                {t.text}
              </li>
            ))}
          </ul>
        </div>

        <aside className="space-y-5">
          {/* Optional health details, collapsed to a one-line summary */}
          <div className="rounded-2xl border border-line bg-surface">
            <button
              type="button"
              onClick={() => setShowDetails((s) => !s)}
              aria-expanded={showDetails}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
            >
              <Icon name="monitor_heart" className="text-[22px] text-brand" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">Your health details</span>
                <span className="block truncate text-[13px] text-ink-3">{summary || 'Optional · makes the result more accurate'}</span>
              </span>
              <span className="text-sm font-semibold text-brand">{showDetails ? 'Done' : summary ? 'Edit' : 'Add'}</span>
            </button>
            {showDetails && (
              <div className="space-y-3 border-t border-line p-4 animate-fade-in">
                <div className="grid grid-cols-3 gap-2.5">
                  <Input label="Age" type="number" inputMode="numeric" min="1" max="120" value={details.age} onChange={setField('age')} disabled={busy} />
                  <Input label="BMI" type="number" inputMode="decimal" step="0.1" min="10" max="80" value={details.bmi} onChange={setField('bmi')} disabled={busy} />
                  <Input label="Diabetes (yrs)" type="number" inputMode="numeric" min="0" max="80" value={details.diabetesDuration} onChange={setField('diabetesDuration')} disabled={busy} />
                </div>
                <Select label="Signs of infection" options={INFECTION} value={details.infectionSigns} onChange={setField('infectionSigns')} disabled={busy} />
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-2">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded accent-[rgb(var(--brand))]" />
                  Remember on this device
                </label>
              </div>
            )}
          </div>

          <div className="hidden space-y-2 lg:block">
            {busy ? (
              <div className="flex gap-2">
                <Button variant="secondary" size="lg" onClick={cancel}>Cancel</Button>
                <Button size="lg" loading className="flex-1">Analysing…</Button>
              </div>
            ) : (
              <Button size="lg" icon="biotech" fullWidth disabled={!file} onClick={analyze}>Analyse photo</Button>
            )}
            {!file && <p className="text-center text-[13px] text-ink-3">Add a photo to continue</p>}
          </div>

          <p className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-3">
            <Icon name="lock" className="mt-px text-[16px]" />
            Photos are saved to your account. They are only used to improve the AI if you allow it on the result page.
          </p>
          <Disclaimer />
        </aside>
      </div>
    </AppShell>
  )
}
