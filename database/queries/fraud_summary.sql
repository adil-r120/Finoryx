-- Fraud prediction monitoring summary (keeps UNAVAILABLE & NOT_EVALUATED separate)
SELECT
    COUNT(*) AS total_predictions,
    SUM(CASE WHEN prediction_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_predictions,
    SUM(CASE WHEN prediction_status = 'UNAVAILABLE' THEN 1 ELSE 0 END) AS unavailable_predictions,
    SUM(CASE WHEN prediction_status = 'NOT_EVALUATED' THEN 1 ELSE 0 END) AS not_evaluated_predictions,
    SUM(CASE WHEN prediction_status = 'COMPLETED' AND suspicious = TRUE THEN 1 ELSE 0 END) AS suspicious_transactions,
    ROUND(AVG(CASE WHEN prediction_status = 'COMPLETED' THEN risk_score ELSE NULL END), 4) AS average_risk_score,
    MAX(CASE WHEN prediction_status = 'COMPLETED' THEN risk_score ELSE NULL END) AS highest_risk_score
FROM fraud_predictions;
