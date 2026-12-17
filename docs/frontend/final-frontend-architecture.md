# Final Frontend Architecture & Route Inventory

## Folder Structure (`frontend/src/`)

- `components/common/`: `ErrorBoundary.tsx`, `PageLoading.tsx`
- `components/admin/`: `UserSummaryCards.tsx`, `UserFilters.tsx`, `UserTable.tsx`, `UserDetailsDrawer.tsx`, `UserStatusDialog.tsx`
- `components/security/`: `SecuritySummaryCards.tsx`, `LoginActivityChart.tsx`, `SecurityEventTable.tsx`, `SecurityEventDrawer.tsx`
- `components/profile/`: `ProfileHeader.tsx`, `ProfileInformation.tsx`, `ProfileSecurity.tsx`
- `components/settings/`: `AppearanceSettings.tsx`, `PrivacySettings.tsx`, `ChangePasswordForm.tsx`
- `components/assistant/`: `AssistantButton.tsx`, `AssistantPanel.tsx`, `AssistantHeader.tsx`, `AssistantStatus.tsx`, `AssistantWelcome.tsx`, `ChatComposer.tsx`, `ChatMessage.tsx`, `ChatMessageList.tsx`, `ChatLoadingIndicator.tsx`, `ConversationHistory.tsx`, `ConversationItem.tsx`, `SuggestedQuestions.tsx`, `FinancialInsightCard.tsx`, `ResponseSourceBadge.tsx`, `DeleteConversationDialog.tsx`
- `components/analytics/`, `components/charts/`, `components/customers/`, `components/fraud/`, `components/dashboard/`, `components/transactions/`, `components/transfers/`, `components/layout/`, `components/ui/`
- `pages/`: `auth/`, `dashboard/`, `transactions/`, `transfers/`, `accounts/`, `analytics/`, `customers/`, `fraud/`, `assistant/`, `admin/`, `profile/`, `settings/`, `errors/`
- `services/`, `hooks/`, `context/`, `types/`, `utils/`, `validation/`, `routes/`, `config/`

## Complete Route Inventory

| Page Name | Route | Allowed Roles | Backend API Dependencies |
| :--- | :--- | :--- | :--- |
| Login | `/login` | Public | `POST /api/auth/login`, `GET /api/auth/me` |
| Register | `/register` | Public | `POST /api/auth/register` |
| Session Expired | `/session-expired` | Public | — |
| Unauthorized | `/unauthorized` | Public | — |
| Customer Dashboard | `/customer` | `CUSTOMER` | `/api/accounts/me/balance`, `/api/analytics/customers/{id}/*`, `/api/transactions/me` |
| Transactions | `/transactions` | `CUSTOMER`, `ADMIN` | `/api/transactions/me`, `/api/transactions/history` |
| Transfer Money | `/transfer` | `CUSTOMER` | `/api/accounts/me/balance`, `POST /api/transactions/transfer` |
| My Analytics (360) | `/my-analytics` | `CUSTOMER` | `/api/analytics/customers/{id}/profile`, `/cash-flow` |
| Risk Alerts | `/risk-alerts` | `CUSTOMER` | `GET /api/fraud/me/alerts` |
| My Account | `/account` | `CUSTOMER` | `/api/auth/me`, `/api/accounts/me/balance` |
| Admin Dashboard | `/admin` | `ADMIN` | `/api/analytics/overview`, `/api/transactions/history` |
| Customer Directory | `/customers` | `ADMIN` | `/api/users`, `/api/analytics/customers/top` |
| Customer 360 Detail | `/customers/:userId` | `ADMIN` | `/api/analytics/customers/{id}/profile`, `/cash-flow` |
| User Management | `/admin/users` | `ADMIN` | `/api/admin/users`, `/users/summary`, `/users/{id}/status` |
| Security Logs | `/admin/security-logs` | `ADMIN` | `/api/admin/security-audits`, `/security-audits/summary` |
| Analyst Dashboard | `/analyst` | `ANALYST` | `/api/analytics/overview`, `/api/analytics/trends` |
| Customer Segments | `/segments` | `ADMIN`, `ANALYST` | `/api/analytics/customers/segments`, `/top` |
| Fraud Monitoring | `/fraud-monitoring` | `ADMIN`, `ANALYST` | `/api/analytics/fraud/*`, `/api/fraud/predictions` |
| Financial Analytics | `/analytics` | `CUSTOMER`, `ADMIN`, `ANALYST` | `/api/analytics/overview`, `/trends`, `/comparison`, `/customers/{id}/*` |
| Finoryx AI Assistant | `/assistant` | `CUSTOMER`, `ADMIN`, `ANALYST` | `/api/assistant/*` |
| My Profile | `/profile` | `CUSTOMER`, `ADMIN`, `ANALYST` | `GET /api/profile`, `PUT /api/profile/password` |
| Settings | `/settings` | `CUSTOMER`, `ADMIN`, `ANALYST` | `PUT /api/profile/password` |
