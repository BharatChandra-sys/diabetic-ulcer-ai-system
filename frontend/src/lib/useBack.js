import { useNavigate } from 'react-router-dom'

/**
 * Go back within the app if there is in-app history; otherwise (deep link,
 * new tab, refresh) go to `fallback` so the back button never leaves the site.
 */
export default function useBack(fallback = '/dashboard') {
  const navigate = useNavigate()
  return () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
    else navigate(fallback, { replace: true })
  }
}
