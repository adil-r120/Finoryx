-- 7. Retrieve the latest ten successful transactions
SELECT
    t.id,
    t.transaction_id,
    s.name AS sender_name,
    r.name AS recipient_name,
    t.amount,
    t.incentive_amount,
    t.status,
    t.created_at
FROM transactions t
INNER JOIN users s ON t.sender_id = s.id
INNER JOIN users r ON t.recipient_id = r.id
WHERE t.status = 'SUCCESS'
ORDER BY t.id DESC
LIMIT 10;

-- 15. Retrieve transaction history for a specific account (synthetic example account_id = 1)
SELECT
    t.id,
    t.transaction_id,
    CASE
        WHEN t.sender_id = 1 THEN 'OUTGOING'
        ELSE 'INCOMING'
    END AS direction,
    s.name AS sender_name,
    r.name AS recipient_name,
    t.amount,
    t.incentive_amount,
    t.created_at
FROM transactions t
INNER JOIN users s ON t.sender_id = s.id
INNER JOIN users r ON t.recipient_id = r.id
WHERE t.sender_id = 1 OR t.recipient_id = 1
ORDER BY t.created_at DESC;
