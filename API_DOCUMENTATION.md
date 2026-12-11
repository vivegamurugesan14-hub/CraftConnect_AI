# CraftConnect AI — REST API Documentation

Base URL: `/api`  
Authentication: `HttpOnly` cookie (`craftconnect_token`) or `Authorization: Bearer <token>`.

## Health & Public
- `GET /api/health` — Service health status.
- `GET /api/public/overview` — Live MongoDB counts, featured approved products, and real buyer reviews.

## Authentication (`/api/auth`)
- `POST /api/auth/register` / `POST /api/auth/register/customer` — Register corporate customer & company profile.
- `POST /api/auth/register/supplier` — Register supplier (`pending_verification` initial status).
- `POST /api/auth/login` — Authenticate and set HttpOnly JWT cookie.
- `POST /api/auth/logout` — Clear auth cookie.
- `GET /api/auth/me` — Fetch authenticated user, company, or supplier profile.
- `PUT /api/auth/preferences` — Update language (`en`/`ta`) and profile fields.

## Companies (`/api/companies`) & Company Approvals (`/api/company-approvals`)
- `GET /api/companies/profile` — Get corporate profile.
- `PUT /api/companies/profile` — Update corporate details & budget approval threshold settings.
- `GET /api/companies/members` — List authorized company users.
- `POST /api/companies/members` — Add `company_admin`, `procurement_manager`, or `authorized_approver`.
- `GET /api/company-approvals` — List threshold approval requests.
- `PATCH /api/company-approvals/:id` — Approve or reject threshold order (`authorized_approver` / `company_admin` / `admin`).

## Products & Sustainability (`/api/products`)
- `GET /api/products` — Semantic + filtered search across approved active products (`mine=true` for supplier's own).
- `GET /api/products/:id` — Product detail, supplier status, materials, and sustainability evidence.
- `POST /api/products` — Create product (Verified Supplier only; enters `pending` approval).
- `PUT /api/products/:id` — Update owned product & recompute semantic embedding.
- `DELETE /api/products/:id` — Deactivate owned product.
- `POST /api/products/upload` — Upload JPEG/PNG/WEBP/PDF (5MB max) to Cloudinary or local `/uploads` fallback.
- `POST /api/products/sustainability-evidence` — Submit evidence record with AI assistive summary.
- `GET /api/products/:id/sustainability-evidence` — View product evidence records.

## Suppliers & Capacity (`/api/suppliers`, `/api/capacity`)
- `GET /api/suppliers` — List approved suppliers.
- `GET /api/suppliers/:id` — Public supplier profile, approved products, and reviews.
- `GET /api/suppliers/dashboard` — Supplier KPIs, capacity, recent POs, notifications.
- `GET /api/suppliers/profile` / `PUT /api/suppliers/profile` — Manage supplier profile.
- `GET /api/suppliers/performance` — Real transaction-based performance metrics or `Insufficient history`.
- `GET /api/capacity` / `PUT /api/capacity` — Monthly `SupplierCapacityRecord` ledger.
- `GET /api/capacity/availability` — Check available supplier capacity for quantity/date.

## Requirements, AI & Hampers (`/api/requirements`, `/api/ai`, `/api/hampers`)
- `GET /api/requirements/dashboard` — Customer KPIs, monthly spending chart, notifications, recommendations.
- `POST /api/requirements` — Save structured gifting requirement.
- `GET /api/requirements` / `GET /api/requirements/:id` — List/view company requirements & hampers.
- `POST /api/ai/analyze-requirement` — Gemini EN/TA natural-language requirement extraction + Zod validation.
- `POST /api/ai/generate-hamper` — Semantic product retrieval + Gemini hamper composition + backend price/MOQ/capacity validation.
- `POST /api/ai/search-products` — Multilingual semantic product search.
- `POST /api/ai/explain-recommendation` — Explain hamper recommendation in EN/TA.
- `POST /api/hampers` / `GET /api/hampers/:id` / `PUT /api/hampers/:id` — Create, view, customize hampers with backend recalculation.

## RFQs & Quotations (`/api/quotations`)
- `POST /api/quotations/request` — Match eligible verified suppliers and dispatch RFQs.
- `GET /api/quotations/requests` / `GET /api/quotations/requests/:id` — List/view RFQs (private quotation isolation for suppliers).
- `PATCH /api/quotations/requests/:id/respond` — Supplier accepts/rejects RFQ invitation.
- `POST /api/quotations/submit` — Verified supplier submits private quote + anomaly check.
- `PUT /api/quotations/:id/revise` — Revise unlocked quotation & append `versionHistory`.
- `POST /api/quotations/:id/withdraw` — Withdraw unlocked quotation.
- `GET /api/quotations/compare/:requestId` — Compare eligible quotes with configurable weighted ranking & procurement risk engine.
- `POST /api/quotations/select` — Select supplier(s) & create MasterOrder + PurchaseOrders + atomic capacity reservations.

## Orders, Samples, Inspections, Payments & Reviews
- `GET /api/orders` / `GET /api/orders/:id` — Master corporate orders & full lifecycle details.
- `GET /api/orders/:id/pdf` — Download PDFKit consolidated corporate quotation & order summary.
- `GET /api/orders/purchase-orders` / `PATCH /api/orders/purchase-orders/:id/status` — Supplier POs & validated state transitions.
- `GET /api/orders/purchase-orders/:poId/alternatives` — Discover eligible alternative suppliers for failed POs.
- `POST /api/orders/purchase-orders/:poId/replace` — Approve replacement supplier PO, release failed capacity, reserve new capacity.
- `PATCH /api/orders/:id/assembly` / `POST /api/orders/:id/exceptions` / `POST /api/orders/:id/cancel`
- `POST /api/sample-approvals` / `GET /api/sample-approvals` / `PATCH /api/sample-approvals/:id/status`
- `POST /api/inspections` / `GET /api/inspections/:orderId`
- `POST /api/payments` / `GET /api/payments/:id` / `POST /api/payments/:id/refund`
- `POST /api/reviews` / `GET /api/reviews/product/:productId` / `GET /api/reviews/supplier/:supplierId`

## Notifications & Admin (`/api/notifications`, `/api/admin`)
- `GET /api/notifications` / `PATCH /api/notifications/:id/read` / `PATCH /api/notifications/read-all`
- `GET /api/admin/dashboard` / `GET /api/admin/analytics` / `GET /api/admin/audit-logs`
- `GET /api/admin/suppliers` / `PATCH /api/admin/suppliers/:id/verification`
- `GET /api/admin/products` / `PATCH /api/admin/products/:id/approval`
- `GET /api/admin/sustainability` / `PATCH /api/admin/sustainability/:id/review`
- `GET /api/admin/orders` / `PATCH /api/admin/quotations/:id/review-anomaly`
- `GET /api/admin/ranking-weights` / `PUT /api/admin/ranking-weights`
