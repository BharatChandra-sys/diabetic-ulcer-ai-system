import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { sendChatMessage, errorMessage } from '../services/api'
import AppShell from '../components/layout/AppShell'
import Icon from '../components/ui/Icon'

const STORE = 'ut_chat'
const STARTERS = [
  { icon: 'help', text: 'What does my scan result mean?' },
  { icon: 'footprint', text: 'How should I care for my feet every day?' },
  { icon: 'local_hospital', text: 'When should I see a doctor about a foot wound?' },
  { icon: 'photo_camera', text: 'How do I take a good scan photo?' },
]

function loadMessages() {
  try { return JSON.parse(sessionStorage.getItem(STORE) || '[]') } catch { return [] }
}

function Bubble({ m }) {
  const mine = m.role === 'user'
  return (
    <div className={`flex gap-2.5 ${mine ? 'justify-end' : 'justify-start'} animate-fade-up`}>
      {!mine && (
        <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface ring-1 ring-line">
          <img src="/mark.png" alt="" className="h-5 dark:hidden" />
          <img src="/mark-dark.png" alt="" className="hidden h-5 dark:block" />
        </span>
      )}
      <div
        className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[75%] ${
          mine
            ? 'rounded-br-md bg-brand text-on-brand'
            : m.error
              ? 'rounded-bl-md border border-danger/25 bg-danger-soft/60 text-ink'
              : 'rounded-bl-md border border-line bg-surface text-ink shadow-card'
        }`}
      >
        {m.content}
      </div>
    </div>
  )
}

export default function Assistant() {
  const location = useLocation()
  const navigate = useNavigate()
  const [messages, setMessages] = useState(loadMessages)
  const [suggestions, setSuggestions] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef(null)
  const inputRef = useRef(null)
  const handledPrompt = useRef(false)
  const context = useRef(location.state?.context || null)

  useEffect(() => {
    try { sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-50))) } catch { /* ignore */ }
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  // Auto-grow the composer up to ~5 lines.
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [input])

  const send = async (text) => {
    const message = text.trim()
    if (!message || sending) return
    setInput('')
    setSuggestions([])
    setMessages((m) => [...m, { role: 'user', content: message }])
    setSending(true)
    try {
      const data = await sendChatMessage(message, context.current)
      setMessages((m) => [...m, { role: 'assistant', content: data.response }])
      setSuggestions(data.suggestions || [])
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', error: true, content: errorMessage(err, 'Sorry, I couldn’t answer that. Please try again.') }])
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  // A result page can open the assistant with a ready-made question.
  useEffect(() => {
    const prompt = location.state?.prompt
    if (prompt && !handledPrompt.current) {
      handledPrompt.current = true
      navigate(location.pathname, { replace: true, state: null })
      send(prompt)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const reset = () => {
    setMessages([])
    setSuggestions([])
    context.current = null
  }

  return (
    <AppShell fullHeight>
      <div className="flex items-center justify-between gap-3 border-b border-line py-3 sm:py-4 lg:pt-8">
        <div>
          <h1 className="text-base font-semibold leading-6 text-ink sm:text-xl">Care assistant</h1>
          <p className="text-xs text-ink-3 sm:text-[13px]">General foot-care guidance · not a substitute for your doctor</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={reset} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-ink-2 hover:bg-surface-2 hover:text-ink">
            <Icon name="restart_alt" className="text-[18px]" /> New chat
          </button>
        )}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 sm:py-5" aria-live="polite">
        {messages.length === 0 ? (
          <div className="mx-auto flex max-w-xl flex-col items-center pt-2 text-center sm:pt-10">
            <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface shadow-card ring-1 ring-line">
              <img src="/mark.png" alt="" className="h-9 dark:hidden" />
              <img src="/mark-dark.png" alt="" className="hidden h-9 dark:block" />
            </span>
            <h2 className="text-xl font-semibold text-ink">How can I help today?</h2>
            <p className="mt-1.5 text-sm text-ink-2">Ask about foot care, wounds, warning signs, or your scan results.</p>
            <div className="mt-5 grid w-full gap-2 sm:mt-6 sm:grid-cols-2 sm:gap-2.5">
              {STARTERS.map((s) => (
                <button
                  key={s.text}
                  type="button"
                  onClick={() => send(s.text)}
                  className="card flex items-center gap-3 p-3.5 text-left text-sm font-medium text-ink transition hover:border-brand/30 hover:shadow-lift"
                >
                  <Icon name={s.icon} className="text-[20px] text-brand" />
                  {s.text}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m, i) => <Bubble key={i} m={m} />)}
            {sending && (
              <div className="flex items-center gap-2.5" role="status" aria-label="Assistant is typing">
                <span className="h-8 w-8" />
                <div className="flex gap-1 rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3.5">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-ink-3" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-line bg-bg pb-2 pt-2.5 sm:py-3 lg:pb-6">
        {suggestions.length > 0 && !sending && (
          <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="h-9 shrink-0 rounded-full border border-line bg-surface px-3.5 text-sm font-medium text-ink-2 hover:border-brand/40 hover:text-brand"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => { e.preventDefault(); send(input) }}
          className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-1.5 pl-4 shadow-card focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20"
        >
          <label htmlFor="chat-input" className="sr-only">Message</label>
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send(input)
              }
            }}
            placeholder="Ask a question…"
            className="max-h-[140px] min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-base sm:text-sm text-ink placeholder:text-ink-3 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            aria-label="Send"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-on-brand transition-colors hover:bg-brand-strong disabled:opacity-40"
          >
            <Icon name="arrow_upward" className="text-[22px]" />
          </button>
        </form>
        <p className="mt-2 text-center text-[11px] text-ink-3">In an emergency, call your local emergency number.</p>
      </div>
    </AppShell>
  )
}
