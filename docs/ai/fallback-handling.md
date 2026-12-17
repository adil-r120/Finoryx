# Fallback Handling & Response Modes

The assistant returns an explicit `responseMode` on every `ChatResponse`:

| Response Mode | Meaning |
| --- | --- |
| `AI_ASSISTED` | Gemini generated a structured summary that passed `AiResponseValidator`. |
| `LOCAL_DATA` | Gemini is disabled (`GEMINI_ENABLED=false`) or no API key is configured; deterministic Java service answer returned. |
| `FALLBACK` | Gemini was enabled, but the call failed, timed out, returned blocked/empty output, or failed validation; verified deterministic answer returned. |
| `UNSUPPORTED` | Question was blocked as prompt-injection/prohibited or outside supported financial intents. |
| `NO_DATA` | Query was valid and authorized, but no matching records exist in the requested period. |
