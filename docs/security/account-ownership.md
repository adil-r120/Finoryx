# Financial Account Ownership (`AccountAccessService`)

- Authentication identity (`AppUser`) is stored separately from financial accounts (`UserRecord`).
- Public registration always creates a `CUSTOMER` linked to a brand-new `UserRecord` with `0.00` balance—clients can never supply `financialAccountId` or `role`.
- `POST /api/transactions/transfer` derives `senderId` exclusively from the authenticated user's `financialAccountId`.
- `Idempotency-Key` headers are scoped per user (`u{userId}:{key}`) so one customer can never inspect or collide with another customer's transaction result.
- Legacy routes (`GET /balance?userId=`, `POST /api/transactions`, `GET /api/fraud/transactions/{id}`) enforce ownership via `AccountAccessService`.
