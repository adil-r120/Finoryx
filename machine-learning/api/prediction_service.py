from pathlib import Path
from src.config import METADATA_PATH, MODEL_PATH
from src.predict_fraud import FraudPredictor


class PredictionService:
    def __init__(self, model_path: Path = MODEL_PATH, metadata_path: Path = METADATA_PATH):
        self.model_path = model_path
        self.metadata_path = metadata_path
        self.predictor: FraudPredictor | None = None
        self.load_error: str | None = None

    def load(self) -> None:
        try:
            if not self.model_path.exists() or not self.metadata_path.exists():
                self.predictor = None
                self.load_error = "Trained model artifacts not found."
                return
            self.predictor = FraudPredictor(self.model_path, self.metadata_path)
            self.load_error = None
        except Exception as exc:
            self.predictor = None
            self.load_error = str(exc)

    def is_loaded(self) -> bool:
        return self.predictor is not None

    def predict(self, amount: float, transaction_type: str, hour_of_day: int = 0) -> dict:
        if self.predictor is None:
            raise RuntimeError(self.load_error or "Fraud prediction model is not loaded.")
        return self.predictor.predict(amount=amount, transaction_type=transaction_type, hour_of_day=hour_of_day)

    def get_model_info(self) -> dict:
        if self.predictor is None:
            raise RuntimeError(self.load_error or "Fraud prediction model is not loaded.")
        meta = self.predictor.metadata
        return {
            "modelName": meta.get("model_name"),
            "modelVersion": meta.get("model_version"),
            "algorithm": meta.get("algorithm"),
            "featureNames": meta.get("feature_names"),
            "decisionThreshold": meta.get("decision_threshold"),
            "evaluationMetrics": meta.get("evaluation_metrics"),
            "limitations": meta.get("limitations"),
        }
