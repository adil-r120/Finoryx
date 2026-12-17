# Floating Finoryx AI Assistant

## Launcher (`AssistantButton`)

- Positioned in the bottom-right corner (`bottom-6 right-6` on desktop, `bottom-5 right-5` on mobile) with tooltip `"Ask Finoryx AI"`.
- Hidden on public/error routes (`/login`, `/register`, `/session-expired`, `/unauthorized`), on `/assistant`, and during sensitive transfer confirmation (`TransferMoneyPage` `REVIEW` step).

## Floating Panel (`AssistantPanel`)

- **Desktop**: Compact `420px × min(600px, calc(100vh - 5rem))` panel with rounded corners, light/dark theme support, `Escape` key dismissal, New Conversation, Expand to `/assistant`, and Close controls.
- **Mobile**: Opens as a full-screen overlay (`fixed inset-0`) so the composer and messages remain comfortable on narrow screens.

## Contextual Actions

Pages including `CustomerDashboard`, `FinancialAnalyticsPage`, `MyRiskAlertsPage`, and `TransactionsPage` provide contextual actions (e.g., `"Summarize my activity"`, `"Explain these trends"`, `"Explain my alerts"`, `"Summarize recent transfers"`) that open Finoryx AI with a prefilled prompt without auto-submitting.
