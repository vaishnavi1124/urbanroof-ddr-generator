# UrbanRoof — DDR Report Generation System
**AI Generalist Assignment | Applied AI Builder**

---

## What This Is

An end-to-end AI system that:
1. Accepts **any** property Inspection Report PDF + Thermal Images Report PDF
2. **Python backend** (FastAPI) extracts all text AND page renders from both PDFs using PyMuPDF
3. Sends everything to **Google Gemini 2.5 Flash** which cross-references both documents visually
4. Returns a structured **Detailed Diagnostic Report (DDR)** with 7 required sections
5. **React frontend** displays the DDR with contextual images placed next to each area's findings

> The sample PDFs (Sample_Report.pdf, Thermal_Images.pdf) are reference data only.
> The system generalizes to any similar inspection + thermal report.

---

## Architecture

```
React Frontend (Vite, port 5173)
      |
      |  POST /api/generate-ddr  (multipart: 2 PDFs)
      v
FastAPI Backend (Python, port 8000)
      |
      |-- PyMuPDF: extract text per page
      |-- PyMuPDF: render all pages as PNG screenshots (0.75x matrix, ~56 DPI)
      |-- NOTE: embedded image extraction is DISABLED (skip_embedded=True)
      |-- Serve rendered page images as static files (/images/...)
      |
      v
Google Gemini 2.5 Flash API
      |-- Receives: full text from both PDFs
      |-- Receives: rendered page images (visual context)
      |-- Inspection report: first 10 rendered pages sent
      |-- Thermal report: ALL rendered pages sent
      |-- response_mime_type="application/json" (guaranteed valid JSON)
      v
Returns DDR JSON + image URL map to React
```

---

## Setup & Run

### 1. Backend (Python)

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Set your Gemini API key
# 1. Copy .env.example to .env
cp .env.example .env

# 2. Open .env and paste your Gemini API key:
#    GEMINI_API_KEY=your_key_here

# Start the server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend: http://localhost:8000
API docs: http://localhost:8000/docs

> ⚠️ The server will refuse to start if `GEMINI_API_KEY` is missing from `.env`.

### 2. Frontend (React)

```bash
cd frontend

npm install
npm run dev
```

Frontend: http://localhost:5173

---

## How to Use

1. Open http://localhost:5173
2. Upload **Inspection Report PDF** (drag & drop or browse)
3. Upload **Thermal Images PDF** (drag & drop or browse)
4. Click **Execute Diagnostics**
5. Wait ~60-120 seconds (Gemini analyzes both documents with images)
6. View the DDR across 5 tabs:
   - **Overview** — Issue table, root causes, missing info
   - **Diagnostics** — Per room: findings + thermal data + contextual images
   - **Thermals** — All thermal camera pages
   - **Protocols** — Severity assessment + prioritized recommendations
   - **Audit Log** — WC and External Wall checklist findings

---

## DDR Output (7 Required Sections per Assignment)

| # | Section | Description |
|---|---------|-------------|
| 1 | Property Issue Summary | Table: impacted area, source, severity |
| 2 | Area-wise Observations | Per room: negative side, positive side, thermal data + images |
| 3 | Probable Root Causes | Affected areas + plain English explanation |
| 4 | Severity Assessment | Overall + per-issue breakdown with reasoning |
| 5 | Recommended Actions | Immediate / Short-term / Long-term with details |
| 6 | Additional Notes | Conflicts between documents flagged here |
| 7 | Missing/Unclear Info | Explicitly labeled "Not Available" |

---

## Project Structure

```
ddr-project/
├── backend/
│   ├── main.py              <- FastAPI app (PDF extraction + Gemini API call)
│   ├── requirements.txt     <- Python dependencies
│   ├── .env                 <- Your Gemini API key (not committed to git)
│   ├── .env.example         <- Template — copy this to .env
│   ├── uploads/             <- Temp PDF storage (auto-deleted after processing)
│   └── extracted/           <- Rendered page images served as /images/*
└── frontend/
    ├── src/
    │   ├── App.jsx          <- Full React app (DDR viewer, 5 tabs, images)
    │   ├── main.jsx         <- Entry point
    │   └── index.css        <- Global styles
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## Key Technical Decisions

| Decision | Reason |
|----------|--------|
| **Google Gemini 2.5 Flash** | Replaced GPT-4o — handles large multimodal payloads with long context window |
| **PyMuPDF page rendering at 0.75x** | Reduced from 1.5x to lower vision token weight and avoid context overflows |
| **Embedded image extraction disabled** | `skip_embedded=True` on both PDFs — page renders already contain all visual info |
| **First 10 inspection pages only** | Covers all areas + summary table without overloading the context window |
| **All thermal pages sent** | Gemini can match temperature anomalies to inspection observations across all scans |
| **Temperature 0.4** | Slightly higher than default to reduce repetition loops in long JSON output |
| **`response_mime_type="application/json"`** | Gemini native JSON mode — guarantees parseable output, no markdown fences |
| **API key via `.env` file** | Uses `python-dotenv`; key loaded before anything else at server startup |
| **Session UUID storage** | Each upload isolated, images served statically to React |
| **Generalizable system prompt** | Rules-based, works on any similar inspection + thermal PDF |

---

## Limitations & Improvements

**Limitations:**
- Processing: 60-120 seconds (Gemini analyzing many images)
- No persistent storage (sessions lost on restart)
- Gemini context window: very large inspection reports may still hit token limits

**Improvements I would make:**
- WebSocket for real-time progress streaming
- PostgreSQL for report history
- PDF export of the final DDR (WeasyPrint or reportlab)
- Batch processing for multiple flats
- Fine-tune on more diverse inspection datasets
- Adaptive page sampling: send more pages for small reports, fewer for large ones
