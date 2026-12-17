# Fraud Monitoring & Customer Risk Alerts

## Overview

MidasCore 2.0 integrates monitoring-only fraud detection powered by the backend `RandomForest` model (`v1.1.0`, decision threshold `0.95`). Fraud scoring never blocks transaction settlement and is never called directly from the React frontend.

## Role-Specific Views

### 1. Fraud Monitoring (`/fraud-monitoring` — `ADMIN`, `ANALYST`)
- **KPI Cards**: Monitored Transactions, Suspicious Alerts (`%` of evaluated), High-Risk Alerts, and Unavailable Predictions (`UNAVAILABLE` tracked separately from low-risk).
- **Risk Distribution & Trends**: `RiskDistributionChart` and `FraudTrendChart`.
- **Paginated Predictions Table (`FraudAlertsTable`)**:
  - Filters by `riskLevel` (`ALL`, `LOW`, `MEDIUM`, `HIGH`), `predictionStatus` (`ALL`, `COMPLETED`, `UNAVAILABLE`), and `suspiciousOnly`.
  - Clicking **Inspect** opens `FraudDetailsDrawer` (fetches `GET /api/fraud/transactions/{transactionId}`).
- **Fraud Details Drawer (`FraudDetailsDrawer`)**:
  - Displays transaction amount, sender/recipient references, `RiskLevelBadge`, `PredictionStatusBadge`, `RiskScoreMeter`, model version (`1.1.0`), decision threshold (`0.95`), and timestamp.
  - Explicitly notes that the risk score is an **uncalibrated model score** rather than a calibrated probability, and that scoring runs in **monitoring-only** mode.

### 2. My Risk Alerts (`/risk-alerts` — `CUSTOMER`, `ADMIN`)
- Calls `GET /api/fraud/me/alerts` where `accountId` is derived on the backend via `AccountAccessService.requireOwnedAccountId(null)`.
- Displays only the authenticated customer's own suspicious or elevated-risk alerts (`transactionId`, `amount`, `transactionDate`, `riskLevel`, `predictionStatus`, `predictionTimestamp`).
- Never exposes internal model scores, feature vectors, or other customers' alerts.
