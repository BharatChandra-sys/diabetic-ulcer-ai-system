// Brand assets live in /public: logo.png / logo-dark.png (wordmark), mark.png / mark-dark.png (icon).

export default function Logo({ variant = 'full', className = '', alwaysDark = false }) {
  const base = variant === 'mark' ? 'mark' : 'logo'
  const size = variant === 'mark' ? 'h-9 w-auto' : 'h-8 w-auto'
  if (alwaysDark) {
    return <img src={`/${base}-dark.png`} alt="UlcerTrace" className={`${size} ${className}`} />
  }
  return (
    <>
      <img src={`/${base}.png`} alt="UlcerTrace" className={`${size} dark:hidden ${className}`} />
      <img src={`/${base}-dark.png`} alt="UlcerTrace" className={`${size} hidden dark:block ${className}`} />
    </>
  )
}
