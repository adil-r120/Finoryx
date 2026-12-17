# Prompt Engineering & Response Validation

## System Prompt

Stored in `src/main/resources/prompts/financial-assistant.txt`:

- Instructs Gemini to act strictly as a read-only financial assistant.
- Prohibits inventing numbers, currencies, or transaction records not present in the provided JSON context.
- Enforces concise JSON output matching `{summary, explanation, insights, suggestedQuestions}`.

## Hallucination & Safety Guard (`AiResponseValidator`)

Every Gemini response is validated before reaching the user:

1. **Schema Check**: Requires non-blank `summary` and `explanation` within `1500` characters.
2. **XSS & SQL Guard**: Rejects `<script`, `<iframe`, `javascript:`, `onerror=`, `onload=`, `drop table`, `delete from`, `insert into`, `select * from`.
3. **Numeric Grounding Check**: Extracts numeric tokens from `summary`, `explanation`, and `insights` and verifies they appear in the deterministic `allowedNumbers` set derived from the database context. Any ungrounded number triggers fallback to the verified deterministic answer.
