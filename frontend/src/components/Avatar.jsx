import { useState } from 'react'
import { initials } from '../lib/user'

export default function Avatar({ user, size = 'h-9 w-9 text-sm' }) {
  const [broken, setBroken] = useState(false)
  if (user?.photoURL && !broken) {
    return (
      <img
        src={user.photoURL}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={`${size} shrink-0 rounded-full object-cover ring-2 ring-surface`}
      />
    )
  }
  return (
    <span className={`${size} inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-ink`}>
      {initials(user)}
    </span>
  )
}
