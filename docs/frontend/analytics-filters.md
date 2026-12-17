# Analytics Filters & Reporting Periods

## Supported Presets

`AnalyticsFilters` provides consistent reporting-period controls across Financial Analytics, Customer 360, Customer Segments, and Fraud Monitoring:
- **7 Days** (`7d`)
- **30 Days** (`30d`, default)
- **90 Days** (`90d`)
- **Custom Range** (`custom`, with `startDate` and `endDate` pickers)

## Timezone Handling

All preset windows are resolved in `Asia/Kolkata` (`formatReportingPeriod.ts`) to align with `en-IN` INR formatting and the backend `AnalyticsDateService` reporting boundary conventions.

## Interval Controls

Where supported by backend trend endpoints (`/api/analytics/trends`, `/api/analytics/fraud/trends`), `AnalyticsFilters` exposes:
- `DAILY`
- `WEEKLY`
- `MONTHLY`
