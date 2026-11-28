// Horizontal risk scale with a marker at the score. Easier to read at a glance than a gauge.
import { SCAN_BANDS, withSpans } from '../lib/riskBands'

export default function RiskScale({ score, bands = SCAN_BANDS, onDark = false }) {
  const value = Math.max(0, Math.min(100, Number(score) || 0))
  const spans = withSpans(bands)
  const labelCls = onDark ? 'text-white/60' : 'text-ink-3'

  return (
    <div className="w-full" role="img" aria-label={`Risk score ${Math.round(value)} out of 100`}>
      <div className="relative pt-8">
        <span
          className={`absolute top-0 -translate-x-1/2 font-display text-lg font-semibold tabular-nums ${onDark ? 'text-white' : 'text-ink'}`}
          style={{ left: `${Math.min(Math.max(value, 4), 96)}%` }}
        >
          {Math.round(value)}
        </span>
        <div className="flex h-2.5 gap-1">
          {spans.map((b) => {
            const active = value >= b.from && (value < b.to || b.to === 100)
            return <span key={b.label} className={`h-full rounded-full ${b.cls} ${active ? '' : 'opacity-25'}`} style={{ width: `${b.width}%` }} />
          })}
        </div>
        <span
          aria-hidden="true"
          className={`absolute top-[26px] h-5 w-5 -translate-x-1/2 rounded-full border-[3px] shadow-lift transition-[left] duration-700 ${onDark ? 'border-panel bg-white' : 'border-surface bg-ink'}`}
          style={{ left: `${value}%` }}
        />
      </div>
      <div className="mt-2.5 flex text-xs">
        {spans.map((b) => (
          <span key={b.label} className={`truncate ${labelCls}`} style={{ width: `${b.width}%` }}>{b.label}</span>
        ))}
      </div>
    </div>
  )
}
