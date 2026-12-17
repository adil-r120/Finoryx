import pandas as pd

from src.predict_fraud import FraudPredictor
from src.train_model import train_and_save_model


def _synthetic_paysim(n_per_class: int = 30) -> pd.DataFrame:
    rows = []
    for i in range(n_per_class):
        rows.append({"step": (i % 24) + 1, "type": "PAYMENT", "amount": 25.0 + i, "isFraud": 0})
        rows.append({"step": (i % 24) + 1, "type": "TRANSFER", "amount": 50000.0 + i * 100, "isFraud": 1})
    return pd.DataFrame(rows)


def test_train_serialize_reload_and_predict(tmp_path):
    train_csv = tmp_path / "train.csv"
    val_csv = tmp_path / "val.csv"
    model_path = tmp_path / "model.joblib"
    meta_path = tmp_path / "metadata.json"

    _synthetic_paysim(40).to_csv(train_csv, index=False)
    _synthetic_paysim(15).to_csv(val_csv, index=False)

    meta = train_and_save_model(
        train_path=train_csv,
        val_path=val_csv,
        model_path=model_path,
        metadata_path=meta_path,
        raw_path=tmp_path / "nonexistent.csv",
    )
    assert model_path.exists()
    assert meta_path.exists()
    assert meta["train_rows"] == 80

    predictor = FraudPredictor(model_path=model_path, metadata_path=meta_path)
    out = predictor.predict(amount=75000.0, transaction_type="TRANSFER", hour_of_day=14)
    assert 0.0 <= out["riskScore"] <= 1.0
    assert out["riskLevel"] in {"LOW", "MEDIUM", "HIGH"}
    assert isinstance(out["suspicious"], bool)
