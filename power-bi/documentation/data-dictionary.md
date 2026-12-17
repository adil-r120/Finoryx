# Power BI Data Dictionary

## 1. `customers.csv` (Dimension)
- `customer_id`: Numeric account key (`1`–`50`).
- `customer_reference`: Pseudonymous label (`Customer-001`..`Customer-050`).
- `current_balance`: Snapshot balance in INR (`2` decimal places, plain numeric).
- `snapshot_date`: Reporting snapshot date (`yyyy-MM-dd`, `Asia/Kolkata`).

## 2. `transactions.csv` (Fact — Settled Transfers Only)
- `transaction_id`: Unique settled transaction identifier.
- `sender_id`, `recipient_id`: Foreign keys to `customers.customer_id`.
- `transaction_amount`, `incentive_amount`, `recipient_credit`: `BigDecimal` INR values (`recipient_credit = transaction_amount + incentive_amount`).
- `transaction_status`: Always `SUCCESS`.
- `transaction_timestamp_utc`: Original UTC ISO-8601 timestamp.
- `transaction_date`, `transaction_time`, `transaction_hour`, `day_name`, `month_number`, `month_name`, `year`, `year_month`, `is_weekend`: Derived in `Asia/Kolkata`.
- `amount_category`: `SMALL` (<1,000), `MEDIUM` (1,000–<10,000), `LARGE` (10,000–<50,000), `VERY_LARGE` (>=50,000). Not a fraud label.

## 3. `transaction_attempts.csv` (Fact — Success, Rejected & Failed Attempts)
- `attempt_id`: Unique identifier (`TX-<id>` or `AUD-<id>`).
- `transaction_id`: Transaction reference.
- `sender_id`, `recipient_id`: Nullable account keys (blank when unknown account).
- `attempted_amount`: Attempted INR amount (preserves zero/negative values for rejection analysis).
- `status`: `SUCCESS`, `REJECTED`, or `FAILED`.
- `reason_category`: `SETTLED`, `INSUFFICIENT_BALANCE`, `INVALID_AMOUNT`, `INVALID_SENDER`, `INVALID_RECIPIENT`, `SELF_TRANSFER`, `DUPLICATE_TRANSACTION`, `CONCURRENT_UPDATE`, `SYSTEM_ERROR`, `OTHER`.
- `attempt_timestamp_utc`, `attempt_date`, `attempt_hour`, `year_month`.

## 4. `fraud_predictions.csv` (Fact — Monitoring-Only ML Risk)
- `prediction_id`, `transaction_id`: Prediction key & foreign key to `transactions.transaction_id`.
- `prediction_status`: `COMPLETED`, `UNAVAILABLE`, or `NOT_EVALUATED`.
- `risk_score`: Uncalibrated model score in `[0, 1]` (blank when `UNAVAILABLE`/`NOT_EVALUATED`). Not a probability.
- `risk_level`: `LOW`, `MEDIUM`, `HIGH`, `UNKNOWN`, `NOT_EVALUATED`.
- `is_suspicious`: Boolean flag (`true` / `false`). Indicates review flag, not confirmed fraud.
- `model_version`, `prediction_source` (`SYNTHETIC_DEMO_FIXTURE`, `ML_SERVICE`, `NOT_EVALUATED`).
- `prediction_timestamp_utc`, `prediction_date`, `year_month`.

## 5. `customer_summary.csv` (Fixed-Period Snapshot)
- Fixed 90-day snapshot per customer (`reporting_start_date` to `reporting_end_date`). Does not dynamically recalculate for arbitrary Power BI date slicers.
- Includes `net_cash_flow = total_money_received + total_incentives - total_money_sent` (distinct from `current_balance`), `customer_segment` (`HIGH_ACTIVITY`, `MODERATE_ACTIVITY`, `LOW_ACTIVITY`, `INACTIVE`, `INSUFFICIENT_DATA`), and sender+recipient-attributed `completed_predictions` / `suspicious_transactions`.

## 6. `calendar.csv` (Dimension)
- Continuous daily calendar (`date_key` `yyyyMMdd`, ISO `week_number`, `month_number`, `year_month_sort`, Indian Financial Year `FY YYYY-YY` April–March, `financial_quarter` `Q1`–`Q4`).

## 7. `model_performance.csv` (Independent Evaluation Table)
- Offline PaySim evaluation metrics for `v1.0.0` (threshold `0.80`) and `v1.1.0` (threshold `0.95`) across `VALIDATION` and `TEST` splits (`ALL`, `TRANSFER`, `CASH_OUT`). Kept disconnected from operational tables.
