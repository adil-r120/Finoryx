package com.jpmc.midascore.integration;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.UserRecord;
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
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class ConcurrentTransactionTest {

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
        sender = databaseConduit.save(new UserRecord("sender", new BigDecimal("1000.00")));
        recipient = databaseConduit.save(new UserRecord("recipient", new BigDecimal("100.00")));
    }

    @Test
    void concurrentInsufficientFunds_preventsDoubleSpendingAndNegativeBalance() throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Callable<Boolean> taskA = () -> {
            ready.countDown();
            start.await(5, TimeUnit.SECONDS);
            try {
                transactionService.processRestTransaction(
                        sender.getId(), recipient.getId(), new BigDecimal("800.00"), null, null);
                return true;
            } catch (RuntimeException e) {
                return false;
            }
        };

        Callable<Boolean> taskB = () -> {
            ready.countDown();
            start.await(5, TimeUnit.SECONDS);
            try {
                transactionService.processRestTransaction(
                        sender.getId(), recipient.getId(), new BigDecimal("700.00"), null, null);
                return true;
            } catch (RuntimeException e) {
                return false;
            }
        };

        Future<Boolean> f1 = executor.submit(taskA);
        Future<Boolean> f2 = executor.submit(taskB);
        assertTrue(ready.await(5, TimeUnit.SECONDS));
        start.countDown();

        boolean r1 = f1.get(10, TimeUnit.SECONDS);
        boolean r2 = f2.get(10, TimeUnit.SECONDS);
        executor.shutdown();

        assertFalse(r1 && r2, "Both concurrent transactions must not succeed");
        assertTrue(r1 || r2, "At least one valid concurrent transaction should succeed");

        BigDecimal finalSenderBalance = databaseConduit.findById(sender.getId()).getBalance();
        assertTrue(finalSenderBalance.compareTo(BigDecimal.ZERO) >= 0, "Sender balance must never be negative");
        assertEquals(1, databaseConduit.findAllTransactions().size());
    }

    @Test
    void concurrentDuplicateIdempotencyKey_settlesOnlyOnce() throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(4);
        CountDownLatch ready = new CountDownLatch(4);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<String>> futures = new ArrayList<>();

        for (int i = 0; i < 4; i++) {
            futures.add(executor.submit(() -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                return transactionService.processRestTransaction(
                        sender.getId(), recipient.getId(), new BigDecimal("100.00"), null, "shared-key-1")
                        .getTransactionId();
            }));
        }

        assertTrue(ready.await(5, TimeUnit.SECONDS));
        start.countDown();

        List<String> txIds = new ArrayList<>();
        for (Future<String> f : futures) {
            txIds.add(f.get(10, TimeUnit.SECONDS));
        }
        executor.shutdown();

        assertEquals(1, databaseConduit.findAllTransactions().size());
        assertEquals(new BigDecimal("900.00"), databaseConduit.findById(sender.getId()).getBalance());
        assertEquals(1, txIds.stream().distinct().count());
    }
}
