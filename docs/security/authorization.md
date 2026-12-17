# Authorization & Security Configuration

```mermaid
flowchart TD
    REQ["HTTP Request + Authorization: Bearer JWT"] --> SFC["SecurityFilterChain (STATELESS)"]
    SFC --> DEC["JwtDecoder (Signature, Exp, Iss, Aud, jti, tokenVersion, instanceId, enabled)"]
    DEC -->|Invalid / Missing| E401["401 UNAUTHORIZED (SecurityErrorHandler)"]
    DEC -->|Valid| RBAC{"Role & Route Check"}
    RBAC -->|Denied| E403["403 ACCESS_DENIED + SecurityAuditRecord"]
    RBAC -->|Allowed| OWN["AccountAccessService (Ownership Check)"]
    OWN -->|Mismatch| E403
    OWN -->|Match| CTRL["Controller -> Service"]
```

## Security Decisions
- **Stateless Bearer JWT**: No server-side HTTP sessions or browser auth cookies; CSRF is disabled specifically for these stateless Bearer endpoints.
- **Deny by Default**: `anyRequest().authenticated()` after explicit `permitAll()` only on `POST /api/auth/register`, `POST /api/auth/login`, and the static dashboard shell (`/`).
- **H2 Console Disabled**: `spring.h2.console.enabled=false` in `application.yml`.
- **Same-Origin / Restricted Dev CORS**: Wildcard `*` CORS is never used.
