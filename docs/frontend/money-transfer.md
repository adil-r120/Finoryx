# Three-Step Money Transfer Workflow

- **Route**: `/transfer` (`TransferMoneyPage.tsx`), restricted to `CUSTOMER`.
- **Step 1 — Enter Details**: `TransferForm.tsx` validates recipient account ID (positive integer, self-transfer blocked) and INR amount (positive, up to 2 decimal places, bounded by available balance) using React Hook Form + Zod (`createTransferSchema`).
- **Step 2 — Review**: `TransferReview.tsx` displays masked source/recipient references, available balance, and exact transfer amount.
- **Step 3 — Confirmation**: Submits `POST /api/transactions/transfer` with a `crypto.randomUUID()` `Idempotency-Key` header (`retry: false`).
  - **Success**: Invalidates `account-balance`, `transactions`, `customer-profile`, `customer-cash-flow`, and `financial-overview` TanStack Query caches.
  - **Network Interruption**: Displays `"Transfer status could not be confirmed."` and preserves the same `Idempotency-Key` for safe retry or checking `/transactions`.
