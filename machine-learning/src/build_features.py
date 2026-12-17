import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder

from .config import SUPPORTED_TRANSACTION_TYPES

NUMERIC_FEATURES = ["amount", "log_amount", "hour_of_day", "is_high_amount"]
CATEGORICAL_FEATURES = ["type"]
MODEL_FEATURES = NUMERIC_FEATURES + CATEGORICAL_FEATURES

FEATURE_SCHEMA = [
    {
        "name": "amount",
        "dtype": "float64",
        "description": "Transaction principal amount.",
        "source": "PaySim amount / MidasCore TransactionRequest.amount",
        "missing_handling": "Rejected at validation",
        "live_available": True,
    },
    {
        "name": "log_amount",
        "dtype": "float64",
        "description": "Natural log of (1 + amount) to compress right-skewed values.",
        "source": "Derived from amount",
        "missing_handling": "Derived from validated amount",
        "live_available": True,
    },
    {
        "name": "hour_of_day",
        "dtype": "int64",
        "description": "Hour of day (0-23) derived from simulation step % 24 or UTC hour.",
        "source": "PaySim step % 24 / UTC hour in Spring Boot",
        "missing_handling": "Defaults to current UTC hour (0-23)",
        "live_available": True,
    },
    {
        "name": "is_high_amount",
        "dtype": "int64",
        "description": "Binary indicator (1 if amount >= 10000.00 else 0).",
        "source": "Derived from amount",
        "missing_handling": "Derived from validated amount",
        "live_available": True,
    },
    {
        "name": "type",
        "dtype": "string",
        "description": "Standardized transaction type (TRANSFER, CASH_OUT, PAYMENT, CASH_IN, DEBIT).",
        "source": "PaySim type / MidasCore TRANSFER",
        "missing_handling": "Unknown types rejected or encoded with handle_unknown='ignore'",
        "live_available": True,
    },
]


def build_feature_frame(df: pd.DataFrame) -> pd.DataFrame:
    """
    Transforms raw/cleaned PaySim or live inference records into leak-free pre-transaction features.
    Excludes post-transaction balances, labels, and raw account identifiers.
    """
    amounts = pd.to_numeric(df["amount"], errors="raise").astype(float)
    if "hour_of_day" in df.columns:
        hours = pd.to_numeric(df["hour_of_day"], errors="coerce").fillna(0).astype(int) % 24
    elif "step" in df.columns:
        hours = pd.to_numeric(df["step"], errors="coerce").fillna(0).astype(int) % 24
    else:
        hours = pd.Series(0, index=df.index, dtype=int)

    types = df["type"].astype(str).str.strip().str.upper()

    return pd.DataFrame(
        {
            "amount": amounts,
            "log_amount": np.log1p(np.maximum(amounts, 0.0)),
            "hour_of_day": hours,
            "is_high_amount": (amounts >= 10000.0).astype(int),
            "type": types,
        },
        index=df.index,
    )


def create_preprocessor() -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            ("num", "passthrough", NUMERIC_FEATURES),
            (
                "cat",
                OneHotEncoder(categories=[SUPPORTED_TRANSACTION_TYPES], handle_unknown="ignore"),
                CATEGORICAL_FEATURES,
            ),
        ]
    )
