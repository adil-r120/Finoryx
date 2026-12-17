package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.dto.analytics.CustomerActivityResponse;
import com.jpmc.midascore.dto.analytics.CustomerInsightsResponse;
import com.jpmc.midascore.dto.analytics.CustomerProfileResponse;
import com.jpmc.midascore.dto.analytics.CustomerRankingResponse;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.exception.InvalidTransactionException;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class CustomerAnalyticsServiceTest {

    @Autowired
    private CustomerAnalyticsService customerAnalyticsService;

    @Autowired
    private DatabaseConduit databaseConduit;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private TransactionAuditRepository transactionAuditRepository;

    @Autowired
    private FraudPredictionRepository fraudPredictionRepository;

    @Autowired
    private UserRepository userRepository;

    private UserRecord alice;
    private UserRecord bob;
    private UserRecord charlie;

    @BeforeEach
    void setUp() {
        fraudPredictionRepository.deleteAll();
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        userRepository.deleteAll();
        alice = databaseConduit.save(new UserRecord("alice", new BigDecimal("1200.00")));
        bob = databaseConduit.save(new UserRecord("bob", new BigDecimal("800.00")));
        charlie = databaseConduit.save(new UserRecord("charlie", new BigDecimal("300.00")));
    }

    @Test
    void customer360_calculatesIncomingOutgoingNetFlowAndBalanceIndependently() {
        Instant t1 = Instant.parse("2026-01-10T08:00:00Z");
        Instant t2 = Instant.parse("2026-01-11T08:00:00Z");

        transactionRepository.save(new TransactionRecord("c-1", null, null, alice, bob,
                new BigDecimal("100.00"), new BigDecimal("5.00"), TransactionStatus.SUCCESS, t1, t1, null));
        transactionRepository.save(new TransactionRecord("c-2", null, null, bob, alice,
                new BigDecimal("250.00"), new BigDecimal("10.00"), TransactionStatus.SUCCESS, t2, t2, null));

        CustomerProfileResponse aliceProf = customerAnalyticsService.getCustomerProfile(alice.getId(), "2026-01-01", "2026-01-31");
        assertEquals(new BigDecimal("1200.00"), aliceProf.currentBalance());
        assertEquals(new BigDecimal("250.00"), aliceProf.totalIncoming());
        assertEquals(new BigDecimal("100.00"), aliceProf.totalOutgoing());
        assertEquals(new BigDecimal("10.00"), aliceProf.totalIncentives());
        // netFlow = 250 + 10 - 100 = 160.00 (distinct from currentBalance 1200.00)
        assertEquals(new BigDecimal("160.00"), aliceProf.netFlow());
        assertEquals("LOW_ACTIVITY", aliceProf.customerSegment());

        // Charlie has no transactions -> INSUFFICIENT_DATA
        CustomerProfileResponse charlieProf = customerAnalyticsService.getCustomerProfile(charlie.getId(), "2026-01-01", "2026-01-31");
        assertEquals(0, charlieProf.transactionCount());
        assertEquals("INSUFFICIENT_DATA", charlieProf.customerSegment());
    }

    @Test
    void customer360_unknownCustomerThrows404() {
        assertThrows(AccountNotFoundException.class,
                () -> customerAnalyticsService.getCustomerProfile(99999L, "2026-01-01", "2026-01-31"));
    }

    @Test
    void rankingAndValidation_returnDeterministicOrderAndRejectBadParams() {
        Instant t1 = Instant.parse("2026-01-10T08:00:00Z");
        transactionRepository.save(new TransactionRecord("r-1", null, null, alice, bob,
                new BigDecimal("400.00"), new BigDecimal("2.00"), TransactionStatus.SUCCESS, t1, t1, null));
        transactionRepository.save(new TransactionRecord("r-2", null, null, bob, charlie,
                new BigDecimal("150.00"), new BigDecimal("8.00"), TransactionStatus.SUCCESS, t1, t1, null));

        CustomerRankingResponse topSent = customerAnalyticsService.getTopCustomers("2026-01-01", "2026-01-31", 2, "TOTAL_SENT");
        assertEquals(2, topSent.customers().size());
        assertEquals(alice.getId(), topSent.customers().get(0).customerId());

        CustomerRankingResponse topIncentives = customerAnalyticsService.getTopCustomers("2026-01-01", "2026-01-31", 2, "TOTAL_INCENTIVES");
        assertEquals(charlie.getId(), topIncentives.customers().get(0).customerId());

        CustomerActivityResponse segs = customerAnalyticsService.getCustomerSegments("2026-01-01", "2026-01-31");
        assertEquals(5, segs.segments().size());

        assertThrows(InvalidTransactionException.class,
                () -> customerAnalyticsService.getTopCustomers("2026-01-01", "2026-01-31", 0, "TOTAL_SENT"));
        assertThrows(InvalidTransactionException.class,
                () -> customerAnalyticsService.getTopCustomers("2026-01-01", "2026-01-31", 5, "INVALID_SORT"));

        CustomerInsightsResponse insights = customerAnalyticsService.getCustomerInsights("2026-01-01", "2026-01-31", null);
        assertEquals(3, insights.totalCustomers());
        assertEquals(3, insights.activeCustomers());
        assertEquals(new BigDecimal("100.00"), insights.customerActivityPercentage());
        assertEquals(new BigDecimal("550.00"), insights.totalOutgoingPrincipalValue());
        assertEquals(new BigDecimal("550.00"), insights.top5CustomersOutgoingValue());
        assertEquals(new BigDecimal("100.00"), insights.top5ConcentrationPercentage());
    }
}
