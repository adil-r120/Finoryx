# Google Gemini API Integration

## Configuration

Configured in `src/main/resources/application.yml` under `ai.gemini`:

- `enabled`: `${GEMINI_ENABLED:false}`
- `api-key`: `${GEMINI_API_KEY:}`
- `model`: `${GEMINI_MODEL:gemini-3.8-flash}`
- `base-url`: `${GEMINI_BASE_URL:https://generativelanguage.googleapis.com/v1beta/models}`
- `connect-timeout-ms`: `5000`
- `read-timeout-ms`: `20000`
- `max-output-tokens`: `500`
- `temperature`: `0.2`

## Transport & Security

- Uses a dedicated `RestTemplate` bean (`@Qualifier("geminiRestTemplate")`) from `GeminiConfig`.
- Authenticates via the `x-goog-api-key` HTTP header (never in URL query parameters or logs).
- Never forwards customer JWTs, passwords, emails, or raw account identifiers.
- Requests structured JSON via `generationConfig.responseMimeType = "application/json"` and `responseSchema`.

## Error Handling

`GeminiClient` treats HTTP 400/401/403/404/429/5xx, socket timeouts, empty candidates, and blocked safety responses as empty `Optional`, allowing `FinancialAssistantService` to return a deterministic `FALLBACK` response without failing the user request.
