# Authentication & Profile API Reference

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a `CUSTOMER` + new `0.00` financial account (`201`) |
| `POST` | `/api/auth/login` | Public | Authenticate by username or email; returns Bearer JWT (`200`, `401`, `429`) |
| `POST` | `/api/auth/logout` | Authenticated | Revoke current JWT `jti` (`200`) |
| `GET` | `/api/auth/me` | Authenticated | Current user profile (`200`) |
| `GET` | `/api/profile` | Authenticated | Current user profile (`200`) |
| `PUT` | `/api/profile/password` | Authenticated | Change password and invalidate existing tokens (`200`) |
| `GET` | `/api/accounts/me/balance` | `CUSTOMER` / `ADMIN` | Balance of owned financial account (`200`) |
| `POST` | `/api/transactions/transfer` | `CUSTOMER` / `ADMIN` | Transfer from owned account (`senderId` derived server-side) |
| `GET` | `/api/transactions/me` | `CUSTOMER` / `ADMIN` | Settled transactions involving owned account |
