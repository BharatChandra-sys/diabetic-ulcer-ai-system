// Backend timestamps are naive UTC ISO strings (no "Z"); treat them as UTC.
export function parseDate(value) {
  if (!value) return null
  if (value instanceof Date) return value
  const s = String(value)
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatDate(value, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  const d = parseDate(value)
  return d ? d.toLocaleDateString(undefined, opts) : '—'
}

export function formatDateTime(value) {
  const d = parseDate(value)
  return d
    ? d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '—'
}

export function daysSince(value) {
  const d = parseDate(value)
  if (!d) return null
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.round((today - start) / 86400000))
}

export function relativeDay(value) {
  const n = daysSince(value)
  if (n == null) return '—'
  if (n === 0) return 'Today'
  if (n === 1) return 'Yesterday'
  if (n < 7) return `${n} days ago`
  return formatDate(value)
}

/** Accepts 0–1 or 0–100 and returns a whole-number percentage. */
export function toPercent(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  return Math.round(n <= 1 ? n * 100 : n)
}

export function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}
