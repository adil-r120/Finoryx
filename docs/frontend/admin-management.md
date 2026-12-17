# Admin User Management (`/admin/users`)

## Overview

The **User Management** workspace (`/admin/users`) is restricted to `ADMIN` users and provides server-side paginated user directory browsing, summary metrics, identity inspection, and account activation/deactivation workflows.

## Backend Endpoints

- `GET /api/admin/users/summary` — Global counts (`totalUsers`, `activeUsers`, `disabledUsers`, `customerCount`, `adminCount`, `analystCount`).
- `GET /api/admin/users` — Server-side filtered & paginated user list (`page`, `size`, `role`, `enabled`, `search`, `sortBy`, `sortDir`).
- `GET /api/admin/users/{id}` — Single user summary.
- `PATCH /api/admin/users/{id}/status` — Account activation/deactivation (`{ enabled: boolean }`).

## Safeguards & UX Controls

- **Confirmation Dialog (`UserStatusDialog`)**: Requires explicit confirmation (`"Deactivate account?"` / `"Activate account?"`) before calling `PATCH /api/admin/users/{id}/status`. No optimistic status updates are applied prior to backend confirmation.
- **Last Admin & Self-Deactivation Protection**: Preserved on both the backend (`UserManagementService`) and UI (`UserTable` / `UserDetailsDrawer`).
- **Details Drawer (`UserDetailsDrawer`)**: Displays masked email, role, status, linked account reference, registration/last-login timestamps, and a Customer 360 link when applicable. Never exposes password hashes, JWTs, or `tokenVersion`.
