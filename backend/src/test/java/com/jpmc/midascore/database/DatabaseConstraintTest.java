package com.jpmc.midascore.database;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifies database-level constraints (CHECK, FOREIGN KEY, UNIQUE) defined in Flyway V1-V4.
 */
class DatabaseConstraintTest {

    private static JdbcTemplate jdbc;

    @BeforeAll
    static void setUpSchema() {
        DriverManagerDataSource ds = new DriverManagerDataSource(
                "jdbc:h2:mem:constraintcheckdb;MODE=PostgreSQL;DB_CLOSE_DELAY=-1", "sa", "");
        Flyway.configure()
                .dataSource(ds)
                .locations("classpath:db/migration")
                .load()
                .migrate();
        jdbc = new JdbcTemplate(ds);
        jdbc.update("INSERT INTO users (id, name, balance, version) VALUES (1, 'alice', 500.00, 0)");
        jdbc.update("INSERT INTO users (id, name, balance, version) VALUES (2, 'bob', 200.00, 0)");
    }

    @Test
    void negativeBalance_rejectedByCheckConstraint() {
        assertThrows(Exception.class, () ->
                jdbc.update("INSERT INTO users (name, balance, version) VALUES ('bad', -1.00, 0)"));
    }

    @Test
    void invalidTransactionConstraints_rejectedAtDatabaseLevel() {
        // Non-positive amount
        assertThrows(Exception.class, () ->
                jdbc.update("INSERT INTO transactions (transaction_id, sender_id, recipient_id, amount, incentive_amount, status, created_at) " +
                        "VALUES ('tx-zero', 1, 2, 0.00, 0.00, 'SUCCESS', CURRENT_TIMESTAMP)"));

        // Negative incentive
        assertThrows(Exception.class, () ->
                jdbc.update("INSERT INTO transactions (transaction_id, sender_id, recipient_id, amount, incentive_amount, status, created_at) " +
                        "VALUES ('tx-neg-inc', 1, 2, 10.00, -1.00, 'SUCCESS', CURRENT_TIMESTAMP)"));

        // Self-transfer
        assertThrows(Exception.class, () ->
                jdbc.update("INSERT INTO transactions (transaction_id, sender_id, recipient_id, amount, incentive_amount, status, created_at) " +
                        "VALUES ('tx-self', 1, 1, 10.00, 0.00, 'SUCCESS', CURRENT_TIMESTAMP)"));

        // Invalid sender FK
        assertThrows(Exception.class, () ->
                jdbc.update("INSERT INTO transactions (transaction_id, sender_id, recipient_id, amount, incentive_amount, status, created_at) " +
                        "VALUES ('tx-bad-sender', 9999, 2, 10.00, 0.00, 'SUCCESS', CURRENT_TIMESTAMP)"));

        // Invalid recipient FK
        assertThrows(Exception.class, () ->
                jdbc.update("INSERT INTO transactions (transaction_id, sender_id, recipient_id, amount, incentive_amount, status, created_at) " +
                        "VALUES ('tx-bad-recip', 1, 9999, 10.00, 0.00, 'SUCCESS', CURRENT_TIMESTAMP)"));
    }

    @Test
    void duplicateTransactionIdAndIdempotencyKey_rejectedByUniqueConstraint() {
        jdbc.update("INSERT INTO transactions (transaction_id, idempotency_key, sender_id, recipient_id, amount, incentive_amount, status, created_at) " +
                "VALUES ('tx-uniq-1', 'idem-uniq-1', 1, 2, 10.00, 0.00, 'SUCCESS', CURRENT_TIMESTAMP)");

        assertThrows(Exception.class, () ->
                jdbc.update("INSERT INTO transactions (transaction_id, idempotency_key, sender_id, recipient_id, amount, incentive_amount, status, created_at) " +
                        "VALUES ('tx-uniq-1', 'idem-uniq-2', 1, 2, 10.00, 0.00, 'SUCCESS', CURRENT_TIMESTAMP)"));

        assertThrows(Exception.class, () ->
                jdbc.update("INSERT INTO transactions (transaction_id, idempotency_key, sender_id, recipient_id, amount, incentive_amount, status, created_at) " +
                        "VALUES ('tx-uniq-2', 'idem-uniq-1', 1, 2, 10.00, 0.00, 'SUCCESS', CURRENT_TIMESTAMP)"));
    }

    @Test
    void auditTable_allowsUnknownAccountsAndNegativeAmounts() {
        int rows = jdbc.update("INSERT INTO transaction_audits (transaction_id, sender_id, recipient_id, amount, status, failure_reason, created_at) " +
                "VALUES ('tx-audit-1', 9999, 8888, -50.00, 'REJECTED', 'Sender account not found.', CURRENT_TIMESTAMP)");
        assertEquals(1, rows);
    }
}
