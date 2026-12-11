"""
Isolation Forest Quotation Anomaly Detection Training Pipeline.
Trains ONLY when sufficient real historical supplier quotations exist.
Flags statistical outliers for human Admin review; never labels a supplier fraudulent.
"""

import os
import joblib
import pandas as pd
from dotenv import load_dotenv
from pymongo import MongoClient
from sklearn.ensemble import IsolationForest

load_dotenv()

MIN_REQUIRED_QUOTES = 40
MODEL_OUTPUT_PATH = os.getenv("ANOMALY_MODEL_PATH", "./models/quotation_iforest_v1.joblib")


def train_anomaly_detector():
    uri = os.getenv("MONGODB_URI")
    if not uri:
        print("MONGODB_URI not set. Skipping training.")
        return

    client = MongoClient(uri)
    db = client.get_default_database()
    quotes = list(db["supplierquotations"].find({"status": {"$in": ["submitted", "revised", "accepted"]}}))
    products = {str(p["_id"]): p for p in db["products"].find({})}

    if len(quotes) < MIN_REQUIRED_QUOTES:
        print(f"Insufficient historical quotations ({len(quotes)} < {MIN_REQUIRED_QUOTES}). Model NOT trained.")
        return

    categories = sorted({p.get("category", "other") for p in products.values()})
    cat_map = {cat: idx for idx, cat in enumerate(categories)}

    rows = []
    for q in quotes:
        prod = products.get(str(q["productId"]), {})
        qty = max(1, int(q.get("quantityOffered", 1)))
        unit_p = float(q.get("unitPrice", 0))
        cust = float(q.get("customizationChargePerUnit", 0))
        pack = float(q.get("packagingChargePerUnit", 0))
        deliv = float(q.get("deliveryCharge", 0))
        eff = unit_p + cust + pack + (deliv / qty)
        rows.append([
            unit_p,
            cat_map.get(prod.get("category", "other"), 0),
            qty,
            cust,
            pack,
            deliv,
            eff,
        ])

    df = pd.DataFrame(rows)
    model = IsolationForest(n_estimators=150, contamination=0.05, random_state=42)
    model.fit(df.values)

    os.makedirs(os.path.dirname(MODEL_OUTPUT_PATH), exist_ok=True)
    joblib.dump({"model": model, "category_map": cat_map, "version": "iforest-v1"}, MODEL_OUTPUT_PATH)
    print(f"Saved Isolation Forest model trained on {len(df)} real quotations.")


if __name__ == "__main__":
    train_anomaly_detector()
