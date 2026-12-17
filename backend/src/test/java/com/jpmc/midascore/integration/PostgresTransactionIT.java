package com.jpmc.midascore.integration;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import com.jpmc.midascore.service.TransactionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * PostgreSQL end-to-end settlement and idempotency integration test.
 * Executed only when the Maven 'postgres-it' profile is active (-Ppostgres-it).
 */
@SpringBootTest
@ActiveProfiles("postgres-test")
class PostgresTransactionIT {

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private DatabaseConduit databaseConduit;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private TransactionAuditRepository transactionAuditRepository;

    @Autowired
    private UserRepository userRepository;

    private UserRecord sender;
    private UserRecord recipient;

    @BeforeEach
    void setUp() {
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        userRepository.deleteAll();
        sender = databaseConduit.save(new UserRecord("pg_sender", new BigDecimal("500.00")));
        recipient = databaseConduit.save(new UserRecord("pg_recipient", new BigDecimal("100.00")));
    }

    @Test
    void settlementAndIdempotencyWorkOnPostgres() {
        String key = "pg-idem-" + UUID.randomUUID();
        TransactionRecord first = transactionService.processRestTransaction(
                sender.getId(), recipient.getId(), new BigDecimal("75.25"), null, key);
        TransactionRecord replay = transactionService.processRestTransaction(
                sender.getId(), recipient.getId(), new BigDecimal("75.25"), null, key);

        assertEquals(first.getTransactionId(), replay.getTransactionId());
        assertEquals(new BigDecimal("424.75"), databaseConduit.findById(sender.getId()).getBalance());
        assertEquals(new BigDecimal("175.25"), databaseConduit.findById(recipient.getId()).getBalance());
    }
}
