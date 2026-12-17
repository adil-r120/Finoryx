# Power BI Desktop Import Guide

1. Generate the CSV datasets into `power-bi/data/` using the `analytics-demo` profile with `REPORTING_EXPORT_ENABLED=true`.
2. Open **Microsoft Power BI Desktop** -> **Get Data** -> **Text/CSV**.
3. Import all 7 files from `power-bi/data/` with **File Origin: 65001: Unicode (UTF-8)** and **Delimiter: Comma**.
4. Verify column data types:
   - Monetary columns (`current_balance`, `transaction_amount`, `incentive_amount`, `recipient_credit`, `net_cash_flow`, etc.): **Fixed Decimal Number** (or Decimal Number).
   - Date columns (`transaction_date`, `attempt_date`, `prediction_date`, `date`, `snapshot_date`): **Date** (`yyyy-MM-dd`).
   - `risk_score`, `precision`, `recall`, `f1_score`, `average_precision`: **Decimal Number**.
5. Configure relationships in **Model View** following `dataset-relationships.md` (single-direction filtering; keep `model_performance` disconnected).
6. Mark `calendar` as the **Date Table** using `calendar[date]` and sort `month_name` by `month_number` and `year_month` by `year_month_sort`.
