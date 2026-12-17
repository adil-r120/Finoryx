# MidasCore 2.0 — Project Structure

## Overview
MidasCore 2.0 follows a clean, layered Spring Boot architecture under the base package `com.jpmc.midascore`. Each package has a single, clear responsibility.

```text
src/main/java/com/jpmc/midascore/
├── MidasCoreApplication.java          # Spring Boot entry point
├── component/
│   ├── DatabaseConduit.java           # Data access facade over JPA repositories
│   ├── IncentiveClient.java           # HTTP client for external Incentive API with 0.00 fallback
│   └── TransactionListener.java       # Kafka consumer for topic "trader-updates"
├── config/
│   └── RestTemplateConfig.java        # RestTemplate bean with 5000ms connect/read timeouts
├── controller/
│   ├── BalanceController.java         # Legacy GET /balance?userId={id} endpoint
│   └── DashboardApiController.java    # REST API (/api/*) for dashboard and transactions
├── dto/
│   ├── ApiErrorResponse.java          # Standard JSON error payload
│   ├── TransactionRequest.java        # REST request DTO using BigDecimal
│   └── TransactionResponse.java       # REST response DTO with transactionId and balances
├── entity/
│   ├── TransactionAuditRecord.java    # Audit table for REJECTED and FAILED attempts
│   ├── TransactionRecord.java         # Settled transaction ledger entity
│   ├── TransactionStatus.java         # Enum: PENDING, SUCCESS, REJECTED, FAILED
│   └── UserRecord.java                # Account entity with BigDecimal balance and @Version
├── exception/
│   ├── AccountNotFoundException.java
│   ├── ConcurrentTransactionException.java
│   ├── DuplicateTransactionException.java
│   ├── GlobalExceptionHandler.java    # @RestControllerAdvice centralized error mapping
│   ├── InsufficientBalanceException.java
│   └── InvalidTransactionException.java
├── foundation/
│   ├── Balance.java                   # Legacy balance response contract
│   ├── Incentive.java                 # External incentive API response contract
│   └── Transaction.java               # Kafka message & incentive payload contract
├── repository/
│   ├── TransactionAuditRepository.java
│   ├── TransactionRepository.java
│   └── UserRepository.java
└── service/
    ├── SettlementService.java         # @Transactional atomic ledger settlement bean
    ├── TransactionAuditService.java   # REQUIRES_NEW audit persistence for failed attempts
    ├── TransactionService.java        # Orchestration, idempotency, retries, incentive call
    └── TransactionValidationService.java # Centralized validation rules
```

## Component Responsibilities

### `controller/`
- **`BalanceController`**: Serves `GET /balance?userId={id}` for backward compatibility with existing integration tests and clients. Returns `0.0f` if the user does not exist.
- **`DashboardApiController`**: Exposes `/api/users`, `/api/transactions/history` (with optional `page` and `size`), `/api/transactions/attempts` (optional `status` filter), `POST /api/transactions` (with optional `Idempotency-Key` header), and `POST /api/users/seed` (gated by `app.seed.enabled`).

### `service/`
- **`TransactionValidationService`**: Enforces all business and financial rules in one place (null checks, positive amounts, max 2 decimal places, max precision limit, non-self-transfer, account existence, solvency, and recipient overflow).
- **`TransactionService`**: Coordinates the transaction lifecycle—validates inputs, checks idempotency keys and duplicate IDs, calls `IncentiveClient` outside any database transaction, and invokes `SettlementService` with bounded optimistic-lock retries (max 3 attempts).
- **`SettlementService`**: Executes the atomic `@Transactional` database write—re-fetches fresh accounts, re-validates solvency, debits sender, credits recipient (`amount + incentive`), and saves `TransactionRecord`.
- **`TransactionAuditService`**: Uses `Propagation.REQUIRES_NEW` to persist `REJECTED` and `FAILED` attempts in `TransactionAuditRecord` so failure history survives settlement rollbacks.

### `component/`
- **`TransactionListener`**: Listens to Kafka topic `trader-updates` (`midas-group`), derives a deterministic `transactionId` (`kafka-{topic}-{partition}-{offset}`) for legacy messages without an ID, and delegates to `TransactionService`. Permanent validation errors are logged and skipped without stalling the consumer.
- **`IncentiveClient`**: Sends `POST` requests to `services.incentive-api.url`, validates HTTP status and response body, rounds valid rewards with `RoundingMode.HALF_UP`, and falls back to `0.00` on any error or timeout.
- **`DatabaseConduit`**: Wraps `UserRepository`, `TransactionRepository`, and `TransactionAuditRepository` for clean access.

### `exception/`
- **`GlobalExceptionHandler`**: Translates domain exceptions into consistent `ApiErrorResponse` JSON payloads (`400`, `404`, `409`, `422`, `500`) without leaking stack traces or SQL details.
