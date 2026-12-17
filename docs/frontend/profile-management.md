# Profile & Password Management (`/profile`)

## Overview

The **My Profile** page (`/profile`) is available to `CUSTOMER`, `ADMIN`, and `ANALYST` roles and fetches verified identity data from `GET /api/profile` (falling back to the authenticated `/api/auth/me` session object while refreshing).

## Displayed Information

- Avatar initials, username, registered email, role, account status (`Active` / `Disabled`), linked financial account reference (when applicable), account creation date, and last successful sign-in.
- Only backend-provided fields are displayed; unsupported fields (phone, address, KYC, credit score) are never fabricated.

## Password Change (`ChangePasswordForm`)

- Integrates `PUT /api/profile/password` with Zod validation (`changePasswordSchema.ts`): current password required, new password 8–72 UTF-8 bytes (BCrypt limit), confirmation match, and new password distinct from current password.
- On success, `logout()` clears the in-memory JWT, cancels pending requests, clears TanStack Query and Finoryx AI state, and redirects to `/login` with a confirmation message.
