import Icon from './Icon'
import { riskInfo, toneFor } from '../../lib/risk'

export default function RiskBadge({ level, size = 'md', short = false }) {
  const info = riskInfo(level)
  const tone = toneFor(level)
  const sz = size === 'sm' ? 'h-6 px-2 text-xs gap-1' : 'h-7 px-2.5 text-[13px] gap-1.5'
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full font-semibold ${sz} ${tone.badge}`}>
      <Icon name={info.icon} fill className={size === 'sm' ? 'text-[14px]' : 'text-[16px]'} />
      {short ? info.short : info.label}
    </span>
  )
}
