package com.jpmc.midascore.integration;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.component.TransactionListener;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.foundation.Transaction;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import com.jpmc.midascore.service.TransactionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.test.annotation.DirtiesContext;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class KafkaListenerReliabilityTest {

    @Autowired
    private TransactionListener transactionListener;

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
        alice = databaseConduit.save(new UserRecord("alice", new BigDecimal("100.00")));
        bob = databaseConduit.save(new UserRecord("bob", new BigDecimal("50.00")));
    }

    @Test
    void listen_floatAmountRetainsExactDecimalPrecisionAndRedeliveryIsIdempotent() {
        Transaction tx = new Transaction(alice.getId(), bob.getId(), 10.10f);

        transactionListener.listen(tx, "trader-updates", 0, 100L);
        transactionListener.listen(tx, "trader-updates", 0, 100L);

        assertEquals(new BigDecimal("89.90"), databaseConduit.findById(alice.getId()).getBalance());
        assertEquals(new BigDecimal("60.10"), databaseConduit.findById(bob.getId()).getBalance());
        assertEquals(1, databaseConduit.findAllTransactions().size());
    }

    @Test
    void listen_nullPayloadAndRejectedTx_doNotThrowOrModifyBalances() {
        assertDoesNotThrow(() -> transactionListener.listen(null, "trader-updates", 0, 1L));

        Transaction insufficient = new Transaction(alice.getId(), bob.getId(), 500.00f);
        assertDoesNotThrow(() -> transactionListener.listen(insufficient, "trader-updates", 0, 2L));

        assertEquals(new BigDecimal("100.00"), databaseConduit.findById(alice.getId()).getBalance());
        assertEquals(1, databaseConduit.findAuditRecords(TransactionStatus.REJECTED).size());
    }

    @Test
    void listen_temporaryInfrastructureFailure_isRethrownAndNotSilentlyDiscarded() {
        TransactionService failingService = new TransactionService(null, null, null, null, null, null) {
            @Override
            public com.jpmc.midascore.entity.TransactionRecord processKafkaTransaction(
                    String transactionId, Long senderId, Long recipientId, BigDecimal amount) {
                throw new DataAccessResourceFailureException("Simulated transient DB outage");
            }
        };
        TransactionListener listenerWithOutage = new TransactionListener(failingService);

        assertThrows(DataAccessResourceFailureException.class, () ->
                listenerWithOutage.listen(new Transaction(alice.getId(), bob.getId(), 10.00f),
                        "trader-updates", 0, 99L));
    }
}
