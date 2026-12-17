import json
import time
from datetime import datetime, timezone
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, f1_score, precision_score, recall_score
from sklearn.pipeline import Pipeline

from .build_features import FEATURE_SCHEMA, MODEL_FEATURES, build_feature_frame, create_preprocessor
from .config import (
    METADATA_PATH,
    MODEL_PATH,
    MODEL_VERSION,
    RANDOM_SEED,
    RAW_DATASET_PATH,
    TRAIN_PATH,
    VALIDATION_PATH,
)
from .inspect_data import compute_sha256


def select_validation_threshold(y_true: np.ndarray, y_scores: np.ndarray) -> float:
    best_threshold = 0.50
    best_f1 = -1.0
    for threshold in np.arange(0.20, 0.85, 0.05):
        preds = (y_scores >= threshold).astype(int)
        score = f1_score(y_true, preds, zero_division=0)
        if score > best_f1:
            best_f1 = score
            best_threshold = float(round(threshold, 2))
    return best_threshold


def train_and_save_model(
    train_path: Path = TRAIN_PATH,
    val_path: Path = VALIDATION_PATH,
    model_path: Path = MODEL_PATH,
    metadata_path: Path = METADATA_PATH,
    raw_path: Path = RAW_DATASET_PATH,
) -> dict:
    train_df = pd.read_csv(train_path)
    val_df = pd.read_csv(val_path)

    # Reproducible training-only sampling when training set exceeds 500k legitimate rows:
    # retain 100% of fraud samples and sample up to 500,000 legitimate rows (validation & test stay untouched).
    fraud_train = train_df[train_df["isFraud"] == 1]
    legit_train = train_df[train_df["isFraud"] == 0]
    sampling_note = "full_training_set"
    if len(legit_train) > 500_000:
        legit_train = legit_train.sample(n=500_000, random_state=RANDOM_SEED)
        train_df = pd.concat([fraud_train, legit_train], ignore_index=True).sample(
            frac=1.0, random_state=RANDOM_SEED
        ).reset_index(drop=True)
        sampling_note = "retained_all_fraud_sampled_500000_legitimate_train_only"

    x_train = build_feature_frame(train_df)
    y_train = train_df["isFraud"].astype(int).to_numpy()

    x_val = build_feature_frame(val_df)
    y_val = val_df["isFraud"].astype(int).to_numpy()

    rf_params = {
        "n_estimators": 100,
        "max_depth": 12,
        "min_samples_leaf": 5,
        "class_weight": "balanced_subsample",
        "random_state": RANDOM_SEED,
        "n_jobs": -1,
    }

    rf_pipeline = Pipeline(
        steps=[
            ("preprocessor", create_preprocessor()),
            ("classifier", RandomForestClassifier(**rf_params)),
        ]
    )

    start_time = time.perf_counter()
    rf_pipeline.fit(x_train, y_train)
    training_duration_sec = round(time.perf_counter() - start_time, 2)

    # Baseline Logistic Regression for comparison on validation set
    baseline_pipeline = Pipeline(
        steps=[
            ("preprocessor", create_preprocessor()),
            ("classifier", LogisticRegression(class_weight="balanced", max_iter=300, random_state=RANDOM_SEED)),
        ]
    )
    baseline_pipeline.fit(x_train, y_train)

    rf_val_scores = rf_pipeline.predict_proba(x_val)[:, 1]
    baseline_val_scores = baseline_pipeline.predict_proba(x_val)[:, 1]

    decision_threshold = select_validation_threshold(y_val, rf_val_scores)
    rf_val_preds = (rf_val_scores >= decision_threshold).astype(int)
    base_val_preds = (baseline_val_scores >= 0.50).astype(int)

    dataset_checksum = compute_sha256(raw_path) if raw_path.exists() else "synthetic-test"

    metadata = {
        "model_name": "MidasCore RandomForest Fraud Detector",
        "model_version": MODEL_VERSION,
        "algorithm": "RandomForestClassifier",
        "training_date_utc": datetime.now(timezone.utc).isoformat(),
        "training_duration_seconds": training_duration_sec,
        "dataset_sha256": dataset_checksum,
        "train_rows": int(len(train_df)),
        "sampling_strategy": sampling_note,
        "validation_rows": int(len(val_df)),
        "test_rows": 0,
        "train_fraud_count": int(y_train.sum()),
        "validation_fraud_count": int(y_val.sum()),
        "decision_threshold": decision_threshold,
        "feature_names": MODEL_FEATURES,
        "feature_schema": FEATURE_SCHEMA,
        "hyperparameters": rf_params,
        "library_versions": {
            "pandas": pd.__version__,
            "numpy": np.__version__,
            "scikit_learn": sklearn.__version__,
            "joblib": joblib.__version__,
        },
        "validation_metrics": {
            "random_forest": {
                "precision": round(float(precision_score(y_val, rf_val_preds, zero_division=0)), 4),
                "recall": round(float(recall_score(y_val, rf_val_preds, zero_division=0)), 4),
                "f1_score": round(float(f1_score(y_val, rf_val_preds, zero_division=0)), 4),
                "pr_auc": round(float(average_precision_score(y_val, rf_val_scores)), 4),
            },
            "baseline_logistic_regression": {
                "precision": round(float(precision_score(y_val, base_val_preds, zero_division=0)), 4),
                "recall": round(float(recall_score(y_val, base_val_preds, zero_division=0)), 4),
                "f1_score": round(float(f1_score(y_val, base_val_preds, zero_division=0)), 4),
                "pr_auc": round(float(average_precision_score(y_val, baseline_val_scores)), 4),
            },
        },
        "limitations": [
            "Trained on synthetic PaySim mobile-money simulation data, not real banking transactions.",
            "Excludes post-transaction balances and raw identifiers to prevent data leakage.",
            "Outputs an uncalibrated model risk score intended for monitoring rather than automatic blocking.",
        ],
    }

    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(rf_pipeline, model_path)
    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata


if __name__ == "__main__":
    meta = train_and_save_model()
    print(f"Trained model v{meta['model_version']} in {meta['training_duration_seconds']}s, threshold={meta['decision_threshold']}")
