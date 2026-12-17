# AI Financial Assistant REST API

Base path: `/api/assistant` (requires `Authorization: Bearer <JWT>`).

## Endpoints

### 1. `POST /api/assistant/chat`
Ask a natural-language financial question.

Request:
```json
{
  "message": "What is my balance?",
  "conversationId": "optional-uuid"
}
```

Response (`200 OK`):
```json
{
  "conversationId": "uuid",
  "intent": "BALANCE_INQUIRY",
  "responseMode": "LOCAL_DATA",
  "answer": "Your current account balance is 1500.00.",
  "insights": [],
  "suggestedQuestions": ["Show my recent transactions"],
  "timestamp": "2026-12-17T09:00:00Z"
}
```

Errors: `400` (blank/oversized message), `401` (unauthenticated), `403` (role not permitted for intent), `429` (rate limit exceeded).

### 2. `GET /api/assistant/status`
Returns `{ "geminiEnabled", "model", "mode" }` (`AI_ASSISTED_WITH_FALLBACK` or `LOCAL_FALLBACK`).

### 3. `GET /api/assistant/suggestions`
Returns role-tailored `SuggestedQuestionResponse`.

### 4. `GET /api/assistant/conversations?page=0&size=20`
Lists paginated conversations owned by the authenticated user.

### 5. `GET /api/assistant/conversations/{conversationId}`
Retrieves a specific conversation owned by the authenticated user (`404` if not found or owned by another user).

### 6. `DELETE /api/assistant/conversations/{conversationId}`
Deletes a specific conversation owned by the authenticated user.
