# Fraud & Risk Analytics

`FraudAnalyticsService` summarizes stored `FraudPrediction` rows (`GET /api/analytics/fraud/overview`, `/trends`, `/risk-distribution`).

## Interpretation Rules
- **Uncalibrated Model Scores**: Risk scores from `v1.1.0` (`0.0`–`1.0`) are uncalibrated Random Forest scores, not guaranteed fraud probabilities.
- **Suspicious != Confirmed Fraud**: Flagged transactions are monitoring alerts for review, not verified fraud ground truth.
- **Unavailable & Not Evaluated Isolation**: `UNAVAILABLE` and `NOT_EVALUATED` predictions are excluded from `averageRiskScore`, `suspiciousRate`, and `predictionCoverage` denominators and are never treated as zero risk.
