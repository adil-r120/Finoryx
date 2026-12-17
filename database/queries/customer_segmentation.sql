-- Rule-based customer activity segmentation (last 30 days)
WITH activity AS (
    SELECT
        u.id AS customer_id,
        COALESCE(s.cnt, 0) + COALESCE(r.cnt, 0) AS tx_count,
        COALESCE(s.amt, 0.00) + COALESCE(r.amt, 0.00) AS tx_value
    FROM users u
    LEFT JOIN (
        SELECT sender_id, COUNT(*) AS cnt, SUM(amount) AS amt
        FROM transactions
        WHERE status = 'SUCCESS'
        GROUP BY sender_id
    ) s ON u.id = s.sender_id
    LEFT JOIN (
        SELECT recipient_id, COUNT(*) AS cnt, SUM(amount) AS amt
        FROM transactions
        WHERE status = 'SUCCESS'
        GROUP BY recipient_id
    ) r ON u.id = r.recipient_id
)
SELECT
    CASE
        WHEN tx_count >= 30 THEN 'HIGH_ACTIVITY'
        WHEN tx_count >= 10 THEN 'MODERATE_ACTIVITY'
        WHEN tx_count >= 1 THEN 'LOW_ACTIVITY'
        ELSE 'INSUFFICIENT_DATA'
    END AS segment,
    COUNT(*) AS customer_count,
    COALESCE(SUM(tx_value), 0.00) AS aggregate_transaction_value
FROM activity
GROUP BY
    CASE
        WHEN tx_count >= 30 THEN 'HIGH_ACTIVITY'
        WHEN tx_count >= 10 THEN 'MODERATE_ACTIVITY'
        WHEN tx_count >= 1 THEN 'LOW_ACTIVITY'
        ELSE 'INSUFFICIENT_DATA'
    END
ORDER BY customer_count DESC;
