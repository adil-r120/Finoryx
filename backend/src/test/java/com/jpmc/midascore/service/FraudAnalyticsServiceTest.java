package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.dto.analytics.FraudAnalyticsResponse;
import com.jpmc.midascore.entity.*;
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
class FraudAnalyticsServiceTest {

    @Autowired
    private FraudAnalyticsService fraudAnalyticsService;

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

    @BeforeEach
    void setUp() {
        fraudPredictionRepository.deleteAll();
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void fraudOverviewAndDistribution_excludesUnavailableFromAverageRiskScore() {
        UserRecord alice = databaseConduit.save(new UserRecord("alice", new BigDecimal("2000.00")));
        UserRecord bob = databaseConduit.save(new UserRecord("bob", new BigDecimal("500.00")));
        Instant ts = Instant.parse("2026-01-15T10:00:00Z");

        transactionRepository.save(new TransactionRecord("f-1", null, null, alice, bob,
                new BigDecimal("500.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, ts, ts, null));
        transactionRepository.save(new TransactionRecord("f-2", null, null, alice, bob,
                new BigDecimal("100.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, ts, ts, null));
        transactionRepository.save(new TransactionRecord("f-3", null, null, alice, bob,
                new BigDecimal("50.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, ts, ts, null));

        fraudPredictionRepository.save(new FraudPrediction(
                "f-1", 0.96, "HIGH", true, FraudPredictionStatus.COMPLETED, "1.1.0", ts));
        fraudPredictionRepository.save(new FraudPrediction(
                "f-2", 0.20, "LOW", false, FraudPredictionStatus.COMPLETED, "1.1.0", ts));
        fraudPredictionRepository.save(new FraudPrediction(
                "f-3", null, "UNKNOWN", false, FraudPredictionStatus.UNAVAILABLE, null, ts));

        FraudAnalyticsResponse ov = fraudAnalyticsService.getFraudOverview("2026-01-15", "2026-01-15");
        assertEquals(3, ov.totalPredictions());
        assertEquals(2, ov.completedPredictions());
        assertEquals(1, ov.unavailablePredictions());
        assertEquals(1, ov.suspiciousTransactions());
        assertEquals(1, ov.highRiskPredictions());
        // Average over completed only: (0.96 + 0.20) / 2 = 0.58 (UNAVAILABLE excluded)
        assertEquals(0.58, ov.averageRiskScore());
        assertEquals(0.96, ov.highestRiskScore());
        assertEquals(new BigDecimal("50.00"), ov.suspiciousRate()); // 1/2 * 100
        assertEquals(new BigDecimal("66.67"), ov.predictionCoverage()); // 2/3 * 100
        assertEquals(new BigDecimal("500.00"), ov.suspiciousSettledAmount());
        assertEquals(3, ov.totalEligibleTransactions());
        assertEquals(0, ov.transactionsWithoutPredictionRecords());
        assertEquals(new BigDecimal("76.92"), ov.suspiciousTransactionValuePercentage()); // 500/650 * 100
        assertEquals(2, ov.mlServicePredictions());
        assertEquals(0, ov.syntheticDemoPredictions());

        FraudAnalyticsResponse dist = fraudAnalyticsService.getRiskDistribution("2026-01-15", "2026-01-15");
        assertEquals(5, dist.riskDistribution().size());
    }
}
