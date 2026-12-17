# Feature Engineering & Anti-Leakage Design

## Selected Features (`build_features.py`)
1. **`amount`**: Transaction principal amount (`float64`).
2. **`log_amount`**: `log1p(amount)` to compress extreme right-skew.
3. **`hour_of_day`**: `step % 24` in PaySim, or current UTC hour (`0`–`23`) during live Spring Boot inference.
4. **`is_high_amount`**: Binary flag (`1` if `amount >= 10,000.00`, else `0`).
5. **`type`**: Standardized transaction type (`CASH_IN`, `CASH_OUT`, `DEBIT`, `PAYMENT`, `TRANSFER`), one-hot encoded with `handle_unknown="ignore"`.

## Excluded Features (Leakage Prevention)
- `isFraud`, `isFlaggedFraud` (labels / rule flags)
- `newbalanceOrig`, `newbalanceDest` (post-settlement balances unavailable before execution)
- `oldbalanceOrg`, `oldbalanceDest` (excluded from initial model to avoid PaySim simulation balance artifacts)
- `nameOrig`, `nameDest` (raw identifiers)

## Training vs Inference Consistency
Both `train_model.py` and `predict_fraud.py` call the exact same `build_feature_frame()` function and Scikit-learn `ColumnTransformer` pipeline saved in `fraud_detection_model.joblib`.
