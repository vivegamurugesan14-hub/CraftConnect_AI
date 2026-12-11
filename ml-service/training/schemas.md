# CraftConnect AI — ML Service Dataset & Training Documentation

## 1. Semantic Search (`intfloat/multilingual-e5-small`)
- **Purpose:** Bilingual English & Tamil semantic product retrieval.
- **Usage:** Uses pretrained embeddings with mandatory `query: ` and `passage: ` prefixes. Never trained from scratch.
- **Fallback:** When the Python ML service is offline, the Node.js backend uses a deterministic bilingual n-gram + concept-cluster embedding fallback (`backend/src/services/embeddingService.js`) and explicitly marks `usedFallback: true`.

## 2. XGBoost Delivery Risk Prediction (`training/train_delivery_risk.py`)
- **Dataset Schema (derived from `purchaseorders` + `suppliers`):**
  - `previous_orders` (int)
  - `on_time_rate` (float, 0–100)
  - `avg_production_days` (float)
  - `pending_orders` (int)
  - `capacity_utilization` (float, 0–1)
  - `cancellation_rate` (float, 0–100)
  - `order_quantity` (int)
  - `requested_delivery_days` (int)
  - `lead_time_gap` (float = `avg_production_days - requested_delivery_days`)
  - Target: `is_delayed` (binary: 1 if `actualCompletedDate > productionDeadline`, else 0)
- **Leakage Prevention:** Uses stratified train/test split (`test_size=0.2`) and excludes future outcome timestamps from features.
- **Evaluation Metrics:** Precision, Recall, F1-Score, ROC-AUC.
- **Honesty Guard:** Refuses to train or report accuracy if `< 50` real completed purchase orders exist; inference explicitly returns `model_status: "untrained_demo_heuristic"` until trained.

## 3. Isolation Forest Quotation Anomaly Detection (`training/train_anomaly_detector.py`)
- **Features:** `unit_price`, `category_code`, `quantity`, `customization_charge`, `packaging_charge`, `delivery_charge`, `effective_unit_cost`.
- **Policy:** Flags statistical pricing outliers for **human Admin review only**. Never automatically accuses or suspends any supplier.
- **Honesty Guard:** Requires `>= 40` real quotations to fit Isolation Forest; otherwise returns `model_status: "not_yet_trained"`.
