// Score bands for the risk scale (scores are 0–100).

// Foot-scan risk_score bands from the backend: Low <20, Moderate <40, High <70, Very high ≥70.
export const SCAN_BANDS = [
  { to: 20, label: 'Low', cls: 'bg-brand' },
  { to: 40, label: 'Moderate', cls: 'bg-warn' },
  { to: 70, label: 'High', cls: 'bg-danger/75' },
  { to: 100, label: 'Very high', cls: 'bg-danger' },
]

// Health-check bands: Low <30, Moderate <60, High ≥60.
export const HEALTH_BANDS = [
  { to: 30, label: 'Low', cls: 'bg-brand' },
  { to: 60, label: 'Moderate', cls: 'bg-warn' },
  { to: 100, label: 'High', cls: 'bg-danger' },
]

/** Adds `from` and `width` (both in %) to each band. */
export function withSpans(bands) {
  return bands.map((b, i) => {
    const from = i === 0 ? 0 : bands[i - 1].to
    return { ...b, from, width: b.to - from }
  })
}
