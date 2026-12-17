-- Daily incoming vs outgoing cash flow for a specific customer (example customer_id = 1)
SELECT
    CAST(created_at AS DATE) AS activity_date,
    COALESCE(SUM(CASE WHEN recipient_id = 1 THEN amount ELSE 0.00 END), 0.00) AS incoming_transfers,
    COALESCE(SUM(CASE WHEN sender_id = 1 THEN amount ELSE 0.00 END), 0.00) AS outgoing_transfers,
    COALESCE(SUM(CASE WHEN recipient_id = 1 THEN incentive_amount ELSE 0.00 END), 0.00) AS incentives,
    COALESCE(SUM(CASE WHEN recipient_id = 1 THEN amount + incentive_amount ELSE -amount END), 0.00) AS net_cash_flow
FROM transactions
WHERE status = 'SUCCESS' AND (sender_id = 1 OR recipient_id = 1)
GROUP BY CAST(created_at AS DATE)
ORDER BY activity_date ASC;
