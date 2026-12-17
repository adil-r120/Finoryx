# Phase 8.1 Data Quality Report

- **Overall Validation Status**: `PASS`
- **Reporting Timezone**: `Asia/Kolkata`
- **Reporting Window**: `2026-09-19` to `2026-12-17`
- **Blocking Errors**: `0`
- **Acceptable Warnings**: `1`

| Dataset | Source Rows | Exported Rows | Duplicates Removed | Missing Values | Status |
| :--- | ---: | ---: | ---: | :--- | :--- |
| `customers.csv` | 50 | 50 | 0 | None | PASS |
| `transactions.csv` | 850 | 850 | 0 | None | PASS |
| `transaction_attempts.csv` | 1000 | 1000 | 0 | Nullable recipient/sender on unknown accounts | PASS |
| `fraud_predictions.csv` | 850 | 850 | 0 | `risk_score` blank on 176 UNAVAILABLE/NOT_EVALUATED rows | PASS |
| `customer_summary.csv` | 50 | 50 | 0 | Null averages/last date on zero-activity accounts | PASS |
| `calendar.csv` | 91 | 91 | 0 | None (continuous daily series) | PASS |
| `model_performance.csv` | 10 | 10 | 0 | Blank cells where split confusion counts were not recorded | PASS |

## Warnings & Notes
- 176 prediction rows have blank risk_score due to UNAVAILABLE/NOT_EVALUATED status.
