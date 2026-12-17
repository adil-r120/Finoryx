# Role Permissions & Endpoint Matrix

| Role | Permitted Operations | Restricted Operations |
|---|---|---|
| **CUSTOMER** | Own profile, password change, own balance (`/api/accounts/me/balance`, `/balance?userId=own`), own transfers (`/api/transactions/transfer`), own history (`/api/transactions/me`), own Customer 360 (`/api/analytics/customers/{own}/profile`, `/cash-flow`), own fraud prediction | Other customers' accounts, aggregate analytics, `/api/admin/**`, `/api/users/**` |
| **ANALYST** | Aggregate analytics (`/api/analytics/overview`, `/trends`, `/status`, `/rejection-reasons`, `/segments`, `/fraud/**`, `/comparison`), pseudonymized `/api/analytics/customers/top` | Transfers, balance edits, unrestricted Customer 360 profiles, `/api/admin/**` |
| **ADMIN** | All analytics, `/api/users`, `/api/transactions/history`, `/api/transactions/attempts`, `/api/fraud/**`, `/api/admin/users/**`, `/api/admin/security-audits`, `/api/users/seed` (when enabled) | Cannot deactivate self or last active `ADMIN`; cannot directly edit balances or delete financial history |
