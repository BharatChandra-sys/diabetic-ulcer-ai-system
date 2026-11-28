// Normalises the different risk strings the backend returns
// ("None", "Low", "Moderate", "High", "Very High", "Low Risk", ...).

export function riskKey(level) {
  const s = String(level || '').toLowerCase()
  if (s.includes('very high') || s.includes('critical') || s.includes('severe')) return 'critical'
  if (s.includes('high')) return 'high'
  if (s.includes('moderate') || s.includes('medium')) return 'moderate'
  if (s.includes('low')) return 'low'
  if (s.includes('none') || s.includes('normal')) return 'none'
  return 'unknown'
}

export const RISK = {
  none: {
    label: 'No ulcer detected', short: 'Clear', icon: 'verified', tone: 'ok', rank: 0,
    summary: 'The AI did not find signs of an ulcer in this photo. Keep up your daily foot checks.',
  },
  low: {
    label: 'Low risk', short: 'Low', icon: 'check_circle', tone: 'ok', rank: 1,
    summary: 'Only minor findings. Keep checking your feet every day and keep your routine care.',
  },
  moderate: {
    label: 'Moderate risk', short: 'Moderate', icon: 'error', tone: 'warn', rank: 2,
    summary: 'Some areas need attention. Consider booking a check-up with your care team soon.',
  },
  high: {
    label: 'High risk', short: 'High', icon: 'warning', tone: 'danger', rank: 3,
    summary: 'We found signs that need prompt attention. Contact your doctor or foot specialist.',
  },
  critical: {
    label: 'Very high risk', short: 'Very high', icon: 'emergency', tone: 'danger', rank: 4,
    summary: 'Signs that need urgent care. Contact your doctor today — seek emergency care if you have fever, spreading redness or severe pain.',
  },
  unknown: {
    label: 'Not assessed', short: '—', icon: 'help', tone: 'neutral', rank: null,
    summary: 'We could not determine a risk level for this scan.',
  },
}

export function riskInfo(level) {
  return RISK[riskKey(level)]
}

/**
 * Info for a scan: a Low scan where the model found no ulcer/wound reads
 * "No ulcer detected" rather than "Only minor findings".
 */
export function scanInfo(scan) {
  const key = riskKey(scan?.risk_level)
  if (String(scan?.prediction).toLowerCase() === 'normal' && (key === 'low' || key === 'none')) return RISK.none
  return RISK[key]
}

// Full class strings so Tailwind can see them.
export const TONE = {
  ok:      { badge: 'bg-brand-soft text-brand-ink',   dot: 'bg-brand',  text: 'text-brand',  panel: 'bg-brand-soft/60 border-brand/25',  hex: 'rgb(var(--brand))' },
  warn:    { badge: 'bg-warn-soft text-warn',          dot: 'bg-warn',   text: 'text-warn',   panel: 'bg-warn-soft/70 border-warn/25',    hex: 'rgb(var(--warn))' },
  danger:  { badge: 'bg-danger-soft text-danger',      dot: 'bg-danger', text: 'text-danger', panel: 'bg-danger-soft/70 border-danger/25', hex: 'rgb(var(--danger))' },
  neutral: { badge: 'bg-surface-2 text-ink-2',         dot: 'bg-ink-3',  text: 'text-ink-2',  panel: 'bg-surface-2 border-line',           hex: 'rgb(var(--ink-3))' },
}

export function toneFor(level) {
  return TONE[riskInfo(level).tone]
}
