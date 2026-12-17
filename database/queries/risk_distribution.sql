-- Fraud risk-level distribution
SELECT
    risk_level,
    prediction_status,
    COUNT(*) AS prediction_count
FROM fraud_predictions
GROUP BY risk_level, prediction_status
ORDER BY prediction_count DESC;
