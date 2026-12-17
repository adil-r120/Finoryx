package com.jpmc.midascore.integration;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import com.jpmc.midascore.service.TransactionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.annotation.DirtiesContext;

import java.math.BigDecimal;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class TransactionRollbackTest {

    @TestConfiguration
    static class FailingHistoryConfig {
        static final AtomicBoolean failOnTransactionSave = new AtomicBoolean(false);
        static final AtomicInteger failOnUserSaveCallNumber = new AtomicInteger(0);
        static final AtomicInteger userSaveCalls = new AtomicInteger(0);

        @Bean
        @Primary
        DatabaseConduit failingDatabaseConduit(
                UserRepository userRepository,
                TransactionRepository transactionRepository,
                TransactionAuditRepository transactionAuditRepository) {
            return new DatabaseConduit(userRepository, transactionRepository, transactionAuditRepository) {
                @Override
                public UserRecord save(UserRecord userRecord) {
                    int call = userSaveCalls.incrementAndGet();
                    int target = failOnUserSaveCallNumber.get();
                    if (target > 0 && call == target) {
                        throw new RuntimeException("Simulated DB failure saving user update #" + call);
                    }
                    return super.save(userRecord);
                }

                @Override
                public TransactionRecord save(TransactionRecord transactionRecord) {
                    if (failOnTransactionSave.get()) {
                        throw new RuntimeException("Simulated DB failure saving transaction history");
                    }
                    return super.save(transactionRecord);
                }
            };
        }
    }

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
        FailingHistoryConfig.failOnTransactionSave.set(false);
        FailingHistoryConfig.failOnUserSaveCallNumber.set(0);
        FailingHistoryConfig.userSaveCalls.set(0);
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        userRepository.deleteAll();
        alice = databaseConduit.save(new UserRecord("alice", new BigDecimal("500.00")));
        bob = databaseConduit.save(new UserRecord("bob", new BigDecimal("100.00")));
        FailingHistoryConfig.userSaveCalls.set(0);
    }

    @Test
    void historyPersistenceFailure_rollsBackSenderAndRecipientBalances() {
        FailingHistoryConfig.failOnTransactionSave.set(true);

        assertThrows(RuntimeException.class, () ->
                transactionService.processRestTransaction(
                        alice.getId(), bob.getId(), new BigDecimal("100.00"), "tx-rollback-1", null));

        FailingHistoryConfig.failOnTransactionSave.set(false);

        assertEquals(new BigDecimal("500.00"), databaseConduit.findById(alice.getId()).getBalance());
        assertEquals(new BigDecimal("100.00"), databaseConduit.findById(bob.getId()).getBalance());
        assertEquals(0, databaseConduit.findAllTransactions().size());
        assertEquals(1, databaseConduit.findAuditRecords(TransactionStatus.FAILED).size());
    }

    @Test
    void recipientUpdateFailure_rollsBackSenderDebit() {
        // Call 1 = sender debit save, Call 2 = recipient credit save (simulated failure)
        FailingHistoryConfig.failOnUserSaveCallNumber.set(2);

        assertThrows(RuntimeException.class, () ->
                transactionService.processRestTransaction(
                        alice.getId(), bob.getId(), new BigDecimal("100.00"), "tx-rollback-2", null));

        FailingHistoryConfig.failOnUserSaveCallNumber.set(0);

        assertEquals(new BigDecimal("500.00"), databaseConduit.findById(alice.getId()).getBalance());
        assertEquals(new BigDecimal("100.00"), databaseConduit.findById(bob.getId()).getBalance());
        assertEquals(0, databaseConduit.findAllTransactions().size());
    }
}
