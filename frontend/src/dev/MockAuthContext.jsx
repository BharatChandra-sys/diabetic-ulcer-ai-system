// Dev-only stand-in for AuthContext, used by `npm run dev:mock` (vite.mock.config.js).
// Never imported by the production build.
import { createContext, useContext } from 'react'

const user = {
  uid: 'demo-user',
  email: 'priya.sharma@example.com',
  displayName: 'Priya Sharma',
  photoURL: '',
  providerData: [{ providerId: 'password' }],
  metadata: { creationTime: '2026-06-12T10:00:00Z' },
}

const AuthContext = createContext({ user, loading: false, logout: async () => {} })

export function AuthProvider({ children }) {
  return (
    <AuthContext.Provider value={{ user, loading: false, logout: async () => { window.location.href = '/login' } }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
