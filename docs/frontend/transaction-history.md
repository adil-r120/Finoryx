# Transaction History & Details Drawer

- **Route**: `/transactions` (`TransactionsPage.tsx`), accessible to `CUSTOMER` (own transactions via `GET /api/transactions/me`) and `ADMIN` (bounded history via `GET /api/transactions/history`).
- **Filtering & Pagination**: Client-side filtering over authorized records by Transaction ID/account reference, Status (`Successful`, `Rejected`, `Failed`, `Pending`), Direction (`Incoming`, `Outgoing`), and Date Range, with selectable page sizes (`10`, `25`, `50`).
- **Details Drawer**: `TransactionDetailsDrawer.tsx` shows Transaction ID with copy button, masked sender/recipient references (`MC-••••-XXXX`), incentive, timestamps, and failure reason with `Escape` key support.
- **CSV Export**: `src/utils/exportTransactions.ts` exports filtered authorized records with formula-injection neutralization (`'=` / `'+` / `'-` / `'@`).
