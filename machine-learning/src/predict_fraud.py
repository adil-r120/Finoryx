import json
from pathlib import Path
import joblib
import pandas as pd

from .build_features import build_feature_frame
from .config import METADATA_PATH, MODEL_PATH, MODEL_VERSION


class FraudPredictor:
    def __init__(self, model_path: Path = MODEL_PATH, metadata_path: Path = METADATA_PATH):
        self.model = joblib.load(model_path)
        self.metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
        self.threshold = float(self.metadata.get("decision_threshold", 0.50))
        self.model_version = str(self.metadata.get("model_version", MODEL_VERSION))

    def predict(self, amount: float, transaction_type: str, hour_of_day: int = 0) -> dict:
        normalized_type = transaction_type.strip().upper()
        input_df = pd.DataFrame(
            [{"amount": float(amount), "type": normalized_type, "hour_of_day": int(hour_of_day) % 24}]
        )
        features = build_feature_frame(input_df)
        risk_score = float(self.model.predict_proba(features)[0, 1])
        risk_score = max(0.0, min(1.0, round(risk_score, 4)))

        suspicious = risk_score >= self.threshold
        if risk_score >= 0.70:
            risk_level = "HIGH"
        elif risk_score >= self.threshold:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        indicators: list[str] = []
        if amount >= 10000.0:
            indicators.append("Observed high transaction amount (>= 10,000.00)")
        if normalized_type in ("TRANSFER", "CASH_OUT"):
            indicators.append(f"Observed transaction type {normalized_type}")

        return {
            "riskScore": risk_score,
            "riskLevel": risk_level,
            "suspicious": suspicious,
            "modelVersion": self.model_version,
            "riskIndicators": indicators,
        }
