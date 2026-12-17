# Financial Overview & Trend Analytics

## Overview
`FinancialAnalyticsService` aggregates settled transfers (`TransactionRecord`), rejected/failed attempts (`TransactionAuditRecord`), account balances (`UserRecord`), and fraud monitoring records (`FraudPrediction`) over a configurable reporting window (default: last 30 calendar days in `Asia/Kolkata`, converted to UTC boundaries).

```mermaid
flowchart LR
    REQ["GET /api/analytics/overview or /trends"] --> CTRL["AnalyticsController"]
    CTRL --> DATE["AnalyticsDateService (Asia/Kolkata -> UTC)"]
    CTRL --> SVC["FinancialAnalyticsService"]
    SVC --> REPO["AnalyticsRepository (JPQL/SQL Aggregates)"]
    REPO --> DB[("H2 Database")]
```

## Key Guarantees
- **Principal vs Incentives**: `totalTransactionValue` sums only `amount` from `SUCCESS` settlements; `totalIncentives` sums `incentive_amount` separately.
- **Zero-Filled Chronological Trends**: `DAILY`, `WEEKLY` (ISO Monday–Sunday), and `MONTHLY` buckets include zero-filled periods for continuous frontend charting.
- **No Division by Zero**: Rates and growth percentages return `null` when denominators are `0`.
