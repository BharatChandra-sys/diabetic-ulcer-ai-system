// Dev-only preview with a fake signed-in user and sample data: `npm run dev:mock`.
// Lets you see and screenshot every page without Firebase or the backend.
// Append ?empty=1 to a URL to preview first-run (no scans) states.
import { defineConfig, mergeConfig } from 'vite'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import base from './vite.config.js'

process.env.VITE_API_BASE_URL = '/mock-api'
const here = path.dirname(fileURLToPath(import.meta.url))
const mockAuth = path.resolve(here, 'src/dev/MockAuthContext.jsx')
const imgDir = path.resolve(here, '../datasets/images/test')

const IMAGES = ['14.jpg', '1.jpg', '10.jpg', '12.jpg', '13.jpg', '11.jpg', '15.jpg', '0.jpg']
const LEVELS = [
  ['Moderate', 31, 'ulcer', 0.86, 'Moderate'], ['Low', 14, 'ulcer', 0.71, 'Mild'], ['Low', 11, 'normal', 0.18, 'None'],
  ['High', 52, 'ulcer', 0.93, 'Severe'], ['High', 47, 'ulcer', 0.9, 'Moderate'], ['Moderate', 28, 'ulcer', 0.8, 'Moderate'],
  ['Very High', 74, 'ulcer', 0.97, 'Severe'], ['High', 58, 'ulcer', 0.95, 'Severe'],
]
const RECS = {
  Low: ['Continue routine foot care and hygiene', 'Annual diabetic foot screening recommended'],
  Moderate: ['Increase foot monitoring frequency', 'Schedule follow-up in 3–6 months', 'Review blood sugar management with physician'],
  High: ['Intensive wound care protocol recommended', 'Monthly professional foot assessments', 'Consider specialist referral (podiatrist/wound care)'],
  'Very High': ['Urgent referral to a diabetic foot specialist', 'Daily wound inspection and dressing changes', 'Offload pressure from the affected area'],
}

function scans() {
  const now = Date.now()
  return LEVELS.map(([level, score, pred, conf, sev], i) => ({
    id: 100 - i,
    prediction: pred,
    confidence: conf,
    risk_level: level,
    risk_score: score,
    severity: sev,
    image_url: `/uploads/${IMAGES[i]}`,
    created_at: new Date(now - (i * 9 + 2) * 86400000 - i * 3600000).toISOString().replace('Z', ''),
  }))
}

function detail(id) {
  const s = scans().find((x) => String(x.id) === String(id)) || scans()[0]
  return {
    ...s,
    analyzed_at: s.created_at,
    affected_area: null,
    heatmap_url: null,
    explanation_text: s.prediction === 'normal'
      ? `No ulcer or wound was found in this photo (${Math.round((1 - s.confidence) * 100)}% model confidence). Risk score ${s.risk_score}/100 (${s.risk_level}).`
      : `The photo shows signs of a diabetic foot ulcer (${Math.round(s.confidence * 100)}% model confidence). Risk score ${s.risk_score}/100 (${s.risk_level}). Biggest contributors: photo analysis (+${Math.round(s.confidence * 40)}), years with diabetes (+10), bmi (+7).`,
    recommendations: RECS[s.risk_level] || RECS.Low,
    risk_breakdown: { 'Photo analysis': Math.round(s.confidence * 400) / 10, Age: 5, BMI: 7, 'Years with diabetes': 10, 'Infection signs': 0 },
    saved_to_history: true,
    history_id: s.id,
  }
}

function send(res, body, status = 200) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

function readBody(req) {
  return new Promise((resolve) => {
    let b = ''
    req.on('data', (c) => (b += c))
    req.on('end', () => { try { resolve(JSON.parse(b || '{}')) } catch { resolve({}) } })
  })
}

const mockApi = {
  name: 'ulcertrace-mock-api',
  configureServer(server) {
    server.middlewares.use('/mock-api', async (req, res) => {
      const url = new URL(req.url, 'http://x')
      const empty = (req.headers.referer || '').includes('empty=1')
      const p = url.pathname
      await new Promise((r) => setTimeout(r, 350))           // feel real network latency

      if (p.startsWith('/uploads/')) {
        const f = path.join(imgDir, decodeURIComponent(p.slice('/uploads/'.length)))
        if (!fs.existsSync(f)) return send(res, { detail: 'not found' }, 404)
        res.setHeader('Content-Type', 'image/jpeg')
        return fs.createReadStream(f).pipe(res)
      }
      if (p === '/predictions/history') {
        const all = empty ? [] : scans()
        const limit = +url.searchParams.get('limit') || 20, offset = +url.searchParams.get('offset') || 0
        return send(res, { predictions: all.slice(offset, offset + limit), total: all.length, limit, offset })
      }
      if (p === '/predictions/analyze') {
        await new Promise((r) => setTimeout(r, 2500))
        return send(res, detail(100))
      }
      if (p.startsWith('/predictions/')) return send(res, detail(p.split('/').pop()))
      if (p.startsWith('/feedback')) {
        if (req.method === 'POST') {
          const b = await readBody(req)
          return send(res, { prediction_id: b.prediction_id, is_correct: b.is_correct, user_label: b.user_label, clinician_confirmed: b.clinician_confirmed, consent_to_train: b.consent_to_train, review_status: 'pending' })
        }
        return send(res, null)
      }
      if (p === '/health-metrics/assess') {
        const b = await readBody(req)
        const score = Math.min(95, Math.round((b.age > 60 ? 25 : 10) + (b.bmi > 30 ? 25 : 8) + (b.blood_sugar > 180 ? 30 : 10) + (b.diabetes_duration > 10 ? 10 : 4)))
        const level = score < 30 ? 'Low Risk' : score < 60 ? 'Moderate Risk' : 'High Risk'
        return send(res, {
          risk_score: score, risk_level: level,
          recommendations: ['Check your feet every day, including between the toes', 'Aim for a fasting blood sugar under 130 mg/dL', 'Wear well-fitting shoes and never walk barefoot'],
          details: { bmi_category: b.bmi >= 30 ? 'Obese' : b.bmi >= 25 ? 'Overweight' : 'Normal', sugar_level: b.blood_sugar >= 126 ? 'High' : 'Normal', age_group: b.age > 60 ? 'Senior' : 'Adult', bmi_value: String(b.bmi), blood_sugar_value: `${b.blood_sugar} mg/dL` },
          explanation: `Your overall foot-ulcer risk is ${level.toLowerCase()} based on your age, BMI and blood sugar.`,
        })
      }
      if (p === '/chat/message') {
        const b = await readBody(req)
        return send(res, {
          response: `Here’s some general guidance about “${b.message}”.\n\n• Check your feet daily for cuts, blisters or colour changes\n• Keep feet clean and dry, especially between the toes\n• Contact your care team if a sore isn’t healing within a few days`,
          suggestions: ['When should I see a doctor?', 'How do I choose good shoes?'],
        })
      }
      return send(res, { detail: 'mock: not implemented' }, 404)
    })
  },
}

export default mergeConfig(base, defineConfig({
  plugins: [
    {
      name: 'ulcertrace-mock-auth',
      enforce: 'pre',
      resolveId(source) {
        if (/contexts\/AuthContext(\.jsx)?$/.test(source)) return mockAuth
      },
    },
    mockApi,
  ],
}))
