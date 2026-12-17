# Accessibility Review

## Implemented Controls

- **Semantic Landmarks & Headings**: `<main id="main-content">`, `<aside>`, `<nav>`, and `Skip to content` link across `DashboardLayout`.
- **Keyboard Navigation & Focus Management**:
  - `Escape` closes `UserDetailsDrawer`, `SecurityEventDrawer`, `UserStatusDialog`, `FraudDetailsDrawer`, `DeleteConversationDialog`, and `AssistantPanel`.
  - `UserDetailsDrawer` and `SecurityEventDrawer` restore focus to the triggering element on close.
  - Visible `focus-visible` outlines on buttons, switches, and inputs.
- **ARIA & Screen Reader Support**:
  - `role="dialog"` + `aria-modal="true"` on drawers and confirmation modals.
  - `role="switch"` + `aria-checked` on Appearance and Privacy switches.
  - `role="status"` + `aria-live="polite"` on loading indicators (`PageLoading`, `ChatLoadingIndicator`) and completed assistant responses (`ChatMessageList`).
- **Color & Status Independence**: Risk levels, account statuses, and security outcomes always pair color with explicit text badges (`Active`, `Disabled`, `Low`, `High`, `Failed sign-in`).

## Scope Note

Automated Vitest and Playwright checks do not by themselves constitute full WCAG certification; manual screen-reader testing is recommended before production release.
