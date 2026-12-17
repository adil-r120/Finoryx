# Frontend-Backend API Integration

## Endpoints Used in Phase 7.1
- `POST /api/auth/register` — `{ username, email, password, confirmPassword }`
- `POST /api/auth/login` — `{ identifier, password }`
- `POST /api/auth/logout` — Revokes active JWT server-side
- `GET /api/auth/me` — Authoritative authenticated `UserProfile`
- `GET /api/accounts/me/balance` — Customer's linked `Balance` (`{ amount }`)

## Error Normalization (`src/utils/getErrorMessage.ts`)
- Maps HTTP `401`, `403`, `429`, `5xx`, and network failures to user-friendly messages without exposing raw stack traces or tokens.
