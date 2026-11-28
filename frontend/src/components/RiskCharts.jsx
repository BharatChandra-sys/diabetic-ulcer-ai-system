import { useEffect, useRef, useState } from 'react'
import { riskInfo, toneFor } from '../lib/risk'
import { formatDate, formatDateTime, parseDate } from '../lib/format'

// Backend risk bands (risk_score 0–100): Low <20, Moderate <40, High <70, Very high ≥70.
const BANDS = [
  { from: 0, to: 20, label: 'Low', cls: 'fill-brand/[0.06]' },
  { from: 20, to: 40, label: 'Moderate', cls: 'fill-warn/[0.07]' },
  { from: 40, to: 70, label: 'High', cls: 'fill-danger/[0.06]' },
  { from: 70, to: 100, label: 'Very high', cls: 'fill-danger/[0.1]' },
]
const RANK_SCORE = [5, 10, 30, 55, 85]

function scoreOf(scan) {
  const n = Number(scan.risk_score)
  if (Number.isFinite(n)) return Math.max(0, Math.min(100, n))
  const rank = riskInfo(scan.risk_level).rank
  return rank == null ? null : RANK_SCORE[rank]
}

function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}

/** Line chart of risk score over time, oldest → newest. */
export function RiskTrendChart({ scans, height = 220, onSelect }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)

  const data = scans
    .map((s) => ({ ...s, score: scoreOf(s), date: parseDate(s.created_at || s.analyzed_at) }))
    .filter((s) => s.score != null && s.date)
    .sort((a, b) => a.date - b.date)
    .slice(-12)

  const pad = { l: 34, r: 14, t: 12, b: 28 }
  const iw = Math.max(0, width - pad.l - pad.r)
  const ih = height - pad.t - pad.b
  const x = (i) => pad.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw)
  const y = (v) => pad.t + ih - (v / 100) * ih
  const pts = data.map((d, i) => ({ ...d, cx: x(i), cy: y(d.score) }))
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p.cx},${p.cy}`).join(' ')
  const area = pts.length > 1 ? `${path} L${pts.at(-1).cx},${pad.t + ih} L${pts[0].cx},${pad.t + ih} Z` : ''
  const labelEvery = Math.max(1, Math.ceil(pts.length / Math.max(1, Math.floor(iw / 64))))
  const active = hover != null ? pts[hover] : null

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={`Risk score trend across ${pts.length} scans`}>
          <defs>
            <linearGradient id="ut-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--brand))" stopOpacity="0.22" />
              <stop offset="100%" stopColor="rgb(var(--brand))" stopOpacity="0" />
            </linearGradient>
          </defs>

          {BANDS.map((b) => (
            <g key={b.label}>
              <rect x={pad.l} width={iw} y={y(b.to)} height={y(b.from) - y(b.to)} className={b.cls} />
              <line x1={pad.l} x2={pad.l + iw} y1={y(b.to)} y2={y(b.to)} className="stroke-line" strokeDasharray="3 4" />
            </g>
          ))}
          {[0, 20, 40, 70, 100].map((v) => (
            <text key={v} x={pad.l - 8} y={y(v) + 4} textAnchor="end" className="fill-ink-3 text-[11px] tabular-nums">{v}</text>
          ))}

          {area && <path d={area} fill="url(#ut-area)" />}
          {pts.length > 1 && (
            <path d={path} fill="none" stroke="rgb(var(--brand))" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          )}

          {pts.map((p, i) => (
            <g key={p.id ?? i}>
              {(pts.length - 1 - i) % labelEvery === 0 ? (
                <text
                  x={p.cx}
                  y={height - 8}
                  textAnchor={pts.length > 1 && i === 0 ? 'start' : pts.length > 1 && i === pts.length - 1 ? 'end' : 'middle'}
                  className="fill-ink-3 text-[11px]"
                >
                  {formatDate(p.date, { month: 'short', day: 'numeric' })}
                </text>
              ) : null}
              <circle
                cx={p.cx}
                cy={p.cy}
                r={hover === i ? 7 : 5}
                fill={toneFor(p.risk_level).hex}
                stroke="rgb(var(--surface))"
                strokeWidth="2.5"
                className="transition-[r]"
              />
              {/* Generous invisible hit target */}
              <rect
                x={p.cx - Math.max(12, iw / Math.max(1, pts.length) / 2)}
                width={Math.max(24, iw / Math.max(1, pts.length))}
                y={pad.t}
                height={ih}
                fill="transparent"
                className={onSelect ? 'cursor-pointer' : ''}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onSelect?.(p)}
              />
            </g>
          ))}
        </svg>
      )}

      {active && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lift"
          style={{ left: Math.min(Math.max(active.cx, 70), width - 70), top: active.cy - 10 }}
        >
          <p className="font-semibold text-ink">{riskInfo(active.risk_level).label} · {Math.round(active.score)}</p>
          <p className="text-ink-3">{formatDateTime(active.date)}</p>
        </div>
      )}
    </div>
  )
}

/** Semicircle gauge for a 0–100 score. */
export function RiskGauge({ score, level, size = 180, caption = 'Risk score' }) {
  const value = Math.max(0, Math.min(100, Number(score) || 0))
  const r = 70
  const len = Math.PI * r
  const tone = toneFor(level)
  return (
    <div className="relative mx-auto" style={{ width: size }}>
      <svg viewBox="0 0 180 104" className="w-full" role="img" aria-label={`${caption} ${Math.round(value)} out of 100`}>
        <path d="M20 94 A70 70 0 0 1 160 94" fill="none" className="stroke-surface-2" strokeWidth="14" strokeLinecap="round" />
        <path
          d="M20 94 A70 70 0 0 1 160 94"
          fill="none"
          stroke={tone.hex}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${(value / 100) * len} ${len}`}
          style={{ transition: 'stroke-dasharray .8s ease-out' }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className="font-display text-4xl font-semibold tabular-nums text-ink">{Math.round(value)}</p>
        <p className="text-xs font-medium text-ink-3">{caption}</p>
      </div>
    </div>
  )
}
