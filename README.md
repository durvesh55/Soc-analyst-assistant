# AI SOC Analyst Assistant

AI-powered Security Operations Center platform with MongoDB, FastAPI backend, and React frontend.

---

## Prerequisites

| Tool | Version | Download |
|---|---|---|
| Python | 3.10+ | https://python.org |
| Node.js | 18+ | https://nodejs.org |
| MongoDB | 6+ | https://mongodb.com/try/download/community |
| MongoDB Compass | Any | https://mongodb.com/try/download/compass |

---

## Quick Start

### Step 1 — Set your API key

Open `backend/.env` and replace the placeholder:

```
ANTHROPIC_API_KEY=sk-ant-...your-key-here...
```

Get a key at https://console.anthropic.com

### Step 2 — Make sure MongoDB is running

Open **MongoDB Compass** and connect to `mongodb://localhost:27017`  
The database `soc_analyst` is created automatically on first run.

### Step 3 — Start the app

**Windows:**
```
Double-click  start.bat
```

**Mac / Linux:**
```bash
chmod +x start.sh
./start.sh
```

### Step 4 — Open the app

| | URL |
|---|---|
| **App** | http://localhost:3000 |
| **API** | http://localhost:8000 |
| **Swagger** | http://localhost:8000/api/docs |

Register an account on the login page. Choose **admin** for full access.

---

## Manual Start (if scripts don't work)

**Terminal 1 — Backend:**
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm install
npm run dev
```

---

## MongoDB Compass — Viewing Your Data

Connect Compass to: `mongodb://localhost:27017`

Collections created automatically:
- `soc_analyst.users` — User accounts
- `soc_analyst.alerts` — Security alerts with MITRE mappings & AI analysis
- `soc_analyst.cases` — Investigation cases with timelines
- `soc_analyst.notes` — Investigation notes per case
- `soc_analyst.reports` — Generated report metadata
- `soc_analyst.audit_logs` — Full audit trail

---

## Features

### Alert Management
- Ingest security alerts with severity (Critical / High / Medium / Low)
- Automatic MITRE ATT&CK technique mapping from alert keywords
- Status lifecycle: New → Investigating → Contained → Resolved
- AI-powered threat analysis with one click

### AI Analysis (Claude)
Each alert can be analyzed by Claude AI to produce:
- Threat summary & type classification
- Confidence score
- Immediate actions, containment steps, remediation
- Investigation questions
- IoCs and risk assessment
- False positive likelihood

### Case Management
- Create investigation cases, link alerts
- Automatic timeline tracking for every change
- Typed investigation notes (Observation / Action / Evidence / Recommendation)
- One-click PDF incident report generation

### MITRE ATT&CK
- 12 tactics, 27 techniques mapped automatically
- Keyword-based extraction from alert content
- Kill chain flow visualisation
- Tactic frequency heatmap

### Dashboard
- Real-time KPI cards (critical alerts, open cases, 24h volume)
- 7-day alert trend chart
- Severity distribution pie
- MITRE ATT&CK tactics bar chart
- AI executive threat summary

### PDF Reports
Professional multi-page reports containing:
- Case metadata table
- AI-generated narrative (8 sections)
- Alert table with severity colour coding
- MITRE ATT&CK technique table
- Investigation notes

---

## Project Structure

```
soc-analyst/
├── start.bat              ← Windows launcher
├── start.sh               ← Mac/Linux launcher
│
├── backend/
│   ├── main.py            ← FastAPI app
│   ├── requirements.txt
│   ├── .env               ← Your config (set API key here)
│   └── app/
│       ├── core/          ← config, database, auth
│       ├── models/        ← Pydantic schemas
│       ├── api/           ← Route handlers
│       └── services/      ← MITRE, AI, PDF, audit
│
└── frontend/
    ├── src/App.jsx        ← Full React SPA
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Roles

| Role | Access |
|---|---|
| `admin` | Everything including audit logs and user list |
| `analyst` | Create/edit alerts, cases, notes, generate reports |
| `viewer` | Read-only |

---

## Troubleshooting

**"Cannot connect to MongoDB"**  
→ Open MongoDB Compass and verify it connects to `mongodb://localhost:27017`  
→ Make sure `mongod` service is running

**"AI Analysis failed"**  
→ Check that `ANTHROPIC_API_KEY` is set correctly in `backend/.env`  
→ Restart the backend after editing `.env`

**"Port already in use"**  
→ Backend: change `--port 8000` to another port (also update API URL in `frontend/src/App.jsx` line 6)  
→ Frontend: change `--port 3000` in `frontend/vite.config.js`

**Windows: "pip not found"**  
→ Use `python -m pip install ...` instead  
→ Or reinstall Python and check "Add to PATH"
