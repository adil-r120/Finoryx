# Financial Analytics Dashboard

## Overview

The **Financial Analytics** view (`/analytics`) provides role-scoped financial intelligence for `CUSTOMER`, `ANALYST`, and `ADMIN` users, built on top of the Phase 4 Spring Boot analytics APIs.

## Role-Scoped Data & Endpoints

| Role | Scope | Backend Endpoints Used |
| :--- | :--- | :--- |
| `CUSTOMER` | Own financial account only (derived from JWT `accountId`) | `GET /api/analytics/customers/{id}`, `GET /api/analytics/customers/{id}/cashflow`, `GET /api/analytics/trends`, `GET /api/analytics/comparison` |
| `ANALYST`, `ADMIN` | Platform-wide financial aggregation | `GET /api/analytics/overview`, `GET /api/analytics/trends`, `GET /api/analytics/comparison`, `GET /api/analytics/cash-flow` |

## Key Visual Modules

1. **KPI Summary Cards**
   - **Customer**: Net Flow, Total Incoming (emerald), Total Outgoing (indigo), Total Incentives (purple) with `en-IN` INR formatting (`₹`) and privacy masking (`usePrivacyMode`).
   - **Admin / Analyst**: Total Transaction Volume, Success Rate (`%`), Rejected Volume, and Total Incentives Distributed.

2. **Transaction Trend Chart (`TransactionTrendChart`)**
   - Supports **Daily**, **Weekly**, and **Monthly** intervals.
   - Toggles between **Value (`₹`)** and **Count** metrics, and between **Area** and **Line** chart modes.

3. **Period-over-Period Comparison (`FinancialComparisonPanel`)**
   - Compares the current reporting period against the previous period for transaction volume, transaction count, incoming/outgoing flow, and incentives with directional percentage deltas.

4. **Transaction Performance (`TransactionPerformance`)** *(Admin / Analyst)*
   - Displays settled vs. rejected transaction breakdown and categorized rejection reasons (`RejectionCategoryDto`).

5. **CSV Export**
   - Exports visible analytics series with formula-injection neutralization (`'`, `+`, `-`, `=`, `@`, tab/CR).
