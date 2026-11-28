// Display helpers for the Firebase user object, plus friendly copy for auth errors.

export function displayName(user) {
  return user?.displayName?.trim() || user?.email?.split('@')[0] || ''
}

export function firstName(user) {
  return displayName(user).split(/\s+/)[0]
}

export function initials(user) {
  const name = user?.displayName?.trim() || user?.email || '?'
  const parts = name.split(/[\s@.]+/).filter(Boolean)
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?'
}

export function authErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const code = err?.code || ''
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found'))
    return 'Incorrect email or password.'
  if (code.includes('email-already-in-use')) return 'This email is already registered. Try signing in instead.'
  if (code.includes('weak-password')) return 'Password is too weak. Use at least 8 characters.'
  if (code.includes('invalid-email')) return 'Enter a valid email address.'
  if (code.includes('too-many-requests')) return 'Too many attempts. Wait a moment and try again.'
  if (code.includes('network-request-failed')) return 'Network error — check your connection.'
  if (code.includes('popup-blocked')) return 'Your browser blocked the sign-in window. Allow pop-ups and try again.'
  if (code.includes('expired-action-code') || code.includes('invalid-action-code'))
    return 'This link has expired or was already used. Request a new one.'
  return fallback
}

export function isPopupDismissed(err) {
  return /popup-closed|cancelled-popup/.test(err?.code || '')
}
