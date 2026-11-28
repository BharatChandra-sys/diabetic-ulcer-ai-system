import { useCallback, useEffect, useMemo, useState } from 'react'
import { getHistory, errorMessage } from '../services/api'
import { parseDate } from '../lib/format'
import { riskKey } from '../lib/risk'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import { PageHeader, Skeleton, EmptyState } from '../components/ui/Misc'
import ScanTimeline from '../components/ScanTimeline'

const PAGE = 20

const FILTERS = [
  { value: 'all', label: 'All', match: () => true },
  { value: 'low', label: 'Low', match: (k) => k === 'none' || k === 'low' },
  { value: 'moderate', label: 'Moderate', match: (k) => k === 'moderate' },
  { value: 'high', label: 'High', match: (k) => k === 'high' || k === 'critical' },
]

export default function History() {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  const load = useCallback(async (offset = 0) => {
    try {
      const res = await getHistory({ limit: PAGE, offset })
      setItems((prev) => (offset ? [...prev, ...res.items] : res.items))
      setTotal(res.total)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Couldn’t load your scan history.'))
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => { load(0) }, [load])

  const retry = () => { setLoading(true); load(0) }
  const more = () => { setLoadingMore(true); load(items.length) }

  // Group by month so changes over time are easy to scan.
  const groups = useMemo(() => {
    const match = FILTERS.find((f) => f.value === filter).match
    const map = new Map()
    for (const s of items.filter((s) => match(riskKey(s.risk_level)))) {
      const d = parseDate(s.created_at)
      const key = d ? d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'Unknown date'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(s)
    }
    return [...map.entries()]
  }, [items, filter])

  return (
    <AppShell>
      <PageHeader
        title="History"
        subtitle={total ? `${total} saved scan${total === 1 ? '' : 's'}` : undefined}
        action={<Button to="/scan" icon="center_focus_strong" className="hidden lg:inline-flex">New scan</Button>}
      />

      {error && (
        <Alert type="error" className="mb-4" action={<Button size="sm" variant="secondary" icon="refresh" onClick={retry}>Try again</Button>}>
          {error}
        </Alert>
      )}

      <div className="max-w-2xl">
        {!loading && items.length > 0 && (
          <div className="mb-5 flex gap-1 rounded-xl bg-surface-2 p-1" role="radiogroup" aria-label="Filter by risk">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                role="radio"
                aria-checked={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={`h-9 flex-1 rounded-lg text-sm font-medium transition-colors ${
                  filter === f.value ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
          </div>
        ) : items.length === 0 && !error ? (
          <EmptyState icon="timeline" title="No scans yet" action={<Button to="/scan" icon="center_focus_strong">Take your first scan</Button>}>
            Each scan you save appears here, so you can see how things change over time.
          </EmptyState>
        ) : groups.length === 0 ? (
          <EmptyState icon="filter_alt_off" title="Nothing matches this filter" action={<Button variant="secondary" onClick={() => setFilter('all')}>Show all</Button>} />
        ) : (
          <div className="space-y-6">
            {groups.map(([month, scans]) => (
              <section key={month}>
                <h2 className="mb-1 font-sans text-[13px] font-semibold text-ink-3">{month}</h2>
                <ScanTimeline scans={scans} />
              </section>
            ))}
          </div>
        )}

        {!loading && items.length < total && (
          <Button variant="secondary" className="mt-6 w-full" loading={loadingMore} onClick={more}>
            Show older scans
          </Button>
        )}
      </div>
    </AppShell>
  )
}
