# Admin API Reference (`ROLE_ADMIN`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/admin/users?page=0&size=20` | Paginated list of authentication identities (no `passwordHash`) |
| `GET` | `/api/admin/users/{id}` | Single user summary |
| `PATCH` | `/api/admin/users/{id}/status` | Activate/deactivate account (`{"enabled": false}`), incrementing `tokenVersion` |
| `GET` | `/api/admin/security-audits?page=0&size=20` | Paginated security audit events |
