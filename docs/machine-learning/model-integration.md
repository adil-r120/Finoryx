# Spring Boot & FastAPI Integration

## Communication Architecture

```mermaid
sequenceDiagram
    autonumber
    participant Client as REST / Kafka
    participant TS as TransactionService
    participant FD as FraudDetectionService
    participant API as FastAPI (:8000 /predict)
    participant SS as SettlementService (@Transactional)
    participant DB as H2 Database

    Client->>TS: Submit transaction
    TS->>TS: Validate & check idempotency
    TS->>FD: evaluateOutsideTransaction() [Outside @Transactional]
    alt fraud.detection.enabled = true
        FD->>API: POST /predict (1s connect, 2s read timeout)
        alt Valid score
            API-->>FD: {riskScore, riskLevel, suspicious}
        else Timeout / Error / Unavailable
            FD-->>FD: Record UNAVAILABLE (no fake 0.0 score)
        end
    else fraud.detection.enabled = false
        FD-->>FD: Record NOT_EVALUATED
    end
    TS->>SS: settleTransaction() [@Transactional]
    SS->>DB: Atomic debit, credit, TransactionRecord
    TS->>FD: savePredictionIfAbsent() -> fraud_predictions
```

## Monitoring Mode Guarantees
- ML predictions **never** block or alter `BigDecimal` settlement amounts in Phase 3.
- External HTTP calls to FastAPI run **outside** `@Transactional` with strict timeouts (`1000ms` connect, `2000ms` read).
- `fraud_predictions.transaction_id` has a `UNIQUE` constraint so retries never create duplicate alerts.
- Endpoints exposed by `FraudController`:
  - `GET /api/fraud/predictions` (paginated, filterable by `riskLevel` or `status`)
  - `GET /api/fraud/alerts` (paginated `suspicious=true` alerts)
  - `GET /api/fraud/summary` (counts by status & alerts)
  - `GET /api/fraud/transactions/{transactionId}`
