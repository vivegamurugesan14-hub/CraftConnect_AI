from typing import List, Optional
from pydantic import BaseModel, Field


class EmbedRequest(BaseModel):
    texts: List[str] = Field(..., min_length=1, max_length=64)


class EmbedResponse(BaseModel):
    model: str
    dimension: int
    embeddings: List[List[float]]


class DeliveryRiskRequest(BaseModel):
    previous_orders: int = 0
    on_time_rate: float = 50.0
    avg_production_days: float = 14.0
    pending_orders: int = 0
    capacity_utilization: float = 0.0
    cancellation_rate: float = 0.0
    order_quantity: int = 100
    requested_delivery_days: int = 20


class DeliveryRiskResponse(BaseModel):
    delay_probability: float
    risk_category: str
    top_factors: List[str]
    model_version: str
    model_status: str


class AnomalyRequest(BaseModel):
    unit_price: float
    category: str
    quantity: int
    customization_charge: float = 0.0
    packaging_charge: float = 0.0
    delivery_charge: float = 0.0


class AnomalyResponse(BaseModel):
    is_anomalous: bool
    anomaly_score: Optional[float]
    reason: str
    model_version: str
    model_status: str
