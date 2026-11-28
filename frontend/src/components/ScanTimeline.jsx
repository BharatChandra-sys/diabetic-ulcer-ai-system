import { Link } from 'react-router-dom'
import { relativeDay, parseDate, toPercent } from '../lib/format'
import { riskInfo, toneFor } from '../lib/risk'
import { ScanThumb } from './ScanListItem'
import Icon from './ui/Icon'

/** Scans on a traced line, one node per scan, coloured by risk (the logo's contour + node motif). */
export default function ScanTimeline({ scans }) {
  return (
    <ol className="relative">
      {scans.map((s, i) => {
        const info = riskInfo(s.risk_level)
        const tone = toneFor(s.risk_level)
        const date = s.created_at || s.analyzed_at
        const conf = toPercent(s.confidence)
        const time = parseDate(date)?.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
        return (
          <li key={s.id} className="relative pl-9">
            <span
              aria-hidden="true"
              className={`absolute left-[11px] w-0.5 bg-line ${i === 0 ? 'top-1/2' : 'top-0'} ${i === scans.length - 1 ? 'h-1/2' : 'bottom-0'}`}
            />
            <span aria-hidden="true" className={`absolute left-[5px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full ring-4 ring-bg ${tone.dot}`} />
            <Link
              to={`/scan/${s.id}`}
              className="group -mr-2 flex items-center gap-4 rounded-2xl py-3 pl-1 pr-2 transition-colors hover:bg-surface"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-ink-3">{relativeDay(date)}{time ? ` · ${time}` : ''}</p>
                <p className={`mt-0.5 text-sm font-semibold leading-5 ${tone.text}`}>{info.label}</p>
                <p className="mt-0.5 text-[13px] text-ink-2">
                  {conf != null ? `${conf}% confidence` : ''}
                  {s.severity && s.severity !== 'None' ? ` · ${s.severity.toLowerCase()} severity` : ''}
                </p>
              </div>
              <ScanThumb src={s.image_url} className="h-14 w-14 sm:h-16 sm:w-16" />
              <Icon name="chevron_right" className="text-[22px] text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-brand" />
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
