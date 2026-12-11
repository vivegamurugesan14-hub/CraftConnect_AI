from fastapi import FastAPI
from dotenv import load_dotenv
from .schemas import (
    AnomalyRequest,
    AnomalyResponse,
    DeliveryRiskRequest,
    DeliveryRiskResponse,
    EmbedRequest,
    EmbedResponse,
)
from .embeddings import MODEL_NAME, encode_texts
from .delivery_risk import predict_delivery_risk
from .anomaly import detect_quotation_anomaly

load_dotenv()

app = FastAPI(
    title="CraftConnect AI — ML & Semantic Search Service",
    version="1.0.0",
    description="Dedicated FastAPI service for multilingual-e5-small embeddings, XGBoost delivery risk, and Isolation Forest quotation anomaly detection.",
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "craftconnect-ml-service"}


@app.post("/embed", response_model=EmbedResponse)
def embed(req: EmbedRequest):
    vectors = encode_texts(req.texts)
    return EmbedResponse(
        model=MODEL_NAME,
        dimension=len(vectors[0]) if vectors else 0,
        embeddings=vectors,
    )


@app.post("/predict-delivery-risk", response_model=DeliveryRiskResponse)
def delivery_risk(req: DeliveryRiskRequest):
    return predict_delivery_risk(req)


@app.post("/detect-anomaly", response_model=AnomalyResponse)
def anomaly(req: AnomalyRequest):
    return detect_quotation_anomaly(req)
