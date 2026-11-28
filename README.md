<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="frontend/public/logo-dark.png" />
  <img src="frontend/public/logo.png" alt="UlcerTrace" width="360" />
</picture>

### AI screening and tracking for diabetic foot ulcers

Take a photo of a foot, get an instant risk assessment, see exactly where the AI looked, and track changes over time.

[![React](https://img.shields.io/badge/React-19-0a7d77?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-backend-0a7d77?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PyTorch](https://img.shields.io/badge/PyTorch-models-0a7d77?style=flat-square&logo=pytorch&logoColor=white)](https://pytorch.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth-0b2333?style=flat-square&logo=firebase&logoColor=white)](https://firebase.google.com/docs/auth)
[![Hugging Face](https://img.shields.io/badge/Inference-HF%20Spaces-0b2333?style=flat-square&logo=huggingface&logoColor=white)](huggingface-ml-service/)
[![License](https://img.shields.io/badge/License-MIT-0b2333?style=flat-square)](License)

</div>

---

## Why UlcerTrace

Diabetic foot ulcers affect millions of people every year and are a leading cause of lower-limb amputation. Most are preventable when caught early, but early signs are easy to miss, and most AI tools behave as black boxes that patients and clinicians can't trust.

UlcerTrace is a mobile-first web app that makes regular foot checks quick and understandable:

- **Scan** a photo with your phone camera or upload one.
- **Understand** the result: a risk level, a 0–100 risk score, and a Grad-CAM heatmap showing which part of the image drove the decision.
- **Act**: clear next steps for each risk level, plus a care assistant for follow-up questions.
- **Track**: every scan is saved to your account, with a risk trend chart and downloadable PDF reports to share with your care team.

> **Medical disclaimer:** UlcerTrace is a screening aid for education and research. It does not diagnose and does not replace a doctor or foot-care specialist.

---

## Features

| | |
|---|---|
| 📷 **Foot scan** | Camera capture or drag-and-drop upload, photo tips, automatic resizing of large phone photos, live progress while the model runs |
| 🧠 **Explainable results** | Risk level and score, model confidence, severity, Grad-CAM heatmap toggle, a plain-language explanation, a point-by-point breakdown of the risk score, and next steps |
| 📈 **Dashboard & history** | Latest status, scan stats, an interactive risk-over-time chart, filter by risk level, history grouped by month |
| ❤️ **Health check** | Risk estimate from age, BMI, blood sugar and diabetes duration, with a built-in BMI calculator |
| 💬 **Care assistant** | Foot-care Q&A with suggested follow-ups; opens pre-filled from a scan result |
| 📄 **Reports** | One-click PDF export of saved scans; share a result summary via the native share sheet |
| 🔐 **Accounts** | Firebase Authentication (email/password and Google), password reset by email |
| 📱 **Built for phones** | Native-style header with back buttons, bottom tab bar, safe-area support, 16px inputs (no iOS zoom), installable as a home-screen app |
| 🌗 **Light & dark** | Follows the system theme, or pick one in Settings |

---

## How it works

```
 ┌──────────────────────────────┐  sign in  ┌──────────────────────┐
 │  UlcerTrace web app (React)  │─────────▶│  Firebase Auth        │
 │  Vercel · mobile + desktop   │◀─────────│  email · Google       │
 └──────────────┬───────────────┘  ID token └──────────────────────┘
                │ HTTPS + Bearer <Firebase ID token>
 ┌──────────────▼───────────────────────────────────────────────┐
 │  FastAPI backend (Render / Cloud Run)                        │
 │  verifies token · /predictions · /health-metrics · /chat     │
 │  /reports (PDF) · risk scoring · recommendations             │
 └──────┬──────────────────────────────┬────────────────────────┘
        │                              │
 ┌──────▼────────┐        ┌────────────▼──────────────────────────┐
 │ PostgreSQL /  │        │ ML inference                          │
 │ SQLite        │        │ • Hugging Face Space (HUGGINGFACE_ML_URL)
 │ scan history  │        │ • or local PyTorch (CNN + Grad-CAM)   │
 └───────────────┘        └───────────────────────────────────────┘
```

1. The user signs in with Firebase in the browser. Every API call carries the Firebase ID token, which the backend verifies with the Firebase Admin SDK.
2. `POST /predictions/analyze` receives the photo and optional health details, runs the model (remote Hugging Face Space if `HUGGINGFACE_ML_URL` is set, otherwise local PyTorch), computes the risk score and recommendations, and saves the result to the user's history.
3. The app renders the result with the Grad-CAM overlay, and the dashboard plots the trend across saved scans.

### Risk levels

| Risk score | Level | What the app tells the user |
|:---:|---|---|
| < 20 | Low | Keep up daily foot checks and routine care |
| 20–39 | Moderate | Book a check-up with your care team soon |
| 40–69 | High | Contact your doctor or foot specialist promptly |
| ≥ 70 | Very high | Seek care today; emergency care for fever, spreading redness or severe pain |

---

## Quick start

**Requirements:** Python 3.11, Node 20+, a Firebase project with Email/Password (and optionally Google) sign-in enabled.

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows  (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API: http://localhost:8000 · Interactive docs: http://localhost:8000/docs

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173

### 3. Environment variables

**`frontend/.env`**

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

**`backend/.env`** (see `.env.template` for the full list)

```env
DATABASE_URL=sqlite:///./medvision.db           # or a PostgreSQL URL
FIREBASE_PROJECT_ID=your-project
FIREBASE_SERVICE_ACCOUNT_PATH=path/to/service-account.json   # or FIREBASE_SERVICE_ACCOUNT_JSON
HUGGINGFACE_ML_URL=https://your-space.hf.space  # optional: use remote inference
ENVIRONMENT=development
```

> Never commit `.env` files or Firebase service-account JSON. Add your deployed domain under Firebase Console → Authentication → Settings → Authorized domains.

---

## API used by the app

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/predictions/analyze` | Analyse a foot photo (+ optional age, BMI, diabetes duration, infection signs) and save to history |
| `GET` | `/predictions/{id}` | Fetch a scan result |
| `GET` | `/predictions/history?limit=&offset=` | Paginated scan history for the signed-in user |
| `GET` | `/reports/export-pdf/{id}` | PDF report for a saved scan |
| `POST` | `/health-metrics/assess` | Risk estimate from age, BMI, blood sugar, diabetes duration |
| `POST` | `/chat/message` | Care assistant reply and suggested follow-ups |
| `GET` | `/health` | Service health check |

Full reference: [API_DOCUMENTATION.md](API_DOCUMENTATION.md) or `/docs` on a running backend.

---

## Models & explainability

- **Classifier:** a CNN that labels a foot photo as ulcer / normal, run inside the backend ([`backend/app/ml/`](backend/app/ml/), weights in `backend/models/`). A 3-class model (healthy / diabetic ulcer / other wound, [`backend/app/ml/ulcertrace_v2.py`](backend/app/ml/ulcertrace_v2.py)) is used automatically when `backend/models/ulcertrace_v2.pt` is present.
- **Grad-CAM:** heatmap of the image regions that influenced the prediction most, overlaid on the photo. It shows where the model looked; it does not measure wound size or depth.
- **Risk score (0–100):** a transparent sum of points ([`backend/app/services/risk.py`](backend/app/services/risk.py)): photo analysis 0–40 (model probability of an ulcer or wound), age 0–10, BMI 0–10, years with diabetes 0–15, infection signs 0–15. When the photo shows no wound, the scan result is capped at Low. The app shows each user exactly what their score is made of.
- **Explanation:** every result includes a plain-language summary, for example:

> *"The photo shows signs of a diabetic foot ulcer (97% model confidence). Risk score 72/100 (Very High). Biggest contributors: photo analysis (+39), years with diabetes (+15), infection signs (+10)."*

The app does not report an "affected area" percentage: the models don't measure it.

**Smoke test.** `python scripts/real_image_test.py` runs five ulcer images from `datasets/` through the live API; all five were classified as ulcer with Grad-CAM generated. Five positive images can show the pipeline works end to end, but they say nothing about accuracy. Use a held-out test set with both classes for that (see [`mlops/`](mlops/)).

---

## Project structure

```
diabetic-ulcer-ai-system/
├── frontend/                    UlcerTrace web app (React 19 + Vite + Tailwind)
│   ├── public/                  Logo, icons, web manifest
│   └── src/
│       ├── pages/               Dashboard, NewScan, ScanResults, History, HealthCheck,
│       │                        Assistant, Settings, Login, Signup, Forgot/ResetPassword
│       ├── components/          App shell (sidebar, top bar, tab bar), charts, UI kit
│       ├── contexts/            Auth (Firebase), theme, toasts
│       ├── lib/                 Risk levels, formatting, image prep, profile storage
│       ├── services/api.js      Axios client (attaches Firebase ID token)
│       └── firebase.js          Firebase Auth setup
│
├── backend/app/                 FastAPI service
│   ├── routes/                  analyze, predictions_history, health_metrics, chat, reports…
│   ├── auth/                    Firebase token verification
│   ├── services/                Local + remote inference, PDF, reports
│   ├── ml/  explainability/     Models, Grad-CAM
│   └── main.py
│
├── huggingface-ml-service/      Remote inference service (Hugging Face Spaces)
├── model_weights/               Trained model weights
├── mlops/  notebooks/           Training and experiments
├── datasets/                    Sample images
└── scripts/                     End-to-end and image tests
```

---

## Brand

| | Colour | Used for |
|---|---|---|
| ![](https://img.shields.io/badge/-%20%20%20%20-0b2333?style=flat-square) | Navy `#0B2333` | Text, sidebar callouts, auth panel |
| ![](https://img.shields.io/badge/-%20%20%20%20-0a7d77?style=flat-square) | Teal `#0A7D77` (logo `#0A857F`) | Primary actions, low-risk states, charts |
| ![](https://img.shields.io/badge/-%20%20%20%20-cff0ea?style=flat-square) | Mint `#CFF0EA` | Highlights, soft backgrounds |

Type: **Outfit** for headings, **Inter** for body text. Logo files: `frontend/public/logo.png`, `logo-dark.png` (for dark backgrounds), `mark.png` (icon only).

---

## Deployment

- **Frontend:** Vercel (`frontend/vercel.json` handles SPA routing). Set the `VITE_*` variables in the project settings.
- **Backend:** Render ([`render.yaml`](render.yaml)) or Google Cloud Run ([`Dockerfile.cloudrun`](Dockerfile.cloudrun)).
- **ML inference:** Hugging Face Spaces ([`huggingface-ml-service/`](huggingface-ml-service/)), enabled with `HUGGINGFACE_ML_URL`.

Step-by-step guides: [DEPLOY.md](DEPLOY.md) · [HYBRID_DEPLOYMENT_GUIDE.md](HYBRID_DEPLOYMENT_GUIDE.md) · [CLOUD_RUN_DEPLOYMENT.md](CLOUD_RUN_DEPLOYMENT.md)

---

## License

MIT — see [License](License). Built for education and research.

<div align="center">
<br/>
<img src="frontend/public/mark.png" alt="" width="40" />
<br/>
<sub>UlcerTrace · spot foot problems early, track healing clearly</sub>
</div>
