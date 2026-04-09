# CarbonXchange

AI-Powered Carbon Credit Verification Platform.

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                   React Frontend                      │
│   Project Form → API Call → Report Dashboard          │
└──────────────┬───────────────────────────────────────┘
               │ /api/verify (POST)
┌──────────────▼───────────────────────────────────────┐
│                  FastAPI Backend                       │
│                                                       │
│  ┌─────────────┐ ┌──────────────┐ ┌───────────────┐ │
│  │ Layer 1      │ │ Layer 2      │ │ Layer 3       │ │
│  │ Registry     │ │ Document     │ │ News &        │ │
│  │ Check        │ │ Intelligence │ │ Controversy   │ │
│  │ (Verra, GS,  │ │ (NLP/       │ │ Scan          │ │
│  │  ACR)        │ │  Greenwash)  │ │ (Web Search)  │ │
│  └──────┬───────┘ └──────┬───────┘ └──────┬────────┘ │
│  ┌──────┴───────┐        │                │          │
│  │ Layer 4      │        │                │          │
│  │ Geospatial   │        │                │          │
│  │ (OpenStreet  │        │                │          │
│  │  Map)        │        │                │          │
│  └──────┬───────┘        │                │          │
│         └────────────────┼────────────────┘          │
│                    ┌─────▼──────┐                     │
│                    │ Scoring    │ ◄── NDVI Data       │
│                    │ Engine     │     (optional)       │
│                    └─────┬──────┘                     │
│                          │                            │
│                    Credibility Report                  │
│                    Score: 0-100                        │
│                    Verdict + Red Flags                 │
└──────────────────────────────────────────────────────┘
```

## Quick Start

### Backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

API runs at http://localhost:8000. Docs at http://localhost:8000/docs.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

UI runs at http://localhost:5173.

### Docker

```bash
docker compose up --build
```

Full app at http://localhost:8000.

## API

### POST /api/verify

```json
{
  "project_name": "Kariba REDD+ Project",
  "registry_id": "VCS-902",
  "developer": "Carbon Green Investments",
  "project_type": "REDD+",
  "claimed_credits": 3500000,
  "latitude": -16.75,
  "longitude": 28.85,
  "country": "Zimbabwe",
  "methodology": "VM0009",
  "document_text": "...",
  "ndvi_data": null
}
```

Returns a `CredibilityReport` with score (0-100), verdict, red flags, and per-layer results.

### POST /api/upload-document

Upload PDF, DOCX, or TXT to extract text for Layer 2 analysis.

## Analysis Layers

| Layer | Source | Checks |
|-------|--------|--------|
| 1 — Registry | Verra, Gold Standard, ACR | Registration, credit volume, retirement, double-counting |
| 2 — Document | NLP analysis | Greenwashing language, calculation consistency, contradictions |
| 3 — News | DuckDuckGo, Google News RSS | Fraud allegations, legal disputes, regulatory actions |
| 4 — Geospatial | OpenStreetMap Overpass API | Land use match, country verification, incompatible features |
| NDVI (optional) | Google Earth Engine backend | Vegetation trends, anomaly detection |

## Scoring

Weighted average across layers (30% registry, 25% document, 25% news, 20% geospatial). Critical findings (retired credits, fraud, ocean coordinates) force score cap at 45.

| Score | Verdict |
|-------|---------|
| 70-100 | Verified |
| 40-69 | Suspicious |
| 0-39 | Likely Fraudulent |
