# Assistant API Integration

## Backend Endpoints

All assistant requests flow through the Spring Boot backend via the authenticated Axios client (`apiClient.ts`) with the in-memory `Bearer` JWT:

- `POST /api/assistant/chat` (`75s` assistant-specific timeout, `AbortController` support, zero automatic retries)
- `GET /api/assistant/status` (`staleTime: 60s`, no polling)
- `GET /api/assistant/suggestions`
- `GET /api/assistant/conversations`
- `GET /api/assistant/conversations/{conversationId}`
- `DELETE /api/assistant/conversations/{conversationId}`

The React frontend never calls Google Gemini directly and never holds a Gemini API key.

## Response Mode Labels

| Backend `responseMode` | UI Label | Meaning |
| :--- | :--- | :--- |
| `AI_ASSISTED` | `AI-assisted` | Confirmed Gemini-generated explanation |
| `LOCAL_DATA` | `Account data` | Deterministic backend financial response |
| `FALLBACK` | `Local summary` | Fallback summary (`"AI explanations are temporarily unavailable."`) |
| `NO_DATA` | `No activity data` | No matching activity in the requested window |
| `UNSUPPORTED` | `Unsupported` | Out-of-scope or unauthorized request explanation |
| `CLARIFICATION` | `Clarification` | Backend clarification prompt |

## Long-Running Requests & Error Handling

- Progressive loading phases (`Preparing your response...` -> `Retrieving financial information...` -> `This is taking longer than expected.`) with a **Stop waiting** `AbortController` button.
- Maps HTTP `400`, `401`, `403`, `404`, `429` (respecting numeric `Retry-After` headers), `500`, `503`, and network errors to concise user messages while preserving unsent drafts.
