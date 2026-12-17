package com.jpmc.midascore.database;

import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class DatabasePersistenceTest {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private TransactionAuditRepository transactionAuditRepository;

    @BeforeEach
    void cleanDatabase() {
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void repositoriesPersistExactBigDecimalAndUtcTimestamps() {
        UserRecord alice = userRepository.save(new UserRecord("alice", new BigDecimal("1234.56")));
        UserRecord bob = userRepository.save(new UserRecord("bob", new BigDecimal("78.90")));

        assertNotNull(alice.getId());
        assertNotNull(bob.getId());
        assertEquals(new BigDecimal("1234.56"), userRepository.findById(alice.getId().longValue()).getBalance());

        Instant createdAt = Instant.parse("2026-01-15T10:15:30Z");
        TransactionRecord tx1 = transactionRepository.save(new TransactionRecord(
                "tx-persist-1", null, null, alice, bob,
                new BigDecimal("100.25"), new BigDecimal("2.50"),
                TransactionStatus.SUCCESS, createdAt, createdAt.plusSeconds(1), null));
        TransactionRecord tx2 = transactionRepository.save(new TransactionRecord(
                "tx-persist-2", null, null, alice, bob,
                new BigDecimal("200.75"), new BigDecimal("0.00"),
                TransactionStatus.SUCCESS, createdAt.plusSeconds(5), createdAt.plusSeconds(6), null));

        List<TransactionRecord> sorted = transactionRepository.findAllByOrderByIdDesc();
        assertEquals(2, sorted.size());
        assertEquals(tx2.getId(), sorted.get(0).getId());
        assertEquals(tx1.getId(), sorted.get(1).getId());
        assertEquals(new BigDecimal("100.25"), sorted.get(1).getAmount());
        assertEquals(new BigDecimal("2.50"), sorted.get(1).getIncentive());
        assertEquals(createdAt, sorted.get(1).getCreatedAt());

        List<TransactionRecord> paged = transactionRepository.findAllByOrderByIdDesc(PageRequest.of(0, 1)).getContent();
        assertEquals(1, paged.size());
        assertEquals(tx2.getId(), paged.get(0).getId());
    }
}
