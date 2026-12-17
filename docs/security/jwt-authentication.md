# JWT Authentication & Revocation

## Claims (`JwtService`)
- `sub`: `AppUser.id`
- `role`: `ADMIN`, `CUSTOMER`, or `ANALYST`
- `iat` / `exp`: Issued time and 30-minute (`1800s`) expiration
- `jti`: Unique UUID token identifier
- `iss` / `aud`: `midascore` / `midascore-api`
- `tokenVersion`: Incremented on password change or account status change
- `instanceId`: Per-JVM-startup UUID so tokens from before an in-memory H2 restart are never accepted against newly recreated accounts

## Token Invalidation
1. **Logout (`POST /api/auth/logout`)**: Stores `jti` + `expiresAt` in `revoked_tokens`.
2. **Password Change (`PUT /api/profile/password`)**: Increments `AppUser.tokenVersion`, immediately invalidating all prior tokens.
3. **Account Deactivation (`PATCH /api/admin/users/{id}/status`)**: Increments `tokenVersion` and sets `enabled=false` so old tokens stay invalid even if reactivated later.
4. **H2 Restart Protection**: `instanceId` rejects tokens minted by a previous JVM run.
