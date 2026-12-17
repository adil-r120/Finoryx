import pandas as pd
import pytest

from src.clean_data import clean_dataframe
from src.config import EXPECTED_COLUMNS
from src.split_data import chronological_split


def _make_row(**overrides):
    base = {
        "step": 1,
        "type": "transfer",
        "amount": 1500.0,
        "nameOrig": "C100",
        "oldbalanceOrg": 5000.0,
        "newbalanceOrig": 3500.0,
        "nameDest": "C200",
        "oldbalanceDest": 100.0,
        "newbalanceDest": 1600.0,
        "isFraud": 0,
        "isFlaggedFraud": 0,
    }
    base.update(overrides)
    return base


def test_clean_dataframe_validates_columns():
    bad_df = pd.DataFrame([{"step": 1, "amount": 10.0}])
    with pytest.raises(ValueError, match="Missing required columns"):
        clean_dataframe(bad_df)


def test_clean_dataframe_removes_invalid_and_exact_duplicates_but_preserves_outliers():
    rows = [
        _make_row(step=1, amount=2500000.0, isFraud=1),  # Valid high-value fraud outlier -> MUST preserve
        _make_row(step=1, amount=2500000.0, isFraud=1),  # Exact duplicate -> remove 1
        _make_row(step=1, amount=-10.0, isFraud=0),      # Negative amount -> invalid
        _make_row(step=1, amount=100.0, isFraud=2),      # Invalid label -> invalid
        _make_row(step=1, amount=None, isFraud=0),       # Missing amount -> invalid
    ]
    df = pd.DataFrame(rows, columns=EXPECTED_COLUMNS)
    cleaned, stats = clean_dataframe(df)

    assert len(cleaned) == 1
    assert stats["invalid_rows"] == 3
    assert stats["exact_duplicates_removed"] == 1
    assert stats["fraud_after"] == 1
    assert cleaned.iloc[0]["type"] == "TRANSFER"


def test_chronological_split_keeps_same_step_together():
    rows = []
    for step in range(1, 11):
        for i in range(10):
            rows.append(_make_row(step=step, amount=100.0 + i, isFraud=1 if i == 0 else 0))
    df = pd.DataFrame(rows)

    train_df, val_df, test_df, _ = chronological_split(df)
    assert len(train_df) + len(val_df) + len(test_df) == len(df)
    assert train_df["step"].max() < val_df["step"].min()
    assert val_df["step"].max() < test_df["step"].min()
