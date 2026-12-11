"""
XGBoost Supplier Delivery Risk Training Pipeline.
Extracts real completed purchase orders from MongoDB, splits train/test strictly
with stratification (preventing leakage), evaluates Precision, Recall, F1, ROC-AUC,
and versions the artifact ONLY when sufficient real historical rows exist.
"""

import os
import joblib
import numpy as np
import pandas as pd
from dotenv import load_dotenv
from pymongo import MongoClient
from sklearn.metrics import f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split
from xgboost import XGBClassifier

load_dotenv()

MIN_REQUIRED_HISTORICAL_ROWS = 50
MODEL_OUTPUT_PATH = os.getenv("DELIVERY_RISK_MODEL_PATH", "./models/delivery_risk_xgb_v1.joblib")


def build_training_dataframe(mongodb_uri: str) -> pd.DataFrame:
    client = MongoClient(mongodb_uri)
    db = client.get_default_database()
    pos = list(db["purchaseorders"].find({"status": {"$in": ["Completed", "Delivered", "Cancelled"]}}))
    suppliers = {str(s["_id"]): s for s in db["suppliers"].find({})}

    rows = []
    for po in pos:
        sup = suppliers.get(str(po["supplierId"]), {})
        metrics = sup.get("performanceMetrics", {})
        deadline = po.get("productionDeadline")
        actual = po.get("actualCompletedDate") or po.get("updatedAt")
        if not deadline or not actual:
            continue

        is_delayed = int(actual > deadline)
        avg_days = float(sup.get("defaultLeadTimeDays", 14))
        req_days = max(1, (deadline - po["createdAt"]).days)
        cap_total = max(1, float(sup.get("totalMonthlyCapacity", 1000)))
        cap_reserved = float(sup.get("reservedMonthlyCapacity", 0))

        rows.append({
            "previous_orders": int(metrics.get("completedOrderCount", 0)),
            "on_time_rate": float(metrics.get("onTimeDeliveryRate") or 50.0),
            "avg_production_days": avg_days,
            "pending_orders": 0,
            "capacity_utilization": cap_reserved / cap_total,
            "cancellation_rate": float(metrics.get("cancellationRate") or 0.0),
            "order_quantity": int(po.get("allocatedQuantity", 1)),
            "requested_delivery_days": req_days,
            "lead_time_gap": avg_days - req_days,
            "is_delayed": is_delayed,
        })

    return pd.DataFrame(rows)


def train_and_evaluate():
    uri = os.getenv("MONGODB_URI")
    if not uri:
        print("MONGODB_URI not set. Training requires real historical transaction records.")
        return

    df = build_training_dataframe(uri)
    if len(df) < MIN_REQUIRED_HISTORICAL_ROWS or df["is_delayed"].nunique() < 2:
        print(
            f"Insufficient real historical data ({len(df)} rows; need >= {MIN_REQUIRED_HISTORICAL_ROWS} with both delayed and on-time classes). Model NOT trained."
        )
        return

    feature_cols = [c for c in df.columns if c != "is_delayed"]
    X = df[feature_cols].values
    y = df["is_delayed"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = XGBClassifier(
        n_estimators=120,
        max_depth=4,
        learning_rate=0.08,
        eval_metric="logloss",
        random_state=42,
    )
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    probs = model.predict_proba(X_test)[:, 1]
    metrics = {
        "precision": round(float(precision_score(y_test, preds, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, preds, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_test, preds, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, probs)), 4),
        "eval_rows": len(X_test),
    }

    os.makedirs(os.path.dirname(MODEL_OUTPUT_PATH), exist_ok=True)
    joblib.dump({"model": model, "version": "xgb-v1", "metrics": metrics}, MODEL_OUTPUT_PATH)
    print("Saved XGBoost delivery risk model:", metrics)


if __name__ == "__main__":
    train_and_evaluate()
