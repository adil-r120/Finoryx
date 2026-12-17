# Finoryx — Database Relationships

## Entity-Relationship Diagram

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar name
        numeric balance
        bigint version
    }

    TRANSACTIONS {
        bigint id PK
        varchar transaction_id UK
        varchar idempotency_key UK
        varchar request_hash
        bigint sender_id FK
        bigint recipient_id FK
        numeric amount
        numeric incentive_amount
        varchar status
        timestamptz created_at
        timestamptz completed_at
        varchar failure_reason
    }

    TRANSACTION_AUDITS {
        bigint id PK
        varchar transaction_id
        bigint sender_id
        bigint recipient_id
        numeric amount
        varchar status
        varchar failure_reason
        timestamptz created_at
    }

    USERS ||--o{ TRANSACTIONS : "sends (sender_id)"
    USERS ||--o{ TRANSACTIONS : "receives (recipient_id)"
```

## Relationship Summary
1. **`users` -> `transactions` (Sender, One-to-Many)**: One user account can initiate many outgoing transactions (`transactions.sender_id` references `users.id`).
2. **`users` -> `transactions` (Recipient, One-to-Many)**: One user account can receive many incoming transactions (`transactions.recipient_id` references `users.id`).
3. **Why `transaction_audits` Has No Foreign Keys to `users`**: Rejected transaction attempts frequently reference non-existent sender/recipient IDs or invalid amounts. Keeping `transaction_audits` decoupled ensures every invalid or failed attempt is safely audited even when accounts do not exist or when a settlement transaction rolls back (`Propagation.REQUIRES_NEW`).
