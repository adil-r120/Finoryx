package com.jpmc.midascore.integration;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.exception.DuplicateTransactionException;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import com.jpmc.midascore.service.TransactionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class DuplicateTransactionTest {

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

    private UserRecord alice;
    private UserRecord bob;

    @BeforeEach
    void setUp() {
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        userRepository.deleteAll();
        alice = databaseConduit.save(new UserRecord("alice", new BigDecimal("500.00")));
        bob = databaseConduit.save(new UserRecord("bob", new BigDecimal("100.00")));
    }

    @Test
    void duplicateTransactionId_rejectedOnRest() {
        transactionService.processRestTransaction(
                alice.getId(), bob.getId(), new BigDecimal("50.00"), "tx-fixed-1", null);

        assertThrows(DuplicateTransactionException.class, () ->
                transactionService.processRestTransaction(
                        alice.getId(), bob.getId(), new BigDecimal("50.00"), "tx-fixed-1", null));

        assertEquals(new BigDecimal("450.00"), databaseConduit.findById(alice.getId()).getBalance());
    }

    @Test
    void duplicateKafkaRedelivery_settlesOnlyOnce() {
        TransactionRecord first = transactionService.processKafkaTransaction(
                "kafka-trader-updates-0-42", alice.getId(), bob.getId(), new BigDecimal("50.00"));
        TransactionRecord redelivery = transactionService.processKafkaTransaction(
                "kafka-trader-updates-0-42", alice.getId(), bob.getId(), new BigDecimal("50.00"));

        assertEquals(first.getId(), redelivery.getId());
        assertEquals(new BigDecimal("450.00"), databaseConduit.findById(alice.getId()).getBalance());
        assertEquals(new BigDecimal("150.00"), databaseConduit.findById(bob.getId()).getBalance());
    }

    @Test
    void twoLegitimateIdenticalValueTransactions_bothSucceed() {
        transactionService.processRestTransaction(
                alice.getId(), bob.getId(), new BigDecimal("25.00"), null, "key-1");
        transactionService.processRestTransaction(
                alice.getId(), bob.getId(), new BigDecimal("25.00"), null, "key-2");

        assertEquals(2, databaseConduit.findAllTransactions().size());
        assertEquals(new BigDecimal("450.00"), databaseConduit.findById(alice.getId()).getBalance());
        assertEquals(new BigDecimal("150.00"), databaseConduit.findById(bob.getId()).getBalance());
    }
}
