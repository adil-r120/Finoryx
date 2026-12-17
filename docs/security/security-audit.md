# Security Audit Logging (`SecurityAuditService`)

`security_audits` records UTC timestamps (`Instant`), `userId`, `username`, `eventType`, `outcome`, and concise `reasonCode` using `Propagation.REQUIRES_NEW` so failed logins and denied access attempts survive rollbacks.

- **Tracked Events**: `REGISTER`, `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`, `PASSWORD_CHANGE`, `ACCOUNT_ACTIVATED`, `ACCOUNT_DEACTIVATED`, `ACCESS_DENIED`.
- **Never Stored**: Passwords, JWTs, signing keys, or full financial payloads.
