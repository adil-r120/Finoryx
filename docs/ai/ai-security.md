# AI Security Controls

1. **Authentication Required**: All `/api/assistant/**` endpoints require a valid HS256 JWT via Spring Security (`AccountAccessService.requireAuthenticatedUser()`).
2. **Prompt-Injection Guard**: `FinancialIntentService.isPromptInjectionOrProhibited()` blocks attempts to override instructions, reveal system prompts/API keys/secrets, elevate roles, transfer funds, execute SQL, or access other customers' records.
3. **Conversation Ownership**: `ConversationService` verifies `ownerUserId` on every `GET` and `DELETE` conversation request, returning `404` for cross-user access attempts.
4. **Bearer Token Redaction**: `ConversationService` redacts `Bearer ...` tokens before persisting user messages.
5. **Per-User Rate Limiting**: `FinancialAssistantService` enforces `ai.assistant.rate-limit-per-minute` (default `10` requests/minute/user), returning HTTP `429 Too Many Requests` via `TooManyRequestsException`.
6. **Input Bounds**: `ChatRequest` enforces `@NotBlank` and `@Size(max = 1000)`.
