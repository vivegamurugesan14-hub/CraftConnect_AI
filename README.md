# CraftConnect AI

**AI-Powered Sustainable Corporate Gifting and Intelligent Procurement Platform**

CraftConnect AI connects corporate buyers with verified artisans, eco-friendly manufacturers, sustainable lifestyle brands, organic producers, and sustainable packaging makers through an end-to-end B2B procurement workflow.

---

## Key Capabilities

- **3 Role-Based Portals:** Corporate Customer (`customer`), Supplier/Manufacturer (`supplier`), and Platform Admin (`admin`) secured with bcrypt + HttpOnly JWT cookies + RBAC + company tenant isolation.
- **Bilingual Experience (English & Tamil):** Full UI localization, Tamil & English natural-language requirements, and multilingual semantic product discovery.
- **Gemini AI Requirement & Hamper Engine:** Server-side `@google/genai` integration with Zod schema validation, prompt-injection boundaries, and strict backend validation of real MongoDB product IDs, prices, MOQ, stock, and capacity.
- **Multilingual E5 Semantic Search:** Supports `intfloat/multilingual-e5-small` via FastAPI ML service with automatic deterministic bilingual fallback when offline.
- **Private RFQs & Transparent Supplier Ranking:** Weighted scoring algorithm (Quality 30%, Price 25%, Capacity 20%, Delivery 15%, Sustainability 10% — admin-configurable) with mandatory eligibility gates and explainable breakdowns.
- **Full Procurement Execution:** Consolidated PDFKit quotations, optional multi-user company threshold approvals, atomic monthly supplier capacity reservation, pre-production sample approvals, collaborative fulfillment, quality inspections, hamper assembly, failure recovery & alternative supplier replacement, simulated payments, real-time Socket.IO notifications, and Recharts analytics.
- **ML Architecture (`ml-service/`):** FastAPI service with `multilingual-e5-small`, XGBoost delivery risk prediction, and Isolation Forest quotation anomaly detection (with honest untrained fallback labeling until sufficient real transaction data exists).

---

## Project Structure

- `backend/` — Node.js + Express modular monolith, 20+ Mongoose models, REST APIs, Socket.IO, PDFKit, Jest + Supertest suites.
- `frontend/` — React + Vite + Tailwind CSS + Recharts + React Hook Form + Zod + Vitest.
- `ml-service/` — Python FastAPI AI/ML microservice and training scripts.
- `PROJECT_ARCHITECTURE.md` — System, database, AI/ML, and security architecture.
- `API_DOCUMENTATION.md` — Complete REST endpoint reference.
- `PROJECT_STATUS.md` — Phase completion and verification checklist.

---

## Setup & Installation

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Configure MONGODB_URI (or set USE_IN_MEMORY_DB_FALLBACK=true for local dev), JWT_SECRET, GEMINI_API_KEY, GEMINI_MODEL
npm install
```

Seed demonstration data (development only):
```bash
npm run seed
```
Demo accounts created by `npm run seed`:
- **Admin:** `admin@demo.craftconnect.ai` / `DemoAdmin#2026` (or `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` from `.env`)
- **Corporate Buyer:** `procurement@demo.greenhorizon.in` / `DemoBuyer#2026`
- **Demo Suppliers:** `kaveri@demo.craftconnect.ai`, `punareco@demo.craftconnect.ai`, `vanaliving@demo.craftconnect.ai`, `nilgiri@demo.craftconnect.ai`, `jutecraft@demo.craftconnect.ai` / `DemoSupplier#2026`

Start backend:
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### 3. Optional Python ML Service
```bash
cd ml-service
cp .env.example .env
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Training scripts (require real historical MongoDB transaction volume):
```bash
python training/train_delivery_risk.py
python training/train_anomaly_detector.py
```

---

## Running Tests

### Backend Tests (Jest + Supertest + MongoMemoryServer)
```bash
cd backend
npm test
```

### Frontend Tests & Production Build (Vitest + Vite)
```bash
cd frontend
npm test
npm run build
```

---

## Deployment

- **Frontend (Vercel):** Import `frontend/` as the project root, run `npm run build`, and publish `dist/`. Set `VITE_API_URL` to the Render backend origin (without `/api`); optionally set `VITE_SOCKET_URL` to the same origin. `frontend/vercel.json` provides the SPA rewrite.
- **Backend and ML service (Render):** Use the root `render.yaml` Blueprint. The Node service uses `backend/`, `npm ci`, and `npm start`; the Python ML service uses `ml-service/`. Configure `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), `CLIENT_URL`, `CORS_ORIGIN` (the exact Vercel origin, no trailing slash), `GEMINI_API_KEY`, `CLOUDINARY_*`, and `ML_SERVICE_URL` (the ML service URL). Render supplies `PORT`. Production startup fails closed if MongoDB, JWT, CORS, Gemini, or Cloudinary configuration is missing.
- **Authentication:** Production cookies remain HttpOnly, Secure, and SameSite=None for the cross-site Vercel/Render setup. The frontend API client sends credentials. Set `CLIENT_URL` and `CORS_ORIGIN` to the deployed Vercel origin.
- **Environment files:** Keep real values in provider environment settings or ignored local `.env` files. Commit only the `.env.example` templates. Production does not run demo seeding; use an existing production admin account.

---

## Known Limitations & Production Readiness Notes

- **External Credentials:** Live Gemini AI calls require `GEMINI_API_KEY` (`GEMINI_MODEL=gemini-2.5-flash`). Without it, the backend uses visibly labeled deterministic fallbacks for parsing and hamper composition. Similarly, Cloudinary uploads fall back to local `/uploads` when credentials are omitted.
- **ML Models:** XGBoost delivery risk and Isolation Forest anomaly models require real historical order/quotation volume (`>= 50` / `>= 40` rows) before producing trained artifacts; until trained, predictions explicitly report fallback/untrained status.
- **Payments:** Currently implements a clearly marked simulated corporate payment workflow (`isSimulated: true`); no real card or bank credentials are collected.
- **Production Checklist:** Before production launch, provision managed MongoDB Atlas backups, configure HTTPS `COOKIE_SECURE=true`, run external penetration/load testing, and attach centralized log monitoring.
