# PaySim Dataset Overview

## Source & Purpose
- **Dataset**: PaySim Synthetic Financial Dataset (`datasets/raw/Financial Datasets For Fraud Detection.csv`)
- **Target Variable**: `isFraud` (`0` = Legitimate simulated transaction, `1` = Fraudulent simulated transaction)

## Columns
| Column | Description | Used in Model? |
|---|---|---|
| `step` | Simulation time step (1 step = 1 hour) | Used for chronological splitting & `hour_of_day` (`step % 24`) |
| `type` | Transaction type (`CASH_IN`, `CASH_OUT`, `DEBIT`, `PAYMENT`, `TRANSFER`) | Yes (one-hot encoded) |
| `amount` | Transaction principal amount | Yes (`amount`, `log_amount`, `is_high_amount`) |
| `nameOrig` | Originating account ID | Excluded (prevents identifier memorization) |
| `oldbalanceOrg` | Origin balance before transaction | Excluded (avoids simulation-specific balance artifacts) |
| `newbalanceOrig` | Origin balance after transaction | Excluded (post-transaction leakage) |
| `nameDest` | Recipient account ID | Excluded |
| `oldbalanceDest` | Recipient balance before transaction | Excluded |
| `newbalanceDest` | Recipient balance after transaction | Excluded (post-transaction leakage) |
| `isFraud` | Fraud ground-truth label | Target only |
| `isFlaggedFraud` | Legacy rule flag (`amount > 200000`) | Excluded (leakage / rule shortcut) |

> See `machine-learning/reports/dataset_summary.md` for exact row counts, SHA-256 checksum, and class distribution.
