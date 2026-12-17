# Assistant Security & Privacy

## Read-Only Financial Boundaries

Finoryx AI is strictly read-only. It never executes transfers, modifies balances, changes roles, or approves transactions.

## Privacy Mode Integration

When `usePrivacyMode().hidden` is enabled:
- Assistant and user messages are concealed behind an explicit **Reveal** control.
- The **Copy** action is disabled until the user explicitly reveals the message.
- Conversation titles in `ConversationHistory` and `AssistantPage` are masked as `Private financial conversation` / `Financial Conversation`, and history search is disabled.

## XSS, Credential & Session Protections

- Assistant responses are rendered as plain text (`whitespace-pre-wrap`) with zero `dangerouslySetInnerHTML`.
- `ChatComposer` and `AssistantContext` reject JWT-like tokens or API key patterns before submission and remind users: `"Never share passwords, PINs or verification codes."`
- Logging out or switching user identities immediately aborts pending requests and clears `AssistantContext` and TanStack Query caches.
