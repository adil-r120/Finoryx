-- Composite index for sender transaction history and outgoing volume reporting
CREATE INDEX idx_transactions_sender_created
    ON transactions (sender_id, created_at DESC);

-- Composite index for recipient transaction history and incoming volume reporting
CREATE INDEX idx_transactions_recipient_created
    ON transactions (recipient_id, created_at DESC);

-- Composite index for status-filtered time-series reporting
CREATE INDEX idx_transactions_status_created
    ON transactions (status, created_at DESC);

-- Index for chronological audit queries
CREATE INDEX idx_transaction_audits_created
    ON transaction_audits (created_at DESC);

-- Composite index for filtering REJECTED vs FAILED attempts over time
CREATE INDEX idx_transaction_audits_status_created
    ON transaction_audits (status, created_at DESC);
