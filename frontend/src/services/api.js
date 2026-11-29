import axios from 'axios'
import { auth, getIdToken } from '../firebase'

// Set VITE_API_BASE_URL in production; the localhost fallback is for local development only.
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')).replace(/\/+$/, '')
if (!API_BASE && import.meta.env.PROD) console.error('VITE_API_BASE_URL is not set — API calls will go to this site’s own origin.')

const api = axios.create({ baseURL: API_BASE, timeout: 30000 })

api.interceptors.request.use(async (config) => {
  const token = await getIdToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On a 401, force-refresh the Firebase token once and retry. We don't sign the
// user out here: a misconfigured backend would otherwise cause a logout loop.
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && original && !original._retried && auth.currentUser) {
      original._retried = true
      const token = await auth.currentUser.getIdToken(true)
      original.headers.Authorization = `Bearer ${token}`
      return api(original)
    }
    return Promise.reject(error)
  }
)

/** Turn any API error into a sentence that's safe to show a patient. */
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (axios.isCancel(err)) return 'Cancelled.'
  if (err?.code === 'ECONNABORTED') {
    return 'The server took too long to respond. The AI service may be starting up — please try again in a minute.'
  }
  if (!err?.response) return "Can't reach the UlcerTrace server. Check your connection and try again."
  const { status, data } = err.response
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 413) return 'That image is too large. Please choose one under 10 MB.'
  if (status === 404) return 'We couldn’t find that record.'
  if (status === 429) {
    const wait = Number(err.response.headers?.['retry-after'])
    return data?.detail?.message || `Too many requests. Please wait ${wait > 0 ? `${wait} seconds` : 'a moment'} and try again.`
  }
  const detail = data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg
  if (typeof detail?.message === 'string') return detail.message
  if (typeof data?.message === 'string') return data.message
  if (status >= 500) return 'The server ran into a problem. Please try again shortly.'
  return fallback
}

/**
 * Make backend media URLs usable from the browser. The backend currently
 * returns absolute localhost URLs and raw base64 heatmaps.
 */
export function mediaUrl(src) {
  if (!src || typeof src !== 'string') return null
  if (src.startsWith('data:') || src.startsWith('blob:')) return src
  const local = src.match(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)$/)
  if (local) return `${API_BASE}${local[3]}`
  if (src.startsWith('/')) return `${API_BASE}${src}`
  if (/^https?:\/\//.test(src)) return src
  if (/^[A-Za-z0-9+/=\s]{200,}$/.test(src)) return `data:image/png;base64,${src.replace(/\s/g, '')}`
  return src
}

// ── Scans ────────────────────────────────────────────────────────────────────

// Short-lived in-memory cache for this tab: reopening a scan or going back to History
// doesn't refetch. Cleared on sign-out (page reload) and whenever a new scan is saved.
const memo = new Map()
const SCAN_TTL = 10 * 60 * 1000
const HISTORY_TTL = 30 * 1000
async function cached(key, ttl, load) {
  const hit = memo.get(key)
  if (hit && Date.now() - hit.at < ttl) return hit.promise
  const promise = load().catch((e) => { memo.delete(key); throw e })
  memo.set(key, { at: Date.now(), promise })
  return promise
}
export function clearApiCache() { memo.clear() }
const forget = (prefix) => { for (const k of memo.keys()) if (k.startsWith(prefix)) memo.delete(k) }

export async function analyzeScan(file, clinical = {}, { signal, onUploadProgress } = {}) {
  const form = new FormData()
  form.append('image', file, file.name || 'scan.jpg')
  if (clinical.age) form.append('age', String(clinical.age))
  if (clinical.bmi) form.append('bmi', String(clinical.bmi))
  if (clinical.diabetesDuration !== '' && clinical.diabetesDuration != null) {
    form.append('diabetes_duration', String(clinical.diabetesDuration))
  }
  form.append('infection_signs', clinical.infectionSigns || 'none')
  form.append('save_to_history', 'true')

  // ML inference can cold-start on the hosted model, so allow plenty of time.
  const { data } = await api.post('/predictions/analyze', form, { timeout: 180000, signal, onUploadProgress })
  forget('history:')
  return data
}

export function getScan(id) {
  return cached(`scan:${id}`, SCAN_TTL, async () => (await api.get(`/predictions/${encodeURIComponent(id)}`)).data)
}

export function getHistory({ limit = 20, offset = 0 } = {}) {
  return cached(`history:${auth.currentUser?.uid}:${limit}:${offset}`, HISTORY_TTL, async () => {
    const { data } = await api.get('/predictions/history', { params: { limit, offset } })
    return { items: data?.predictions || [], total: data?.total ?? 0 }
  })
}

export async function downloadScanReport(historyId) {
  const res = await api.get(`/reports/export-pdf/${historyId}`, { responseType: 'blob', timeout: 60000 })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = `ulcertrace-scan-${historyId}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ── Feedback (continuous learning) ───────────────────────────────────────────

export async function getScanFeedback(historyId) {
  const { data } = await api.get(`/feedback/${historyId}`)
  return data
}

export async function submitScanFeedback(payload) {
  const { data } = await api.post('/feedback', payload)
  return data
}

// ── Contact ──────────────────────────────────────────────────────────────────

export async function sendContactMessage(payload) {
  const { data } = await api.post('/contact', payload)
  return data
}

// ── Assistant & health check ─────────────────────────────────────────────────

export async function sendChatMessage(message, context) {
  const { data } = await api.post('/chat/message', { message, context })
  return data
}

export async function assessHealth({ age, bmi, bloodSugar, diabetesDuration }) {
  const { data } = await api.post('/health-metrics/assess', {
    age: Number(age),
    bmi: Number(bmi),
    blood_sugar: Number(bloodSugar),
    diabetes_duration: diabetesDuration === '' || diabetesDuration == null ? null : Number(diabetesDuration),
  })
  return data
}

export default api
