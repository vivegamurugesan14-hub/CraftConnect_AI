import os
import joblib
import numpy as np
from .schemas import AnomalyRequest, AnomalyResponse

MODEL_PATH = os.getenv("ANOMALY_MODEL_PATH", "./models/quotation_iforest_v1.joblib")
_bundle = joblib.load(MODEL_PATH) if os.path.exists(MODEL_PATH) else None


def detect_quotation_anomaly(req: AnomalyRequest) -> AnomalyResponse:
    effective_unit = (
        req.unit_price
        + req.customization_charge
        + req.packaging_charge
        + (req.delivery_charge / max(1, req.quantity))
    )

    if _bundle is not None:
        model = _bundle["model"]
        cat_map = _bundle.get("category_map", {})
        cat_code = cat_map.get(req.category, 0)
        vec = np.array(
            [[
                req.unit_price,
                cat_code,
                req.quantity,
                req.customization_charge,
                req.packaging_charge,
                req.delivery_charge,
                effective_unit,
            ]],
            dtype=float,
        )
        pred = int(model.predict(vec)[0])  # -1 = outlier, 1 = inlier
        score = float(model.decision_function(vec)[0])
        is_anomalous = pred == -1
        return AnomalyResponse(
            is_anomalous=is_anomalous,
            anomaly_score=round(score, 4),
            reason=(
                "Flagged as statistical outlier by Isolation Forest; requires human Admin review."
                if is_anomalous
                else "Within normal Isolation Forest quotation distribution."
            ),
            model_version=_bundle.get("version", "iforest-v1"),
            model_status="trained",
        )

    return AnomalyResponse(
        is_anomalous=False,
        anomaly_score=None,
        reason="Isolation Forest model not yet trained on sufficient historical quotations.",
        model_version="untrained-v0",
        model_status="not_yet_trained",
    )
