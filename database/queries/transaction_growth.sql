-- Period-over-period successful transaction value comparison
SELECT
    COUNT(*) AS transaction_count,
    COALESCE(SUM(amount), 0.00) AS total_principal_value,
    COALESCE(SUM(incentive_amount), 0.00) AS total_incentives
FROM transactions
WHERE status = 'SUCCESS'
  AND created_at >= DATEADD('DAY', -30, CURRENT_TIMESTAMP)
  AND created_at < CURRENT_TIMESTAMP;
