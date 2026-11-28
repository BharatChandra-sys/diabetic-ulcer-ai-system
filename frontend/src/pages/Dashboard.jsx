import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getHistory, mediaUrl, errorMessage } from '../services/api'
import { firstName } from '../lib/user'
import { greeting, daysSince, relativeDay } from '../lib/format'
import { riskInfo, riskKey, TONE } from '../lib/risk'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import Icon from '../components/ui/Icon'
import { Skeleton, Disclaimer } from '../components/ui/Misc'
import { RiskTrendChart } from '../components/RiskCharts'
import ScanTimeline from '../components/ScanTimeline'
import Viewfinder from '../components/Viewfinder'

function Figure({ value, label }) {
  return (
    <div className="min-w-0 flex-1 px-3 first:pl-0 last:pr-0">
      <p className="font-display text-lg font-semibold leading-none tabular-nums text-white sm:text-xl">{value}</p>
      <p className="mt-1.5 truncate text-xs text-white/60">{label}</p>
    </div>
  )
}

/** Navy status panel: the one thing to look at on Home. */
function StatusPanel({ latest, total, flagged }) {
  const navigate = useNavigate()

  if (!latest) {
    return (
      <section className="overflow-hidden rounded-3xl bg-panel p-5 text-white sm:p-8">
        <div className="flex items-center gap-5 sm:gap-8">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-mint">Get started</p>
            <h2 className="mt-1 text-lg font-semibold leading-6 sm:text-2xl sm:leading-8">Take your first foot scan</h2>
            <p className="mt-2 max-w-md text-[13px] leading-relaxed text-white/70 sm:text-sm">
              Photograph any spot you’re worried about. You’ll get a risk level and see where the AI looked.
            </p>
            <Button to="/scan" icon="center_focus_strong" className="mt-4 !bg-mint !text-navy hover:!bg-white">Start a scan</Button>
          </div>
          <Viewfinder tone="mint" className="hidden h-36 w-36 shrink-0 items-center justify-center sm:flex">
            <Icon name="footprint" className="text-[56px] text-mint/80" />
          </Viewfinder>
        </div>
      </section>
    )
  }

  const info = riskInfo(latest.risk_level)
  const tone = TONE[info.tone]
  const since = daysSince(latest.created_at)
  const photo = mediaUrl(latest.image_url)

  return (
    <section className="overflow-hidden rounded-3xl bg-panel text-white">
      <div className="flex gap-4 p-5 sm:gap-8 sm:p-8">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-white/60">Latest scan · {relativeDay(latest.created_at)}</p>
          <h2 className="mt-1 flex items-center gap-2 text-lg font-semibold leading-6 sm:text-2xl sm:leading-8">
            <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full sm:h-3 sm:w-3 ${tone.dot}`} />
            {info.label}
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/70 sm:text-sm">{info.summary}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button to="/scan" icon="center_focus_strong" size="sm" className="!bg-mint !text-navy hover:!bg-white sm:!h-11 sm:!px-4">
              New scan
            </Button>
            <button type="button" onClick={() => navigate(`/scan/${latest.id}`)} className="inline-flex h-10 items-center gap-1 text-sm font-semibold text-white/85 hover:text-white">
              View result <Icon name="arrow_forward" className="text-[18px]" />
            </button>
          </div>
        </div>
        {photo && (
          <Link to={`/scan/${latest.id}`} className="shrink-0" aria-label="Open latest scan">
            <Viewfinder tone="mint" small className="h-[84px] w-[84px] sm:h-40 sm:w-40">
              <img src={photo} alt="" className="h-full w-full rounded-2xl object-cover" />
            </Viewfinder>
          </Link>
        )}
      </div>
      <div className="flex divide-x divide-white/10 border-t border-white/10 px-5 py-4 sm:px-8">
        <Figure value={total} label="scans saved" />
        <Figure value={since == null ? '—' : since === 0 ? 'Today' : `${since}d`} label="since last scan" />
        <Figure value={flagged} label="flagged high" />
      </div>
    </section>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true, items: [], total: 0, error: '' })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let alive = true
    getHistory({ limit: 30 })
      .then(({ items, total }) => alive && setState({ loading: false, items, total, error: '' }))
      .catch((err) => alive && setState({ loading: false, items: [], total: 0, error: errorMessage(err, 'Couldn’t load your scans.') }))
    return () => { alive = false }
  }, [reloadKey])

  const reload = () => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    setReloadKey((k) => k + 1)
  }

  const { loading, items, total, error } = state
  const latest = items[0]
  const flagged = items.filter((s) => ['high', 'critical'].includes(riskKey(s.risk_level))).length
  const since = latest ? daysSince(latest.created_at) : null
  const name = firstName(user)

  return (
    <AppShell>
      <header className="mb-4 sm:mb-8">
        <p className="text-[13px] text-ink-2 sm:text-sm">{greeting()}{name ? `, ${name}` : ''}</p>
        <h1 className="text-xl font-semibold leading-7 text-ink sm:text-[26px] sm:leading-8">Your foot health</h1>
      </header>

      {error && (
        <Alert type="error" className="mb-4" action={<Button size="sm" variant="secondary" icon="refresh" onClick={reload}>Try again</Button>}>
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="space-y-6">
          <Skeleton className="h-52 rounded-3xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-7 sm:space-y-10">
          {since != null && since >= 7 && (
            <Alert type="info" action={<Button size="sm" to="/scan" icon="center_focus_strong">Scan now</Button>}>
              It’s been {since} days since your last scan. Weekly checks make changes easier to spot.
            </Alert>
          )}

          <StatusPanel latest={latest} total={total} flagged={flagged} />

          {items.length === 0 && !error && (
            <section>
              <h2 className="text-[15px] font-semibold text-ink sm:text-base">How it works</h2>
              <ol className="mt-3 grid gap-4 sm:grid-cols-3 sm:gap-6">
                {[
                  ['photo_camera', 'Take a photo', 'A close, well-lit photo of the spot on your foot.'],
                  ['fact_check', 'Get your result', 'A risk level, where the AI looked, and what to do next.'],
                  ['timeline', 'Track changes', 'Scan weekly and see your trend. Share a PDF with your doctor.'],
                ].map(([icon, title, text], i) => (
                  <li key={title} className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-semibold text-brand-ink">{i + 1}</span>
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                        <Icon name={icon} className="text-[18px] text-brand" />{title}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-ink-2">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {items.length > 0 && (
            <div className="grid grid-cols-1 gap-7 sm:gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
              <section>
                <h2 className="text-sm font-semibold text-ink sm:text-base">Risk over time</h2>
                <p className="mb-3 text-[13px] text-ink-3">Tap a point to open that scan</p>
                <div className="rounded-2xl border border-line bg-surface p-3 sm:p-4">
                  <RiskTrendChart scans={items} height={180} onSelect={(s) => navigate(`/scan/${s.id}`)} />
                </div>
              </section>

              <section>
                <div className="mb-1 flex items-baseline justify-between">
                  <h2 className="text-sm font-semibold text-ink sm:text-base">Recent scans</h2>
                  <Link to="/history" className="text-sm font-semibold text-brand hover:underline">See all</Link>
                </div>
                <ScanTimeline scans={items.slice(0, 3)} />
              </section>
            </div>
          )}

          <Disclaimer />
        </div>
      )}
    </AppShell>
  )
}
