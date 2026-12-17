-- 5. Calculate average, minimum, and maximum successful transaction amount
SELECT
    COUNT(*) AS total_successful_transactions,
    ROUND(COALESCE(AVG(amount), 0.00), 2) AS average_transaction_amount,
    COALESCE(MIN(amount), 0.00) AS minimum_transaction_amount,
    COALESCE(MAX(amount), 0.00) AS maximum_transaction_amount
FROM transactions
WHERE status = 'SUCCESS';
