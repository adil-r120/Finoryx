package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class SettlementServiceTest {

    @Autowired
    private SettlementService settlementService;

    @Autowired
    private DatabaseConduit databaseConduit;

    @Test
    void settleTransaction_exactDecimalAndIncentiveCalculation() {
        UserRecord sender = databaseConduit.save(new UserRecord("sender", new BigDecimal("1000.00")));
        UserRecord recipient = databaseConduit.save(new UserRecord("recipient", new BigDecimal("500.00")));

        TransactionRecord record = settlementService.settleTransaction(
                UUID.randomUUID().toString(),
                null,
                null,
                sender.getId(),
                recipient.getId(),
                new BigDecimal("200.00"),
                new BigDecimal("10.00"),
                Instant.now()
        );

        assertEquals(TransactionStatus.SUCCESS, record.getStatus());
        assertNotNull(record.getCreatedAt());
        assertNotNull(record.getCompletedAt());
        assertEquals(new BigDecimal("800.00"), databaseConduit.findById(sender.getId()).getBalance());
        assertEquals(new BigDecimal("710.00"), databaseConduit.findById(recipient.getId()).getBalance());
    }

    @Test
    void settleTransaction_repeatedDecimalTransactions_noFloatingPointDrift() {
        UserRecord sender = databaseConduit.save(new UserRecord("sender", new BigDecimal("10.00")));
        UserRecord recipient = databaseConduit.save(new UserRecord("recipient", new BigDecimal("0.00")));

        for (int i = 0; i < 100; i++) {
            settlementService.settleTransaction(
                    UUID.randomUUID().toString(),
                    null,
                    null,
                    sender.getId(),
                    recipient.getId(),
                    new BigDecimal("0.10"),
                    BigDecimal.ZERO,
                    Instant.now()
            );
        }

        assertEquals(new BigDecimal("0.00"), databaseConduit.findById(sender.getId()).getBalance());
        assertEquals(new BigDecimal("10.00"), databaseConduit.findById(recipient.getId()).getBalance());
    }
}
