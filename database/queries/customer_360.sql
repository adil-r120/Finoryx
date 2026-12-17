-- Customer 360 summary for a specific account (example customer_id = 1)
SELECT
    u.id AS customer_id,
    u.name AS customer_name,
    u.balance AS current_balance,
    COALESCE(in_tx.incoming_principal, 0.00) AS total_incoming,
    COALESCE(out_tx.outgoing_principal, 0.00) AS total_outgoing,
    COALESCE(in_tx.incentives_received, 0.00) AS total_incentives,
    (COALESCE(in_tx.incoming_principal, 0.00) + COALESCE(in_tx.incentives_received, 0.00) - COALESCE(out_tx.outgoing_principal, 0.00)) AS net_flow,
    (COALESCE(in_tx.in_count, 0) + COALESCE(out_tx.out_count, 0)) AS total_transaction_count
FROM users u
LEFT JOIN (
    SELECT recipient_id, COUNT(*) AS in_count, SUM(amount) AS incoming_principal, SUM(incentive_amount) AS incentives_received
    FROM transactions
    WHERE status = 'SUCCESS'
    GROUP BY recipient_id
) in_tx ON u.id = in_tx.recipient_id
LEFT JOIN (
    SELECT sender_id, COUNT(*) AS out_count, SUM(amount) AS outgoing_principal
    FROM transactions
    WHERE status = 'SUCCESS'
    GROUP BY sender_id
) out_tx ON u.id = out_tx.sender_id
WHERE u.id = 1;
