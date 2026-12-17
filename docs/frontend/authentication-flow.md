# Frontend Authentication & JWT Flow

## In-Memory JWT Strategy
- Access tokens are stored **only in JavaScript memory** (`accessTokenMemory` inside `src/services/apiClient.ts`).
- Tokens are **never** written to `localStorage`, `sessionStorage`, or URLs.
- Refreshing the browser clears memory and requires signing in again (matching the backend's stateless JWT without refresh tokens).

## Request & Lifecycle Flow
1. User submits credentials (`identifier`, `password`) to `POST /api/auth/login`.
2. Frontend stores `accessToken` in memory and calls `GET /api/auth/me` as the authoritative identity source.
3. Axios request interceptor attaches `Authorization: Bearer <token>` and an `AbortController` signal.
4. On logout (`POST /api/auth/logout`) or HTTP `401` on protected endpoints, pending requests are aborted, `accessTokenMemory` is cleared, `queryClient.clear()` wipes cached queries, and the user is routed to `/login` or `/session-expired`.
