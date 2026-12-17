# MidasCore 2.0 — Transaction Flow

## 1. Architecture Overview

```mermaid
flowchart TD
    REST["REST Client / Dashboard (POST /api/transactions)"] --> DAC["DashboardApiController"]
    KAFKA["Kafka Topic: trader-updates"] --> TL["TransactionListener"]

    DAC --> TS["TransactionService"]
    TL --> TS

    TS -->|1. Validate & Check Idempotency| TVS["TransactionValidationService"]
    TS -->|2. HTTP POST outside @Transactional| IC["IncentiveClient"]
    IC -->|Timeout / Error -> 0.00 Fallback| IS["Incentive Microservice (:8080)"]
    TS -->|3. Atomic DB Write w/ Retry| SS["SettlementService (@Transactional)"]
    TS -->|On Reject / Fail| TAS["TransactionAuditService (REQUIRES_NEW)"]

    SS --> DC["DatabaseConduit"]
    TAS --> DC
    DC --> DB[("H2 Database: UserRecord, TransactionRecord, TransactionAuditRecord")]
```

## 2. End-to-End Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    participant Client as REST Client / Kafka
    participant TS as TransactionService
    participant TVS as TransactionValidationService
    participant IC as IncentiveClient
    participant SS as SettlementService
    participant DB as H2 Database

    Client->>TS: Submit transaction (with Idempotency-Key or Kafka ID)
    TS->>TVS: validateTransaction(senderId, recipientId, amount)
    alt Invalid input (<=0, >2 decimals, self-transfer)
        TVS-->>TS: InvalidTransactionException
        TS->>DB: Record REJECTED in TransactionAuditRecord
        TS-->>Client: 400 Bad Request (or log & skip on Kafka)
    end

    TS->>DB: Check idempotencyKey / transactionId
    alt Duplicate with same payload
        DB-->>TS: Existing TransactionRecord
        TS-->>Client: Return existing result (no double debit)
    else Same Idempotency-Key with different payload
        TS-->>Client: 409 Conflict (DUPLICATE_TRANSACTION)
    end

    TS->>TVS: validateAccountsAndBalance()
    TS->>IC: calculateIncentive() [Outside @Transactional]
    IC-->>TS: Incentive amount (or 0.00 fallback)

    loop Up to 3 attempts on OptimisticLockException
        TS->>SS: settleTransaction() [@Transactional]
        SS->>DB: Re-fetch sender & recipient (@Version)
        SS->>SS: Re-validate solvency & overflow
        SS->>DB: Debit sender, credit recipient, save TransactionRecord
        DB-->>SS: Commit (or Rollback on failure)
    end
    SS-->>TS: Settled TransactionRecord (SUCCESS)
    TS-->>Client: 200 OK TransactionResponse
```

## 3. Key Reliability Guarantees
1. **No Self-Invocation Bypass**: `TransactionService` calls `SettlementService` (a separate Spring bean), ensuring Spring AOP's `@Transactional` proxy always wraps the database writes.
2. **External Calls Outside DB Locks**: `IncentiveClient.calculateIncentive()` runs before `@Transactional` begins so slow HTTP responses never hold database locks.
3. **Database-Level Duplicate Guard**: `transaction_id` and `idempotency_key` have `UNIQUE` constraints in `TransactionRecord`, preventing race-condition double settlements.
4. **Optimistic Locking**: `UserRecord.@Version` prevents lost updates; `TransactionService` retries `ObjectOptimisticLockingFailureException` up to 3 times using fresh database state.
5. **Rollback-Safe Audit**: `TransactionAuditService` uses `Propagation.REQUIRES_NEW` so `REJECTED` and `FAILED` audit rows persist even when a settlement transaction rolls back.
