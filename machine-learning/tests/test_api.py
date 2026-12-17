import pandas as pd
from fastapi.testclient import TestClient

from api.main import app, prediction_service
from api.prediction_service import PredictionService
from src.train_model import train_and_save_model


def _build_temp_service(tmp_path) -> PredictionService:
    train_csv = tmp_path / "train.csv"
    val_csv = tmp_path / "val.csv"
    model_path = tmp_path / "model.joblib"
    meta_path = tmp_path / "metadata.json"

    rows = []
    for i in range(25):
        rows.append({"step": i + 1, "type": "PAYMENT", "amount": 20.0 + i, "isFraud": 0})
        rows.append({"step": i + 1, "type": "TRANSFER", "amount": 40000.0 + i * 50, "isFraud": 1})
    pd.DataFrame(rows).to_csv(train_csv, index=False)
    pd.DataFrame(rows[:20]).to_csv(val_csv, index=False)

    train_and_save_model(train_csv, val_csv, model_path, meta_path, tmp_path / "missing.csv")
    svc = PredictionService(model_path=model_path, metadata_path=meta_path)
    svc.load()
    return svc


def test_api_health_predict_and_validation(tmp_path, monkeypatch):
    svc = _build_temp_service(tmp_path)
    monkeypatch.setattr(prediction_service, "predictor", svc.predictor)
    monkeypatch.setattr(prediction_service, "load_error", None)

    client = TestClient(app)

    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["modelLoaded"] is True

    pred = client.post("/predict", json={"amount": 50000.0, "transactionType": "TRANSFER", "hourOfDay": 10})
    assert pred.status_code == 200
    body = pred.json()
    assert 0.0 <= body["riskScore"] <= 1.0

    # Unsupported transaction type
    bad_type = client.post("/predict", json={"amount": 100.0, "transactionType": "CRYPTO"})
    assert bad_type.status_code == 422

    # Extra unsupported field (extra='forbid')
    extra_field = client.post("/predict", json={"amount": 100.0, "transactionType": "TRANSFER", "unknown": 1})
    assert extra_field.status_code == 422


def test_api_returns_503_when_model_missing(monkeypatch):
    monkeypatch.setattr(prediction_service, "predictor", None)
    monkeypatch.setattr(prediction_service, "load_error", "Missing model")

    client = TestClient(app)
    resp = client.post("/predict", json={"amount": 100.0, "transactionType": "TRANSFER"})
    assert resp.status_code == 503
