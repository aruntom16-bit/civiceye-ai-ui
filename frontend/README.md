# CivicEye AI — Frontend (React + HTML + Normal CSS)

Clean, responsive web frontend built with **React**, **Vite**, **HTML**, and **plain CSS** (no Tailwind or heavy UI frameworks), wired directly to the FastAPI backend (`/api/v1`).

## Run Locally

1. Start the FastAPI backend on port `8000`:
   ```powershell
   uvicorn app.main:app --reload --port 8000
   ```

2. Install dependencies & start the Vite dev server on port `5173`:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Vite proxies `/api`, `/media`, and `/health` to `http://127.0.0.1:8000` automatically. For separate deployments, copy `.env.example` to `.env` and set `VITE_API_ORIGIN`.

## Pages Included

- `/` & `/map` — Public Landing, Tracking Code Search & Interactive Leaflet City Map (+ Heatmap toggle)
- `/login` & `/register` — Auth with quick-fill seeded demo accounts
- `/report` — 4-modality issue reporter (Photo, Video, Voice Recorder, Text), GPS map pin picker & live AI pipeline stage tracker
- `/my-reports` — Paginated citizen complaint history
- `/complaints/:id` & `/track/:code` — YOLO annotated viewer (`Original / AI Annotated / Before-After`), Multimodal Fusion breakdown, Explainable 0–100 Severity gauge & Reopen workflow
- `/staff/tasks` — Field staff SLA-sorted queue & Before/After YOLO AI resolution verifier
- `/admin/complaints` — Admin operations queue with KPIs, filters, sorting & slide-over Assignment drawer
- `/admin/analytics` — Summary KPIs, 14-day daily volume area chart, Category donut, Department & Priority breakdowns, AI engine health & CSV export
- `/admin/departments` — Department CRUD & field staff directory
