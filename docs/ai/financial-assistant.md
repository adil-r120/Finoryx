# AI Financial Assistant Architecture

## Overview

The MidasCore 2.0 AI Financial Assistant provides a read-only, role-scoped natural-language interface over existing transaction, analytics, and fraud monitoring services.

## Design Principles

1. **Read-Only Access**: The assistant never executes transfers, alters balances, or modifies user roles.
2. **Database-First Grounding**: Financial numbers are always computed by deterministic Java services (`FinancialAnalyticsService`, `CustomerAnalyticsService`, `FraudAnalyticsService`, `DatabaseConduit`) before calling Gemini.
3. **Structured Output & Validation**: Gemini receives only sanitized, PII-free numeric context and must return structured JSON validated by `AiResponseValidator`.
4. **Deterministic Fallback**: When `GEMINI_ENABLED=false`, `GEMINI_API_KEY` is missing, or Gemini fails/times out/hallucinates, the assistant returns a verified deterministic answer (`LOCAL_DATA` or `FALLBACK`).

## Request Flow

```text
AuthenticatedUser + ChatRequest
  -> FinancialAssistantService (per-user 10 req/min rate limit)
  -> ConversationService (load or create ChatConversation)
  -> FinancialIntentService (prompt-injection check + English/Hinglish intent + date range)
  -> FinancialContextService (role-scoped authorization + deterministic data fetch)
  -> GeminiClient (optional HTTPS call with x-goog-api-key + JSON schema)
  -> AiResponseValidator (XSS/SQL/length + invented-number guard)
  -> ChatResponse (AI_ASSISTED | LOCAL_DATA | FALLBACK | UNSUPPORTED | NO_DATA)
```
