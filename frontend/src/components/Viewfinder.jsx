// Camera-viewfinder corner brackets from the UlcerTrace logo, framing photos and the capture area.

const CORNERS = [
  'left-3 top-3 border-l-[3px] border-t-[3px] rounded-tl-[14px]',
  'right-3 top-3 border-r-[3px] border-t-[3px] rounded-tr-[14px]',
  'left-3 bottom-3 border-l-[3px] border-b-[3px] rounded-bl-[14px]',
  'right-3 bottom-3 border-r-[3px] border-b-[3px] rounded-br-[14px]',
]
const SMALL = [
  'left-1.5 top-1.5 border-l-2 border-t-2 rounded-tl-md',
  'right-1.5 top-1.5 border-r-2 border-t-2 rounded-tr-md',
  'left-1.5 bottom-1.5 border-l-2 border-b-2 rounded-bl-md',
  'right-1.5 bottom-1.5 border-r-2 border-b-2 rounded-br-md',
]
const TONES = { brand: 'border-brand', mint: 'border-mint', white: 'border-white/90', ink: 'border-ink/70' }

export default function Viewfinder({ children, className = '', tone = 'brand', small = false }) {
  const size = small ? 'h-3.5 w-3.5' : 'h-8 w-8 sm:h-10 sm:w-10'
  return (
    <div className={`relative ${className}`}>
      {children}
      {(small ? SMALL : CORNERS).map((c) => (
        <span key={c} aria-hidden="true" className={`pointer-events-none absolute ${size} ${c} ${TONES[tone]}`} />
      ))}
    </div>
  )
}
