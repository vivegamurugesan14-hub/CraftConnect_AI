# CraftConnect AI — Project Architecture

## Overview

**CraftConnect AI** is an AI-powered sustainable corporate gifting and intelligent procurement platform connecting corporate buyers (`customer`), sustainable manufacturers and artisans (`supplier`), and platform administrators (`admin`).

The architecture follows a modular MERN monolith (`backend/` + `frontend/`) paired with an optional FastAPI Python AI/ML microservice (`ml-service/`) for `multilingual-e5-small` embeddings, XGBoost delivery risk prediction, and Isolation Forest quotation anomaly detection, with full deterministic JS fallbacks when external AI/ML credentials or Python runtime are unavailable.

---

## High-Level System Architecture

```
+-------------------------------------------------------------------+
|                     Frontend (React + Vite)                       |
|  Tailwind CSS | Shadcn-style UI | React Router | Axios | Recharts |
|  Portals: Public | Corporate Customer | Supplier | Admin          |
|  Bilingual i18n (English & Tamil) | Socket.IO Client              |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST API + HttpOnly JWT + Socket.IO
+---------------------------------v---------------------------------+
|                   Backend (Node.js + Express)                     |
|  Helmet | CORS | Rate Limiting | Multer | PDFKit | Socket.IO      |
|  Routes -> Validators -> Controllers -> Services -> Mongoose      |
|                                                                   |
|  Core Engines:                                                    |
|  - Gemini AI Service (Requirement Extraction, Hampers, Explain)   |
|  - Product Search & Semantic Embedding Service                    |
|  - Supplier Matching & Weighted Ranking Engine (30/25/20/15/10)   |
|  - Procurement Risk Engine & Capacity Reservation Service         |
|  - Consolidated PDF Quotation & Order Lifecycle State Machine     |
+----------------+---------------------------------+----------------+
                 |                                 |
+----------------v----------------+ +--------------v----------------+
|         MongoDB Atlas           | |   Python FastAPI ML Service   |
|  20 Domain Collections          | |   (Optional / ml-service/)    |
|  Mongoose Schemas + Indexes     | |   - multilingual-e5-small     |
|  Vector / Keyword Fallback      | |   - XGBoost Delivery Risk     |
+---------------------------------+ |   - Isolation Forest Anomaly  |
                                    +-------------------------------+
```

---

## Directory Structure

```
GIFT/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js, cloudinary.js
│   │   ├── models/          # 20 Mongoose schemas & collections
│   │   ├── validators/      # Zod request validators
│   │   ├── middleware/      # auth, role, company isolation, CSRF/origin, rate limit, upload, error
│   │   ├── services/        # Business logic, AI/ML integration, PDF, capacity, risk, state machine
│   │   ├── controllers/     # Thin HTTP handlers delegating to services
│   │   ├── routes/          # Express route definitions
│   │   ├── utils/           # ApiError, asyncHandler, priceCalculator, token, logger
│   │   ├── seed/            # Development-only seed script & initial admin setup
│   │   ├── app.js           # Express app setup
│   │   └── server.js        # HTTP + Socket.IO entrypoint
│   ├── tests/               # Jest + Supertest unit & E2E integration tests (mongodb-memory-server)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/      # common, layout, forms, dashboard, products, hampers, quotations, orders, ai, supplier, admin, notifications
│   │   ├── context/         # AuthContext, LanguageContext (EN/TA)
│   │   ├── hooks/
│   │   ├── layouts/         # PublicLayout, CustomerLayout, SupplierLayout, AdminLayout
│   │   ├── locales/         # en.json, ta.json
│   │   ├── pages/           # public/, auth/, customer/, supplier/, admin/
│   │   ├── routes/          # AppRoutes, ProtectedRoute, RoleBasedRoute
│   │   ├── schemas/         # Zod form schemas
│   │   ├── services/        # Axios instance & domain API clients
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── ml-service/
│   ├── app/
│   │   ├── main.py          # FastAPI server (/health, /embed, /predict-delivery-risk, /detect-anomaly)
│   │   ├── schemas.py
│   │   ├── embeddings.py    # intfloat/multilingual-e5-small wrapper
│   │   ├── delivery_risk.py # XGBoost inference & feature preparation
│   │   └── anomaly.py       # Isolation Forest quotation anomaly inference
│   ├── training/
│   │   ├── train_delivery_risk.py
│   │   ├── train_anomaly_detector.py
│   │   └── schemas.md
│   ├── requirements.txt
│   └── .env.example
├── README.md
├── PROJECT_ARCHITECTURE.md
├── PROJECT_STATUS.md
└── API_DOCUMENTATION.md
```

---

## Database Schema Architecture (20 Collections)

