import { useState } from 'react'
import { Link } from 'react-router-dom'
import { mediaUrl } from '../services/api'
import { formatDate, parseDate, toPercent } from '../lib/format'
import { toneFor } from '../lib/risk'
import RiskBadge from './ui/RiskBadge'
import Icon from './ui/Icon'

export function ScanThumb({ src, className = 'h-14 w-14' }) {
  const [broken, setBroken] = useState(false)
  const url = mediaUrl(src)
  return (
    <div className={`${className} shrink-0 overflow-hidden rounded-xl bg-surface-2`}>
      {url && !broken ? (
        <img src={url} alt="" loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Icon name="footprint" className="text-[24px] text-ink-3" />
        </div>
      )}
    </div>
  )
}

export default function ScanListItem({ scan }) {
  const date = scan.created_at || scan.analyzed_at
  const conf = toPercent(scan.confidence)
  const tone = toneFor(scan.risk_level)
  return (
    <Link
      to={`/scan/${scan.id}`}
      className="group relative flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-3 pr-4 shadow-card transition hover:-translate-y-px hover:border-brand/30 hover:shadow-lift"
    >
      <span className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${tone.dot}`} aria-hidden="true" />
      <ScanThumb src={scan.image_url} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-sm font-semibold text-ink">{formatDate(date)}</p>
          <p className="text-xs text-ink-3">
            {parseDate(date)?.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
          </p>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <RiskBadge level={scan.risk_level} size="sm" />
          {conf != null && <span className="text-xs text-ink-3">{conf}% confidence</span>}
        </div>
      </div>
      <Icon name="chevron_right" className="text-[22px] text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-brand" />
    </Link>
  )
}
