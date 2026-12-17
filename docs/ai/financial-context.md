# Authorized Financial Context & Role Scoping

`FinancialContextService` enforces role-based data boundaries before any context is assembled or sent to Gemini.

## Role Access Matrix

| Role | Allowed Intents | Data Scope |
| --- | --- | --- |
| `CUSTOMER` | `BALANCE_INQUIRY`, `TRANSACTION_HISTORY`, `TOTAL_SENT`, `TOTAL_RECEIVED`, `INCENTIVE_SUMMARY`, `CASH_FLOW`, `MONTHLY_SUMMARY`, `FINANCIAL_COMPARISON`, `TRANSACTION_TRENDS`, `FRAUD_EXPLANATION`, `FRAUD_SUMMARY`, `HELP` | Strictly own `financialAccountId` from `AuthenticatedUser` (personal comparisons, trends, overview, and alerts only; platform-wide analytics denied with `403`) |
| `ANALYST` | `PLATFORM_OVERVIEW`, `TRANSACTION_TRENDS`, `TRANSACTION_STATUS`, `REJECTION_ANALYSIS`, `CUSTOMER_ACTIVITY`, `CUSTOMER_SEGMENT`, `FRAUD_SUMMARY`, `FRAUD_EXPLANATION`, `FINANCIAL_COMPARISON`, `MONTHLY_SUMMARY`, `HELP` | Aggregate & anonymized platform metrics only |
| `ADMIN` | All analytics, fraud, platform, and customer-aggregate intents; personal account intents when linked | Full platform aggregate + own linked account (if any) |

## PII Minimization

- Usernames, email addresses, JWTs, password hashes, and raw account secrets are never included in the Gemini prompt payload.
- Prompt context contains only anonymized labels, counts, dates, and `BigDecimal` totals formatted to 2 decimal places.
