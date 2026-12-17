# Analytics REST API Reference (Phase 4)

All endpoints are restricted to local development CORS (`http://localhost:33400`, `http://127.0.0.1:33400`) until Phase 5 authentication is added.

| Method | Endpoint | Key Query Params | Description |
|---|---|---|---|
| `GET` | `/api/analytics/overview` | `startDate`, `endDate` | Platform-wide financial & attempt overview |
| `GET` | `/api/analytics/transactions/trends` | `startDate`, `endDate`, `interval` (`DAILY`/`WEEKLY`/`MONTHLY`) | Zero-filled chronological volume & counts |
| `GET` | `/api/analytics/transactions/status` | `startDate`, `endDate` | Success/rejection/failure breakdown |
| `GET` | `/api/analytics/transactions/rejection-reasons` | `startDate`, `endDate` | Categorized rejection counts |
| `GET` | `/api/analytics/customers/{userId}/profile` | `startDate`, `endDate` | Unified Customer 360 profile (`404` if unknown) |
| `GET` | `/api/analytics/customers/{userId}/cash-flow` | `startDate`, `endDate`, `interval` | Incoming/outgoing/incentives/net flow |
| `GET` | `/api/analytics/customers/segments` | `startDate`, `endDate` | Activity segmentation summary |
| `GET` | `/api/analytics/customers/top` | `startDate`, `endDate`, `limit` (`1..100`), `sortBy` | Deterministic customer ranking |
| `GET` | `/api/analytics/fraud/overview` | `startDate`, `endDate` | Monitoring coverage, suspicious rate & volume |
| `GET` | `/api/analytics/fraud/trends` | `startDate`, `endDate`, `interval` | Chronological fraud monitoring trends |
| `GET` | `/api/analytics/fraud/risk-distribution` | `startDate`, `endDate` | Counts across `LOW`/`MEDIUM`/`HIGH`/`UNKNOWN`/`NOT_EVALUATED` |
| `GET` | `/api/analytics/comparison` | `startDate`, `endDate`, `comparisonType` | Period-over-period growth comparison |

## Error Response (`HTTP 400` / `404`)
```json
{
  "timestamp": "2026-12-17T08:30:00Z",
  "status": 400,
  "error": "INVALID_TRANSACTION",
  "message": "startDate cannot be after endDate.",
  "path": "/api/analytics/overview"
}
```
