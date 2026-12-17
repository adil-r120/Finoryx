# Security Audit Dashboard (`/admin/security-logs`)

## Overview

The **Security Activity** workspace (`/admin/security-logs`) is restricted to `ADMIN` users and displays immutable authentication, authorization, and account-status audit records.

## Backend Endpoints

- `GET /api/admin/security-audits/summary` — Aggregate counts (`loginSuccessCount`, `loginFailedCount`, `accessDeniedCount`, `accountStatusChangeCount`, `passwordChangedCount`, `logoutCount`) and `dailyActivity` time series.
- `GET /api/admin/security-audits` — Paginated and filtered audit records (`eventType`, `outcome`, `search`, `startDate`, `endDate`).

## Features

- **Summary Cards (`SecuritySummaryCards`)**: Displays global event counts across all recorded audits rather than inferring totals from a single page.
- **Visualizations (`LoginActivityChart`)**: Bar charts comparing daily successful vs. failed sign-in events and overall event distribution.
- **Human-Readable Event Labels**: Translates `LOGIN_SUCCESS` (`Successful sign-in`), `LOGIN_FAILED` (`Failed sign-in`), `ACCESS_DENIED` (`Access denied`), `PASSWORD_CHANGED` (`Password changed`), `ACCOUNT_DEACTIVATED` (`Account deactivated`), `ACCOUNT_ACTIVATED` (`Account activated`), `REGISTER` (`Account registered`), and `LOGOUT` (`Signed out`).
- **Details Drawer (`SecurityEventDrawer`)**: Displays immutable event reference (`SEC-...`), timestamp, user reference, outcome, and reason category without exposing tokens, passwords, or delete actions.
