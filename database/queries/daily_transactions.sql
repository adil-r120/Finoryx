-- 8. Calculate daily transaction volume (UTC)
SELECT
    DATE(created_at AT TIME ZONE 'UTC') AS transaction_date_utc,
    COUNT(*) AS transaction_count,
    COALESCE(SUM(amount), 0.00) AS total_principal_volume,
    COALESCE(SUM(incentive_amount), 0.00) AS total_incentive_volume
FROM transactions
WHERE status = 'SUCCESS'
GROUP BY DATE(created_at AT TIME ZONE 'UTC')
ORDER BY transaction_date_utc DESC;
