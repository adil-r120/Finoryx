-- 10. Retrieve top five customers by outgoing transaction value
SELECT
    u.id AS account_id,
    u.name AS customer_name,
    COUNT(t.id) AS outgoing_tx_count,
    COALESCE(SUM(t.amount), 0.00) AS total_outgoing_value
FROM users u
INNER JOIN transactions t ON u.id = t.sender_id
WHERE t.status = 'SUCCESS'
GROUP BY u.id, u.name
ORDER BY total_outgoing_value DESC
LIMIT 5;
