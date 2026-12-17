from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException

from .prediction_service import PredictionService
from .schemas import FraudPredictionRequest, FraudPredictionResponse

prediction_service = PredictionService()


@asynccontextmanager
async def lifespan(_: FastAPI):
    prediction_service.load()
    yield


app = FastAPI(
    title="MidasCore Fraud Detection API",
    version="1.0.0",
    description="Random Forest fraud risk scoring microservice for MidasCore Phase 3.",
    lifespan=lifespan,
)


@app.get("/health")
def health() -> dict:
    loaded = prediction_service.is_loaded()
    return {
        "status": "UP" if loaded else "DEGRADED",
        "modelLoaded": loaded,
        "modelVersion": prediction_service.predictor.model_version if loaded else None,
    }


@app.get("/model/info")
def model_info() -> dict:
    if not prediction_service.is_loaded():
        raise HTTPException(status_code=503, detail="Fraud detection model is unavailable.")
    return prediction_service.get_model_info()


@app.post("/predict", response_model=FraudPredictionResponse)
def predict(request: FraudPredictionRequest) -> FraudPredictionResponse:
    if not prediction_service.is_loaded():
        raise HTTPException(status_code=503, detail="Fraud detection model is unavailable.")
    result = prediction_service.predict(
        amount=request.amount,
        transaction_type=request.transactionType,
        hour_of_day=request.hourOfDay,
    )
    return FraudPredictionResponse(**result)
