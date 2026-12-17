# Power BI Dataset Relationships (Star Schema Guide)

## Recommended Star Schema for Phase 8.2

- **Dimensions**: `customers.csv` (`customer_id`), `calendar.csv` (`date`)
- **Facts**: `transactions.csv` (`transaction_id`), `transaction_attempts.csv` (`attempt_id`), `fraud_predictions.csv` (`prediction_id`)
- **Fixed Snapshot**: `customer_summary.csv` (`customer_id`)
- **Independent Table**: `model_performance.csv` *(no relationships to operational tables)*

## Key Relationships & Cardinality

1. `calendar[date]` (1) -> (*) `transactions[transaction_date]` (Single-direction filter)
2. `calendar[date]` (1) -> (*) `transaction_attempts[attempt_date]` (Single-direction filter)
3. `customers[customer_id]` (1) -> (*) `transactions[sender_id]` (Active relationship)
4. `customers[customer_id]` (1) -> (*) `transactions[recipient_id]` (Inactive relationship, activated via `USERELATIONSHIP` in DAX, or use a duplicated `Recipient Customers` dimension in Phase 8.2)
5. `transactions[transaction_id]` (1) -> (0..1) `fraud_predictions[transaction_id]`

## Avoiding Ambiguity & Double Counting

- **Avoid Bidirectional Filtering**: Always keep cross-filter direction `Single` from dimensions to facts so filter propagation never creates ambiguous cycles.
- **Separate Date Paths**: Do not link `calendar[date]` actively to both `transactions[transaction_date]` and `fraud_predictions[prediction_date]` at the same time; filter fraud trends via `transactions[transaction_date]` or an inactive relationship.
- **Snapshot Isolation**: `customer_summary.csv` is a fixed-period snapshot—do not slice it with `calendar[date]`.