1. `users`: Authentication credentials (bcrypt hash), role (`customer`, `supplier`, `admin`), company/supplier links, language preference (`en`/`ta`), active state.
2. `companies`: Corporate buyer entity, GSTIN, billing/shipping address, contact info, approval workflow configuration (`approvalThreshold`, `requireApprovalAboveThreshold`).
3. `suppliers`: Business identity, category (`handicraft`, `eco_friendly`, `sustainable_lifestyle`, `organic`, `sustainable_packaging`), verification status (`pending_verification`, `approved`, `rejected`, `suspended`), verification documents, sustainability summary, performance metrics (real computed or `insufficient_history`).
4. `products`: Supplier-owned products, multilingual searchable text, pricing, MOQ, stock, max/monthly capacity, lead time, customization support & charges, packaging info, approval status (`pending`, `approved`, `rejected`), sustainability status, and `embedding` vector (`multilingual-e5-small`).
5. `materialRecords`: Granular material breakdown per product (material name, percentage, recycled/organic/biodegradable/reusable flags).
6. `sustainabilityEvidence`: Evidence records & documents per product/supplier with explicit status (`verified`, `pending_verification`, `supplier_declared`, `unverified`, `rejected`) and admin review metadata.
7. `requirements`: Customer gifting requirements (from NL Gemini extraction or structured form), occasion, quantity, budget per hamper, total budget, deadline, categories, materials, packaging, sustainability conditions, language.
8. `hampers`: Generated and customer-customized gift hampers referencing real validated `products`, backend-calculated totals, budget status, AI rationale, and saved state.
9. `quotationRequests`: RFQs sent to matched verified suppliers for specific product lines and quantities.
10. `supplierQuotations`: Private supplier quotes with unit price, customization/packaging/logistics/tax, validity, version history, status (`submitted`, `revised`, `withdrawn`, `accepted`, `rejected`, `expired`), and anomaly flag metadata.
11. `masterOrders`: Master corporate order tracking overall lifecycle status, financial totals, tax, delivery address, company approval reference, and state transition history.
12. `purchaseOrders`: Supplier-level POs (supporting standard single-supplier and explicit collaborative fulfillment with lead supplier), independent PO statuses, exception records, and historical price snapshots.
13. `payments`: Simulated corporate payment & refund records (transaction reference, method, status, amount, date; no raw card/bank details).
14. `inspections`: Quality inspection records per PO/product (expected vs received qty, result, notes, evidence images, inspector).
15. `reviews`: Post-completion product and supplier reviews by verified customers.
16. `notifications`: Persistent role-targeted in-app notifications pushed via Socket.IO and REST.
17. `auditLogs`: Immutable audit trail for auth, AI decisions, verifications, capacity changes, supplier replacements, and status transitions.
18. `sampleApprovals`: Pre-production sample submissions, images, customer/admin approval/rejection with reason, and history.
19. `supplierCapacityRecords`: Monthly/period capacity ledger tracking total, reserved, available capacity, and PO allocations to prevent double-booking.
20. `companyApprovals`: Multi-user company approval requests when corporate orders exceed configured budget thresholds.

---

## Core Business & AI Workflows

### 1. AI Requirement & Hamper Pipeline
1. Customer submits NL text (EN or TA) or structured form.
2. Backend sanitizes input (prompt-injection boundary) and calls Gemini API (`GEMINI_MODEL` env var) for structured JSON extraction, validated via Zod.
3. Semantic retrieval embeds the query via `multilingual-e5-small` (via ML service or local transformer / deterministic multilingual fallback) and retrieves **approved, active** products from MongoDB meeting mandatory sustainability & capacity constraints.
4. Retrieved products (only IDs, titles, categories, verified materials, unit prices) are passed to Gemini to compose hamper combinations.
5. Backend strictly validates every returned product ID against MongoDB, recalculates all prices/MOQ/stock/capacity/budget server-side, and flags any discrepancies.

### 2. Supplier Ranking & Risk Engine
- **Eligibility gate**: Verified supplier + active approved product + valid non-expired quotation + meets mandatory sustainability rules.
- **Weighted Ranking (Admin-configurable)**: Quality (30%), Price (25%), Capacity (20%), Delivery Reliability (15%), Sustainability Evidence (10%). Missing supplier history returns neutral/explicit `"insufficient_history"` without inventing scores.
- **Risk Engine**: Combines deterministic rules (capacity shortfall, deadline tightness, expired quote, pending sample, pending sustainability evidence, budget overrun) with XGBoost delay risk prediction and Isolation Forest anomaly flags (for human review only).

### 3. Order Lifecycle & Capacity Safety
- Master Order status is derived from underlying Purchase Order statuses and assembly/inspection milestones with strict state-machine validation.
- MongoDB atomic operations / transactions reserve `supplierCapacityRecords` on PO confirmation and release capacity on cancellation or completion.
- Failure recovery (PO rejection, missed milestone, failed QC) identifies eligible alternative suppliers, requires customer/admin approval, updates POs/MasterOrder, and writes to `auditLogs`.

---

## Security Architecture
- Passwords hashed with `bcrypt`.
- JWT signed and stored in `HttpOnly`, `SameSite` cookies (with `secure` in production).
- Strict role middleware (`customer`, `supplier`, `admin`), company tenant isolation, and supplier ownership checks on every object access.
- Supplier quotations are strictly isolated so suppliers never see competitors' quotations.
- Prompt injection mitigation: system instructions strictly separated from untrusted customer/supplier text; AI never directly mutates DB or approves financial actions.
- Helmet, strict CORS allowlist, auth & AI rate limiting, Zod validation, and file upload MIME/size limits.
