# Role-Based Navigation & Routing

Centralized in `src/config/navigation.ts` and enforced via `ProtectedRoute` and `RoleRoute`:

- **`CUSTOMER`** (`/customer`): Overview (live balance via `GET /api/accounts/me/balance`); upcoming modules (Transactions, Transfer Money, My Analytics, Financial Activity, Risk Alerts, AI Assistant, Profile, Settings) marked `Soon`.
- **`ADMIN`** (`/admin`): Overview; upcoming modules (Transactions, Accounts, Financial Analytics, Customer 360, Fraud Monitoring, AI Assistant, User Management, Security Logs, Settings) marked `Soon`.
- **`ANALYST`** (`/analyst`): Overview; upcoming modules (Financial Analytics, Transaction Trends, Customer Segments, Fraud Analytics, Reports, AI Assistant, Profile, Settings) marked `Soon`.

Attempting to access another role's route renders `UnauthorizedPage` while keeping the valid session intact.
