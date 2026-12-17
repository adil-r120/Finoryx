# Authentication Architecture

## Registration & Login Flows

```mermaid
sequenceDiagram
    autonumber
    participant Client
    participant AC as AuthController
    participant AS as AuthService
    participant DB as AppUser & UserRecord (H2)
    participant JWT as JwtService

    Client->>AC: POST /api/auth/register (username, email, password, confirmPassword)
    AC->>AS: register() [@Transactional]
    AS->>DB: Create UserRecord (0.00) + AppUser (CUSTOMER, BCrypt hash)
    DB-->>AS: Committed
    AS-->>Client: 201 Created (UserProfileResponse)

    Client->>AC: POST /api/auth/login (identifier, password)
    AC->>AS: login()
    AS->>AS: LoginAttemptService.checkAllowed() -> 429 if throttled
    AS->>DB: Lookup AppUser & passwordEncoder.matches()
    AS->>JWT: generateToken(user) [HS256, 30m, jti, tokenVersion, instanceId]
    AS-->>Client: 200 OK {accessToken, tokenType: Bearer, expiresIn: 1800}
```
