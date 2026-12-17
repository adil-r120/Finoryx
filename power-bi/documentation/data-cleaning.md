# Data Cleaning & Validation Rules

1. **Deduplication**: Settled transactions are deduplicated by `transaction_id` before export so retries or redeliveries never inflate totals.
2. **Timezone Standardization**: UTC timestamps are preserved (`*_timestamp_utc`) while reporting dates/hours use `Asia/Kolkata`.
3. **Monetary Precision**: All monetary fields use `BigDecimal` rounded to 2 decimal places (`HALF_UP`) with `.` as decimal separator and zero currency symbols or commas.
4. **Missing Value Policy**:
   - `UNAVAILABLE` and `NOT_EVALUATED` predictions keep `risk_score` blank (never coerced to `0` or `LOW`).
   - Zero-activity customers keep `average_sent_amount`, `average_received_amount`, `largest_sent_amount`, `largest_received_amount`, and `last_transaction_date` blank.
   - Unknown accounts in `transaction_attempts.csv` keep `sender_id`/`recipient_id` blank.
5. **Formula Injection Protection**: Text cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are prefixed with `'` while numeric negative values (e.g., `-250.00` net cash flow or invalid attempted amounts) remain unquoted numbers.
6. **Atomic Export**: CSVs are written to a temporary staging folder and validated before replacing `power-bi/data/*.csv`, preserving the previous valid export if any blocking error occurs.
