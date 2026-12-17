# Application Settings (`/settings`)

## Overview

The **Settings** page (`/settings`) provides a unified preferences and security hub for `CUSTOMER`, `ADMIN`, and `ANALYST` users.

## Sections

1. **Appearance (`AppearanceSettings`)**: Light, Dark, and System theme modes via `ThemeContext`, plus a **Compact sidebar** switch (`midascore-sidebar-compact`) that synchronizes with `DashboardLayout`.
2. **Financial Privacy (`PrivacySettings`)**: Reuses `usePrivacyMode()` (`midascore-privacy`) to mask account balances, dashboard KPIs, and Finoryx AI financial responses.
3. **Security**: Displays current account status, sign-out button, and `ChangePasswordForm`.
4. **Application Information**: Read-only release metadata (`Finoryx 2.0`, `1.0.0`) and active platform capabilities (`Ledger`, `Analytics`, `ML Risk`, `Finoryx AI`).
