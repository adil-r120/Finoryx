-- 11. Retrieve rejected transactions and rejection reasons
SELECT
    id,
    transaction_id,
    sender_id,
    recipient_id,
    amount,
    failure_reason,
    created_at
FROM transaction_audits
WHERE status = 'REJECTED'
ORDER BY created_at DESC;

-- 12. Retrieve failed transactions (infrastructure or concurrency failures)
SELECT
    id,
    transaction_id,
    sender_id,
    recipient_id,
    amount,
    failure_reason,
    created_at
FROM transaction_audits
WHERE status = 'FAILED'
ORDER BY created_at DESC;
