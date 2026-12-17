# Financial Intent Classification

`FinancialIntentService` performs deterministic, zero-latency intent classification and date-range extraction.

## Supported Intents

| Intent | Trigger Examples (English & Hinglish) |
| --- | --- |
| `BALANCE_INQUIRY` | "What is my balance?", "Mera balance kitna hai? kitna paisa" |
| `TRANSACTION_HISTORY` | "Show recent transactions", "pichla transaction dikhao" |
| `TOTAL_SENT` | "How much did I send?", "kitna bheja" |
| `TOTAL_RECEIVED` | "How much did I receive?", "kitna mila" |
| `INCENTIVE_SUMMARY` | "How much incentive did I earn?", "reward", "cashback" |
| `CASH_FLOW` | "What is my net cash flow?" |
| `MONTHLY_SUMMARY` | "Give me my monthly summary" |
| `FINANCIAL_COMPARISON` | "Compare this month vs last month" |
| `CUSTOMER_ACTIVITY` | "Show customer activity" |
| `CUSTOMER_SEGMENT` | "Show customer segments" |
| `FRAUD_SUMMARY` | "Summarize suspicious transactions" |
| `FRAUD_EXPLANATION` | "Why was a transaction flagged?" |
| `TRANSACTION_STATUS` | "Show transaction success and failure rates" |
| `TRANSACTION_TRENDS` | "Show daily or monthly transaction trends" |
| `PLATFORM_OVERVIEW` | "Show platform overview" |
| `REJECTION_ANALYSIS` | "Show rejection reasons" |
| `HELP` | "What can you do?" |
| `UNSUPPORTED` | Prompt injections, write commands, out-of-scope questions |

## Follow-Up Context & Date Parsing

- Short follow-up questions (e.g., `"What about last month?"`) reuse `conversation.getLastIntent()`.
- Supports natural-language date phrases (`today`, `yesterday`, `this week`, `this month`, `last month`, `last 7 days`, `last 30 days`) and explicit `YYYY-MM-DD to YYYY-MM-DD` ranges.
