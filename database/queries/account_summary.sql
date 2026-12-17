-- 1. Retrieve all accounts and current balances
SELECT
    id AS account_id,
    name AS account_name,
    balance,
    version
FROM users
ORDER BY id ASC;

-- 2. Calculate total account balances across all accounts
SELECT
    COUNT(*) AS total_accounts,
    COALESCE(SUM(balance), 0.00) AS total_system_balance
FROM users;

-- 16. Calculate total incoming and outgoing amounts per account (successful settlements only)
SELECT
    u.id AS account_id,
    u.name AS account_name,
    u.balance AS current_balance,
    COALESCE(out_tx.total_outgoing, 0.00) AS total_outgoing_principal,
    COALESCE(in_tx.total_incoming, 0.00) AS total_incoming_principal,
    COALESCE(in_tx.total_incentives, 0.00) AS total_incentives_earned
FROM users u
LEFT JOIN (
    SELECT sender_id, SUM(amount) AS total_outgoing
    FROM transactions
    WHERE status = 'SUCCESS'
    GROUP BY sender_id
) out_tx ON u.id = out_tx.sender_id
LEFT JOIN (
    SELECT recipient_id, SUM(amount) AS total_incoming, SUM(incentive_amount) AS total_incentives
    FROM transactions
    WHERE status = 'SUCCESS'
    GROUP BY recipient_id
) in_tx ON u.id = in_tx.recipient_id
ORDER BY u.id ASC;
