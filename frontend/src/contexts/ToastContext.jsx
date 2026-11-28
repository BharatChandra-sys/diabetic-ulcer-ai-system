import { createContext, useCallback, useContext, useRef, useState } from 'react'
import Icon from '../components/ui/Icon'

const ToastContext = createContext(() => {})

const STYLE = {
  success: { icon: 'check_circle', cls: 'text-brand' },
  error: { icon: 'error', cls: 'text-danger' },
  info: { icon: 'info', cls: 'text-ink-2' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const id = useRef(0)

  const toast = useCallback((message, type = 'success') => {
    const t = { id: ++id.current, message, type }
    setToasts((list) => [...list.slice(-2), t])
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== t.id)), 4000)
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-medium text-ink shadow-lift animate-fade-up"
          >
            <Icon name={STYLE[t.type].icon} fill className={`text-[20px] ${STYLE[t.type].cls}`} />
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext)
}
