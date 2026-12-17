# Frontend Performance Optimization

## Route-Based Code Splitting

`AppRoutes.tsx` lazy-loads 11 substantial feature pages via `React.lazy` + `Suspense` (with `PageLoading` skeleton fallback):
- `FinancialAnalyticsPage`, `CustomerSegmentsPage`, `CustomerDirectoryPage`, `CustomerProfilePage`
- `FraudMonitoringPage`, `MyRiskAlertsPage`
- `AssistantPage`
- `UserManagementPage`, `SecurityLogsPage`
- `ProfilePage`, `SettingsPage`

## Measured Bundle Comparison (`vite build`)

| Metric | Phase 7.4 (Monolithic) | Phase 7.5 (Lazy-Loaded) |
| :--- | :--- | :--- |
| **Main Entry JS** | `1,352.13 kB` (`391.88 kB` gzip) | `1,260.30 kB` (`373.44 kB` gzip) |
| **Lazy Route Chunks** | None | 11 route chunks (`3.94 kB` to `31.13 kB` raw) |

## Query & Rendering Optimizations

- **TanStack Query Caching**: `staleTime` configured (`15s`–`60s`) on analytics, admin directory, security audits, and assistant status without unnecessary background polling.
- **Query Key Isolation**: All query keys include `user?.id` and `queryClient.clear()` runs on login/logout.
- **Chart Rendering**: Recharts `isAnimationActive={false}` on pie/bar charts eliminates render lag and ensures immediate paint.
