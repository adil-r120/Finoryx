-- 9. Calculate monthly transaction volume (UTC)
SELECT
    DATE_TRUNC('month', created_at AT TIME ZONE 'UTC')::DATE AS transaction_month_utc,
    COUNT(*) AS transaction_count,
    COALESCE(SUM(amount), 0.00) AS total_principal_volume,
    COALESCE(SUM(incentive_amount), 0.00) AS total_incentive_volume
FROM transactions
WHERE status = 'SUCCESS'
GROUP BY DATE_TRUNC('month', created_at AT TIME ZONE 'UTC')
ORDER BY transaction_month_utc DESC;
