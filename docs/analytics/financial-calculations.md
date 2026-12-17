# Financial Calculation Formulas & Date Filtering

## Formulas (BigDecimal, `RoundingMode.HALF_UP`, scale `2`)
1. **Total Transaction Value**: `SUM(amount)` where `status = 'SUCCESS'` (excludes `REJECTED`, `FAILED`, and `incentive_amount`).
2. **Total Incentives**: `SUM(incentive_amount)` where `status = 'SUCCESS'`.
3. **Average Transaction Value**: `totalTransactionValue / successfulTransactions` (`0.00` if count is `0`).
4. **Net Financial Flow**: `totalIncoming + totalIncentives - totalOutgoing`.
5. **Success / Rejection / Failure Rate (%)**: `(categoryCount * 100) / totalAttempts` (`null` if `totalAttempts == 0`).
6. **Growth Percentage (%)**: `((currentValue - previousValue) * 100) / previousValue` (`null` if `previousValue == 0`).
7. **Suspicious Rate (%)**: `(suspiciousCompleted * 100) / completedPredictions` (`null` if `completedPredictions == 0`).
8. **Prediction Coverage (%)**: `(completedPredictions * 100) / successfulTransactions` (`null` if `successfulTransactions == 0`).

## Date Filtering Rules (`AnalyticsDateService`)
- Query parameters: `startDate=YYYY-MM-DD`, `endDate=YYYY-MM-DD` (default: last 30 calendar days in `Asia/Kolkata`).
- Local dates convert to `[startOfDay(startDate), startOfDay(endDate + 1))` in UTC.
- Invalid formats, `startDate > endDate`, ranges `> 366` days, and invalid intervals return `HTTP 400`.
