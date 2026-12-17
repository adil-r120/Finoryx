# Data Preprocessing & Chronological Splitting

## 1. Data Cleaning (`clean_data.py`)
- Processed in `500,000`-row chunks to keep memory usage bounded.
- Standardized `type`, `nameOrig`, and `nameDest` casing and whitespace.
- Validated finite numeric values, `step >= 1`, `amount >= 0`, `isFraud` in `{0, 1}`, and supported transaction types.
- Preserved high-value transactions and zero-balance records (never fabricated financial values or removed valid fraud outliers).
- Removed only exact full-row duplicates rather than dropping legitimate repeated-value transactions.
- Output: `datasets/cleaned/paysim_cleaned.csv` + `machine-learning/reports/data_cleaning_report.md`.

## 2. Chronological Splitting (`split_data.py`)
- Sorted by `step` using a stable sort (`mergesort`) without random shuffling.
- Partitioned at `step` boundaries (~70% train / ~15% validation / ~15% test) so identical `step` values stay in the same split.
- Output: `datasets/processed/train.csv`, `validation.csv`, and `test.csv`.
