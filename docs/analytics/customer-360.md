# Customer 360 Profiles & Cash Flow

## Overview
`CustomerAnalyticsService` builds a unified per-customer financial, activity, and risk profile (`GET /api/analytics/customers/{userId}/profile`) and chronological cash-flow breakdown (`GET /api/analytics/customers/{userId}/cash-flow`).

## Key Distinctions
- **Current Balance**: Read directly from `UserRecord.balance` (reflects all-time account balance).
- **Net Financial Flow**: `totalIncoming + totalIncentives - totalOutgoing` within the selected reporting window.
- **Neutral Terminology**: Uses `Incoming transfers`, `Outgoing transfers`, `Incentives`, and `Net cash flow` without fabricating salary or merchant categories.
- **Unknown Customers**: Returns `HTTP 404` (`ACCOUNT_NOT_FOUND`) via `GlobalExceptionHandler`.
