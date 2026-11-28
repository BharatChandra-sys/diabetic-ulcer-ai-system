function passwordStrength(pw) {
  let score = 0
  if (pw.length >= 12) score++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  if (pw.length < 8) return { level: 0, label: 'Too short' }
  if (score <= 1) return { level: 1, label: 'Fair' }
  if (score <= 2) return { level: 2, label: 'Good' }
  return { level: 3, label: 'Strong' }
}

const COLORS = ['bg-danger', 'bg-warn', 'bg-brand', 'bg-brand']

export default function StrengthMeter({ password }) {
  if (!password) return null
  const s = passwordStrength(password)
  return (
    <div className="mt-2 flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < Math.max(1, s.level) ? COLORS[s.level] : 'bg-surface-2'}`} />
        ))}
      </div>
      <span className="w-16 text-right text-xs font-medium text-ink-2">{s.label}</span>
    </div>
  )
}
