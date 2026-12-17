# Random Forest Fraud Detection & Evaluation

## Why Random Forest?
- Handles non-linear interactions between `amount`, `hour_of_day`, and `type` without requiring feature scaling.
- Supports `class_weight="balanced_subsample"` to handle severe class imbalance directly during tree training without synthetic SMOTE oversampling.
- Easy to inspect via `feature_importances_` and fast to serve via `joblib`.

## Hyperparameters
- `n_estimators=100`
- `max_depth=12`
- `min_samples_leaf=5`
- `class_weight="balanced_subsample"`
- `random_state=42`

## Pipeline Diagram

```mermaid
flowchart LR
    RAW["Raw PaySim CSV"] --> CLEAN["clean_data.py (Chunked Validation)"]
    CLEAN --> SPLIT["split_data.py (70/15/15 Chronological)"]
    SPLIT --> EDA["analyze_data.py (Train EDA Charts)"]
    SPLIT --> TRAIN["train_model.py (RandomForest + Baseline)"]
    TRAIN --> EVAL["evaluate_model.py (Untouched Test Set)"]
    EVAL --> ART["fraud_detection_model.joblib + model_metadata.json"]
```
