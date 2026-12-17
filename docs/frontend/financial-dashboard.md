# Financial Dashboard Architecture (Phase 7.2)

## Role-Based Dashboards
- **Customer (`/customer`)**: `CustomerDashboard.tsx` displays Available Balance (`GET /api/accounts/me/balance`), Money Received, Money Sent, Total Incentives (`GET /api/analytics/customers/{userId}/profile`), Cash Flow AreaChart (`GET /api/analytics/customers/{userId}/cash-flow`), Activity Breakdown DonutChart, and Recent Transactions (`GET /api/transactions/me`).
- **Admin (`/admin`)**: `AdminDashboard.tsx` displays Transfer Volume, Registered Accounts, Success Rate, Suspicious Alerts (`GET /api/analytics/overview`), Platform Transaction Volume (`GET /api/analytics/transactions/trends`), Status Distribution (`GET /api/analytics/transactions/status`), and recent platform transactions (`GET /api/transactions/history`).
- **Analyst (`/analyst`)**: `AnalystDashboard.tsx` displays Aggregate Volume, Average Transfer, Period Comparison (`GET /api/analytics/comparison`), Monitoring Alerts (`GET /api/analytics/fraud/overview`), and aggregate charts without personal customer account balances or transfers.

## INR Currency & Privacy
- `src/utils/formatCurrency.ts` formats all monetary values in Indian Rupees (`en-IN`, `₹1,25,000.00`) with `tabular-nums`.
- `usePrivacyMode` hides/reveals all monetary figures across cards, charts, tables, and account details.
