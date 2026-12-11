import os
import joblib
import numpy as np
from .schemas import DeliveryRiskRequest, DeliveryRiskResponse

MODEL_PATH = os.getenv("DELIVERY_RISK_MODEL_PATH", "./models/delivery_risk_xgb_v1.joblib")
FEATURE_ORDER = [
    "previous_orders",
    "on_time_rate",
    "avg_production_days",
    "pending_orders",
    "capacity_utilization",
    "cancellation_rate",
    "order_quantity",
    "requested_delivery_days",
    "lead_time_gap",
]

_bundle = None
if os.path.exists(MODEL_PATH):
    _bundle = joblib.load(MODEL_PATH)


def predict_delivery_risk(req: DeliveryRiskRequest) -> DeliveryRiskResponse:
    lead_time_gap = req.avg_production_days - req.requested_delivery_days
    features = np.array(
        [[
            req.previous_orders,
            req.on_time_rate,
            req.avg_production_days,
            req.pending_orders,
            req.capacity_utilization,
            req.cancellation_rate,
            req.order_quantity,
            req.requested_delivery_days,
            lead_time_gap,
        ]],
        dtype=float,
    )

    factors = []
    if req.capacity_utilization > 0.8:
        factors.append("High capacity utilization (>80%)")
    if lead_time_gap > 0:
        factors.append(f"Requested delivery is {int(lead_time_gap)} days faster than supplier default lead time")
    if req.pending_orders >= 5:
        factors.append(f"{req.pending_orders} concurrent active purchase orders")
    if req.previous_orders >= 2 and req.on_time_rate < 80:
        factors.append(f"Historical on-time delivery rate is {req.on_time_rate:.1f}%")

    if _bundle is not None:
        model = _bundle["model"]
        prob = float(model.predict_proba(features)[0][1])
        category = "high" if prob >= 0.65 else "medium" if prob >= 0.35 else "low"
        return DeliveryRiskResponse(
            delay_probability=round(prob, 4),
            risk_category=category,
            top_factors=factors or ["Model-evaluated schedule and capacity features"],
            model_version=_bundle.get("version", "xgb-v1"),
            model_status="trained",
        )

    # Honest untrained fallback: explicitly labeled as untrained_demo_heuristic
    heuristic_score = 0.0
    if req.capacity_utilization > 0.8:
        heuristic_score += 0.30
    if lead_time_gap > 0:
        heuristic_score += 0.35
    if req.pending_orders >= 5:
        heuristic_score += 0.15
    if req.previous_orders >= 2 and req.on_time_rate < 80:
        heuristic_score += 0.25

    prob = min(0.95, round(heuristic_score, 4))
    category = "high" if prob >= 0.5 else "medium" if prob >= 0.25 else "low"
    return DeliveryRiskResponse(
        delay_probability=prob,
        risk_category=category,
        top_factors=factors or ["Untrained fallback: no trained XGBoost artifact found yet"],
        model_version="untrained-v0",
        model_status="untrained_demo_heuristic",
    )
