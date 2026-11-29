import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getScan, mediaUrl, downloadScanReport, errorMessage } from '../services/api'
import { formatDateTime, toPercent } from '../lib/format'
import { riskKey, TONE, scanInfo } from '../lib/risk'
import { useToast } from '../contexts/ToastContext'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import Icon from '../components/ui/Icon'
import { Skeleton, Segmented, EmptyState, Disclaimer } from '../components/ui/Misc'
import RiskScale from '../components/RiskScale'
import Viewfinder from '../components/Viewfinder'
import ScanFeedback from '../components/ScanFeedback'

function ImageViewer({ photo, heatmap }) {
  // Show the AI heatmap first when there is one; the original photo is one tap away.
  const [view, setView] = useState(heatmap ? 'heatmap' : 'photo')
  const [broken, setBroken] = useState({})
  const src = view === 'heatmap' ? heatmap : photo

  return (
    <div>
      <Viewfinder tone="white" className="overflow-hidden rounded-3xl bg-panel">
        <div className="relative aspect-square sm:aspect-[4/3]">
          {src && !broken[view] ? (
            <img
              key={view}
              src={src}
              alt={view === 'heatmap' ? 'AI heatmap showing where the model focused' : 'Your scanned photo'}
              onError={() => setBroken((b) => ({ ...b, [view]: true }))}
              className="absolute inset-0 h-full w-full object-contain animate-fade-in"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-8 text-center text-white/70">
              <Icon name={view === 'heatmap' ? 'blur_on' : 'image_not_supported'} className="text-[36px]" />
              <p className="text-sm">{view === 'heatmap' ? 'No heatmap for this scan.' : 'Photo not available.'}</p>
            </div>
          )}
          {view === 'heatmap' && src && !broken.heatmap && (
            <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur">
              Low <span className="h-1.5 w-14 rounded-full bg-gradient-to-r from-blue-500 via-yellow-400 to-red-500" /> High
            </div>
          )}
        </div>
      </Viewfinder>
      <div className="mt-3 flex items-center justify-between gap-3">
        <Segmented
          label="Image view"
          value={view}
          onChange={setView}
          options={[{ value: 'heatmap', label: 'AI heatmap' }, { value: 'photo', label: 'Photo' }]}
        />
        <p className="hidden text-[13px] text-ink-3 sm:block">
          {view === 'heatmap' ? 'Warmer = where the AI looked' : 'See where the AI looked'}
        </p>
      </div>
    </div>
  )
}

function Figure({ label, value }) {
  return (
    <div className="min-w-0 flex-1 px-3 first:pl-0 last:pr-0">
      <p className="truncate text-xs text-ink-3">{label}</p>
      <p className="mt-0.5 truncate font-display text-base font-semibold capitalize text-ink">{value ?? '—'}</p>
    </div>
  )
}

