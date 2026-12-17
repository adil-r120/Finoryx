-- 3, 4, 6, 13. Core settlement metrics (principal vs incentive kept separate)
SELECT
    COUNT(*) AS successful_transaction_count,
    COALESCE(SUM(amount), 0.00) AS total_principal_value,
    COALESCE(SUM(incentive_amount), 0.00) AS total_incentive_amount,
    COALESCE(MAX(amount), 0.00) AS highest_transaction_amount
FROM transactions
WHERE status = 'SUCCESS';

-- 14. Transaction success rate: SUCCESS / (SUCCESS + REJECTED + FAILED)
WITH totals AS (
    SELECT
        (SELECT COUNT(*) FROM transactions WHERE status = 'SUCCESS') AS success_count,
        (SELECT COUNT(*) FROM transaction_audits WHERE status IN ('REJECTED', 'FAILED')) AS non_success_count
)
SELECT
    success_count,
    non_success_count,
    (success_count + non_success_count) AS total_attempts,
    ROUND(
        (success_count * 100.0) / NULLIF(success_count + non_success_count, 0),
        2
    ) AS success_rate_percentage
FROM totals;