export default function ScanResults() {
  const { id } = useParams()
  const location = useLocation()
  const toast = useToast()
  const initial = location.state?.result && String(location.state.result.id) === String(id) ? location.state.result : null

  const [scan, setScan] = useState(initial)
  const [loading, setLoading] = useState(!initial)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [showWhy, setShowWhy] = useState(false)

  useEffect(() => {
    if (initial) return
    let alive = true
    getScan(id)
      .then((d) => alive && setScan(d))
      .catch((err) => alive && setError(err?.response?.status === 404 ? 'not-found' : errorMessage(err)))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [id, initial])

  if (loading) {
    return (
      <AppShell title="Scan result" back="/history">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-48 rounded-2xl lg:order-2" />
          <Skeleton className="aspect-square rounded-3xl sm:aspect-[4/3]" />
        </div>
      </AppShell>
    )
  }

  if (error || !scan) {
    return (
      <AppShell title="Scan result" back="/history">
        <EmptyState
          icon="search_off"
          title={error === 'not-found' ? 'Scan not found' : 'Couldn’t load this scan'}
          action={<Button to="/history" variant="secondary">Back to history</Button>}
        >
          {error === 'not-found' ? 'It may have expired or belong to another account.' : error}
        </EmptyState>
      </AppShell>
    )
  }

  const info = scanInfo(scan)
  const tone = TONE[info.tone]
  // A model is never 100% sure; capping avoids showing "100% confidence" for a rounded 99.8%
  const pct = toPercent(scan.confidence)
  const conf = pct == null ? null : Math.min(pct, 99)
  const photo = mediaUrl(scan.image_url) || location.state?.preview || null
  const heatmap = mediaUrl(scan.heatmap_url || scan.gradcam_overlay)
  // The real composition of the risk score, in points (older results don't have it).
  const breakdown = Object.entries(scan.risk_breakdown || {}).filter(([, v]) => v > 0).sort(([, a], [, b]) => b - a)
  const maxPoints = Math.max(...breakdown.map(([, v]) => v), 1)
  const recs = scan.recommendations || []
  const reportId = scan.history_id ?? (/^\d+$/.test(String(scan.id)) ? scan.id : null)
  const urgent = ['high', 'critical'].includes(riskKey(scan.risk_level))

  const shareText = [
    `UlcerTrace scan — ${formatDateTime(scan.analyzed_at)}`,
    `Result: ${info.label}${conf != null ? ` (${conf}% confidence)` : ''}`,
    scan.risk_score != null ? `Risk score: ${Math.round(scan.risk_score)}/100` : null,
    recs.length ? `\nNext steps:\n${recs.map((r) => `• ${r}`).join('\n')}` : null,
  ].filter(Boolean).join('\n')

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'UlcerTrace scan result', text: shareText })
      else { await navigator.clipboard.writeText(shareText); toast('Summary copied — paste it to your doctor') }
    } catch (err) {
      if (err?.name !== 'AbortError') toast('Couldn’t share this result', 'error')
    }
  }

  const download = async () => {
    setDownloading(true)
    try { await downloadScanReport(reportId); toast('Report downloaded') }
    catch (err) { toast(errorMessage(err, 'Couldn’t create the PDF report.'), 'error') }
    finally { setDownloading(false) }
  }

  return (
    <AppShell
      title="Scan result"
      back="/history"
      actions={
        <button type="button" onClick={share} aria-label="Share result" className="flex h-11 w-11 items-center justify-center rounded-full text-ink active:bg-surface-2">
          <Icon name="ios_share" className="text-[22px]" />
        </button>
      }
      bottomBar={reportId != null ? (
        <Button variant="secondary" icon="download" loading={downloading} onClick={download} fullWidth>Download PDF for your doctor</Button>
      ) : null}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
        {/* Verdict — first on phones, right column on desktop */}
        <section className="lg:order-2">
          <p className="text-[13px] text-ink-3">{formatDateTime(scan.analyzed_at)}</p>
          <h1 className={`mt-1 flex items-center gap-2.5 text-[22px] font-semibold leading-7 sm:text-[28px] sm:leading-9 ${tone.text}`}>
            <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${tone.dot}`} />
            {info.label}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-2 sm:text-[15px]">{info.summary}</p>

          {urgent && (
            <Alert type="error" className="mt-4">Please contact your doctor or foot-care team soon.</Alert>
          )}

          {scan.risk_score != null && (
            <div className="mt-6">
              <RiskScale score={scan.risk_score} />
            </div>
          )}

          <div className="mt-6 flex divide-x divide-line border-y border-line py-3">
            <Figure label="Model confidence" value={conf != null ? `${conf}%` : null} />
            <Figure label="Severity" value={scan.severity && scan.severity !== 'None' ? scan.severity : 'None'} />
          </div>

          {recs.length > 0 && (
            <div className="mt-6 rounded-2xl bg-brand-soft/70 p-4 sm:p-5">
              <h2 className="text-base font-semibold text-ink">What to do next</h2>
              <ol className="mt-3 space-y-2.5">
                {recs.map((r, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-snug text-ink">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold text-brand-ink">{i + 1}</span>
                    {r}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {(scan.explanation_text || breakdown.length > 0) && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowWhy((s) => !s)}
                aria-expanded={showWhy}
                className="flex h-11 w-full items-center justify-between text-sm font-semibold text-ink"
              >
                Why this result?
                <Icon name="expand_more" className={`text-[22px] text-ink-3 transition-transform ${showWhy ? 'rotate-180' : ''}`} />
              </button>
              {showWhy && (
                <div className="space-y-4 pb-2 animate-fade-in">
                  {scan.explanation_text && <p className="text-sm leading-relaxed text-ink-2">{scan.explanation_text}</p>}
                  {breakdown.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-[13px] font-medium text-ink">What your risk score is made of</p>
                      {breakdown.map(([name, v]) => (
                        <div key={name}>
                          <div className="mb-1 flex justify-between text-[13px]">
                            <span className="text-ink">{name}</span>
                            <span className="tabular-nums text-ink-3">+{v} pts</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                            <div className="h-full rounded-full bg-brand" style={{ width: `${(v / maxPoints) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                      {String(scan.prediction).toLowerCase() === 'normal' && (
                        <p className="text-xs leading-relaxed text-ink-3">No wound was found, so this scan's result is capped at Low.</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="mt-5 hidden gap-2 lg:flex">
            {reportId != null && <Button variant="secondary" icon="download" loading={downloading} onClick={download}>PDF for your doctor</Button>}
            <Button variant="secondary" icon="ios_share" onClick={share}>Share</Button>
            <Button icon="center_focus_strong" to="/scan">New scan</Button>
          </div>
        </section>

        {/* Image + feedback */}
        <section className="space-y-6 lg:order-1">
          <ImageViewer photo={photo} heatmap={heatmap} />
          {scan.saved_to_history === false && (
            <Alert type="warning">This result wasn’t saved to your history.</Alert>
          )}
          {reportId != null && <ScanFeedback historyId={reportId} />}
          <Link
            to="/assistant"
            state={{ prompt: `What does a "${info.label}" scan result mean for me?`, context: { risk_level: scan.risk_level, risk_score: scan.risk_score } }}
            className="flex items-center gap-3 border-t border-line pt-4 text-sm text-ink-2 hover:text-ink"
          >
            <Icon name="forum" className="text-[22px] text-brand" />
            <span className="flex-1">Questions about this result? <span className="font-semibold text-brand">Ask the assistant</span></span>
            <Icon name="chevron_right" className="text-[20px] text-ink-3" />
          </Link>
          <Disclaimer />
        </section>
      </div>
    </AppShell>
  )
}
