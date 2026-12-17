package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.dto.analytics.BusinessInsightsResponse;
import com.jpmc.midascore.dto.analytics.BusinessOverviewResponse;
import com.jpmc.midascore.dto.analytics.FinancialComparisonResponse;
import com.jpmc.midascore.dto.analytics.FinancialOverviewResponse;
import com.jpmc.midascore.dto.analytics.ModelPerformanceResponse;
import com.jpmc.midascore.dto.analytics.TransactionPatternsResponse;
import com.jpmc.midascore.dto.analytics.TransactionStatusResponse;
import com.jpmc.midascore.dto.analytics.TransactionTrendResponse;
import com.jpmc.midascore.entity.*;
import com.jpmc.midascore.exception.InvalidTransactionException;
import com.jpmc.midascore.repository.*;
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
class FinancialAnalyticsServiceTest {

    @Autowired
    private FinancialAnalyticsService financialAnalyticsService;

    @Autowired
    private AnalyticsDateService analyticsDateService;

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

    @BeforeEach
    void setUp() {
        fraudPredictionRepository.deleteAll();
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        userRepository.deleteAll();
        alice = databaseConduit.save(new UserRecord("alice", new BigDecimal("1000.00")));
        bob = databaseConduit.save(new UserRecord("bob", new BigDecimal("500.00")));
    }

    @Test
    void emptyTransactionHistory_returnsZerosAndNullRates() {
        FinancialOverviewResponse ov = financialAnalyticsService.getFinancialOverview("2026-01-01", "2026-01-31");
        assertEquals(2, ov.totalAccounts());
        assertEquals(new BigDecimal("1500.00"), ov.totalAccountBalance());
        assertEquals(new BigDecimal("0.00"), ov.totalTransactionValue());
        assertEquals(0, ov.successfulTransactions());
        assertNull(ov.successRate());
    }

    @Test
    void overviewAndStatus_excludeRejectedAndFailedFromPrincipalValue() {
        // 2026-01-15 10:00 UTC -> 2026-01-15 15:30 IST
        Instant t1 = Instant.parse("2026-01-15T10:00:00Z");
        Instant t2 = Instant.parse("2026-01-16T10:00:00Z");
        transactionRepository.save(new TransactionRecord("tx-1", "k1", "h1", alice, bob,
                new BigDecimal("100.10"), new BigDecimal("1.50"), TransactionStatus.SUCCESS, t1, t1, null));
        transactionRepository.save(new TransactionRecord("tx-2", "k2", "h2", bob, alice,
                new BigDecimal("200.20"), new BigDecimal("2.50"), TransactionStatus.SUCCESS, t2, t2, null));
        transactionAuditRepository.save(new TransactionAuditRecord(
                "tx-rej", alice.getId(), bob.getId(), new BigDecimal("9999.00"),
                TransactionStatus.REJECTED, "Insufficient account balance.", t1));
        transactionAuditRepository.save(new TransactionAuditRecord(
                "tx-fail", alice.getId(), bob.getId(), new BigDecimal("500.00"),
                TransactionStatus.FAILED, "Timeout", t2));

        FinancialOverviewResponse ov = financialAnalyticsService.getFinancialOverview("2026-01-15", "2026-01-16");
        assertEquals(new BigDecimal("300.30"), ov.totalTransactionValue());
        assertEquals(new BigDecimal("4.00"), ov.totalIncentives());
        assertEquals(new BigDecimal("150.15"), ov.averageTransactionValue());
        assertEquals(new BigDecimal("100.10"), ov.lowestTransaction());
        assertEquals(new BigDecimal("200.20"), ov.highestTransaction());
        assertEquals(2, ov.successfulTransactions());
        assertEquals(1, ov.rejectedTransactions());
        assertEquals(1, ov.failedTransactions());
        assertEquals(new BigDecimal("50.00"), ov.successRate());

        TransactionStatusResponse status = financialAnalyticsService.getTransactionStatus("2026-01-15", "2026-01-16");
        assertEquals(1, status.rejectionReasons().size());
        assertEquals("INSUFFICIENT_BALANCE", status.rejectionReasons().get(0).category());
    }

    @Test
    void trends_dailyWeeklyMonthlyAndLeapYearBoundaries() {
        // 2024-02-28 20:00 UTC = 2024-02-29 01:30 IST (leap day in Asia/Kolkata!)
        Instant leapIst = Instant.parse("2024-02-28T20:00:00Z");
        // 2024-02-29 19:00 UTC = 2024-03-01 00:30 IST (next month in Asia/Kolkata!)
        Instant marchIst = Instant.parse("2024-02-29T19:00:00Z");

        transactionRepository.save(new TransactionRecord("tx-leap", null, null, alice, bob,
                new BigDecimal("50.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, leapIst, leapIst, null));
        transactionRepository.save(new TransactionRecord("tx-mar", null, null, alice, bob,
                new BigDecimal("75.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, marchIst, marchIst, null));

        TransactionTrendResponse daily = financialAnalyticsService.getTransactionTrends("2024-02-28", "2024-03-01", "DAILY");
        assertEquals(3, daily.data().size());
        assertEquals("2024-02-28", daily.data().get(0).periodStart());
        assertEquals(0, daily.data().get(0).transactionCount());
        assertEquals("2024-02-29", daily.data().get(1).periodStart());
        assertEquals(new BigDecimal("50.00"), daily.data().get(1).transactionValue());
        assertEquals("2024-03-01", daily.data().get(2).periodStart());
        assertEquals(new BigDecimal("75.00"), daily.data().get(2).transactionValue());

        TransactionTrendResponse monthly = financialAnalyticsService.getTransactionTrends("2024-02-28", "2024-03-01", "MONTHLY");
        assertEquals(2, monthly.data().size());
        assertEquals("2024-02-01", monthly.data().get(0).periodStart());
        assertEquals("2024-03-01", monthly.data().get(1).periodStart());

        TransactionTrendResponse weekly = financialAnalyticsService.getTransactionTrends("2024-02-28", "2024-03-01", "WEEKLY");
        assertEquals(1, weekly.data().size());
        assertEquals("2024-02-26", weekly.data().get(0).periodStart()); // Monday of that week
    }

    @Test
    void growthComparison_handlesPositiveNegativeAndZeroPrevious() {
        Instant prev = Instant.parse("2026-01-05T10:00:00Z");
        Instant curr = Instant.parse("2026-01-15T10:00:00Z");
        transactionRepository.save(new TransactionRecord("tx-prev", null, null, alice, bob,
                new BigDecimal("100.00"), new BigDecimal("10.00"), TransactionStatus.SUCCESS, prev, prev, null));
        transactionRepository.save(new TransactionRecord("tx-curr", null, null, alice, bob,
                new BigDecimal("150.00"), new BigDecimal("5.00"), TransactionStatus.SUCCESS, curr, curr, null));

        FinancialComparisonResponse comp = financialAnalyticsService.getFinancialComparison(
                "2026-01-11", "2026-01-20", "PREVIOUS_PERIOD");
        assertEquals(new BigDecimal("50.00"), comp.comparisons().get(0).percentageChange()); // +50% value
        assertEquals("INCREASE", comp.comparisons().get(0).direction());
        assertEquals(new BigDecimal("-50.00"), comp.comparisons().get(4).percentageChange()); // -50% incentives
        assertEquals("DECREASE", comp.comparisons().get(4).direction());

        assertNull(financialAnalyticsService.calculateGrowthPercentage(new BigDecimal("100.00"), BigDecimal.ZERO));
    }

    @Test
    void invalidDateFilters_throwInvalidTransactionException() {
        assertThrows(InvalidTransactionException.class,
                () -> analyticsDateService.resolve("2026-02-10", "2026-02-01"));
        assertThrows(InvalidTransactionException.class,
                () -> analyticsDateService.resolve("bad-date", "2026-02-01"));
        assertThrows(InvalidTransactionException.class,
                () -> analyticsDateService.parseInterval("HOURLY"));
        assertThrows(InvalidTransactionException.class,
                () -> analyticsDateService.resolve("2099-01-01", "2099-01-10"));
    }

    @Test
    void businessOverview_calculatesAllKpisAndExcludesIncentivesFromPrincipal() {
        UserRecord charlie = databaseConduit.save(new UserRecord("charlie", new BigDecimal("250.00")));
        Instant prior = Instant.parse("2025-12-15T10:00:00Z");
        Instant t1 = Instant.parse("2026-01-10T10:00:00Z");
        transactionRepository.save(new TransactionRecord("p-prior", null, null, charlie, bob,
                new BigDecimal("10.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, prior, prior, null));
        transactionRepository.save(new TransactionRecord("b-1", null, null, alice, bob,
                new BigDecimal("100.00"), new BigDecimal("2.00"), TransactionStatus.SUCCESS, t1, t1, null));
        transactionRepository.save(new TransactionRecord("b-2", null, null, alice, bob,
                new BigDecimal("200.00"), new BigDecimal("4.00"), TransactionStatus.SUCCESS, t1, t1, null));
        transactionAuditRepository.save(new TransactionAuditRecord(
                "b-rej", alice.getId(), bob.getId(), new BigDecimal("50.00"),
                TransactionStatus.REJECTED, "Insufficient account balance.", t1));
        transactionAuditRepository.save(new TransactionAuditRecord(
                "b-fail", alice.getId(), bob.getId(), new BigDecimal("50.00"),
                TransactionStatus.FAILED, "Database timeout", t1));

        BusinessOverviewResponse ov = financialAnalyticsService.getBusinessOverview("2026-01-01", "2026-01-10", null);
        assertEquals(10, ov.calendarDays());
        assertEquals(3, ov.totalRegisteredAccounts());
        assertEquals(2, ov.activeCustomers());
        assertEquals(1, ov.inactiveCustomers());
        assertEquals(0, ov.insufficientDataCustomers());
        assertEquals(4, ov.totalAttempts());
        assertEquals(2, ov.successfulTransactions());
        assertEquals(1, ov.rejectedTransactions());
        assertEquals(1, ov.failedTransactions());
        assertEquals(new BigDecimal("300.00"), ov.totalSettledValue());
        assertEquals(new BigDecimal("6.00"), ov.totalIncentives());
        assertEquals(new BigDecimal("150.00"), ov.averageTransactionValue());
        assertEquals(new BigDecimal("30.00"), ov.averageDailyTransactionValue());
        assertEquals(new BigDecimal("0.20"), ov.averageDailyTransactionCount());
        assertEquals(new BigDecimal("50.00"), ov.transactionSuccessRate());
        assertEquals(new BigDecimal("25.00"), ov.transactionRejectionRate());
        assertEquals(new BigDecimal("25.00"), ov.transactionFailureRate());
        assertEquals(new BigDecimal("66.67"), ov.customerActivityRate());
        assertEquals(new BigDecimal("1.00"), ov.averageTransactionsPerActiveCustomer());
        assertEquals(new BigDecimal("2.00"), ov.incentiveToTransactionValueRatio());
    }

    @Test
    void comparison_includesRatePercentagePointChangesAndPresets() {
        Instant prev = Instant.parse("2026-01-05T10:00:00Z");
        Instant curr = Instant.parse("2026-01-15T10:00:00Z");
        transactionRepository.save(new TransactionRecord("c-prev", null, null, alice, bob,
                new BigDecimal("100.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, prev, prev, null));
        transactionAuditRepository.save(new TransactionAuditRecord(
                "c-prev-rej", alice.getId(), bob.getId(), new BigDecimal("20.00"),
                TransactionStatus.REJECTED, "Insufficient account balance.", prev));
        transactionRepository.save(new TransactionRecord("c-curr", null, null, alice, bob,
                new BigDecimal("200.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, curr, curr, null));

        FinancialComparisonResponse comp = financialAnalyticsService.getFinancialComparison(
                "2026-01-11", "2026-01-20", "PREVIOUS_PERIOD", null);
        var successRate = comp.comparisons().stream()
                .filter(c -> "SUCCESS_RATE".equals(c.metric())).findFirst().orElseThrow();
        assertEquals(new BigDecimal("100.00"), successRate.currentValue());
        assertEquals(new BigDecimal("50.00"), successRate.previousValue());
        assertEquals(new BigDecimal("50.00"), successRate.percentagePointChange());
        assertEquals("INCREASE", successRate.direction());

        assertNotNull(analyticsDateService.resolve(null, null, "TODAY"));
        assertNotNull(analyticsDateService.resolve(null, null, "YESTERDAY"));
        assertNotNull(analyticsDateService.resolve(null, null, "LAST_7_DAYS"));
        assertNotNull(analyticsDateService.resolve(null, null, "LAST_30_DAYS"));
        assertNotNull(analyticsDateService.resolve(null, null, "LAST_90_DAYS"));
        assertNotNull(analyticsDateService.resolve(null, null, "CURRENT_MONTH"));
        assertNotNull(analyticsDateService.resolve(null, null, "PREVIOUS_MONTH"));
    }

    @Test
    void transactionPatterns_covers24HoursWeekdayWeekendAmountCategoriesAndFailures() {
        // 2026-01-12 is Monday; 2026-01-17 is Saturday (IST)
        Instant mon = Instant.parse("2026-01-12T04:00:00Z"); // 09:30 IST
        Instant sat = Instant.parse("2026-01-17T10:00:00Z"); // 15:30 IST
        transactionRepository.save(new TransactionRecord("pat-1", null, null, alice, bob,
                new BigDecimal("999.99"), BigDecimal.ZERO, TransactionStatus.SUCCESS, mon, mon, null));
        transactionRepository.save(new TransactionRecord("pat-2", null, null, alice, bob,
                new BigDecimal("1000.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, mon, mon, null));
        transactionRepository.save(new TransactionRecord("pat-3", null, null, alice, bob,
                new BigDecimal("10000.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, sat, sat, null));
        transactionRepository.save(new TransactionRecord("pat-4", null, null, alice, bob,
                new BigDecimal("50000.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, sat, sat, null));
        transactionAuditRepository.save(new TransactionAuditRecord(
                "pat-rej", alice.getId(), bob.getId(), new BigDecimal("50.00"),
                TransactionStatus.REJECTED, "Insufficient account balance.", mon));
        transactionAuditRepository.save(new TransactionAuditRecord(
                "pat-fail", alice.getId(), bob.getId(), new BigDecimal("50.00"),
                TransactionStatus.FAILED, "Database timeout", sat));

        TransactionPatternsResponse patterns = financialAnalyticsService.getTransactionPatterns("2026-01-12", "2026-01-18", null);
        assertEquals(24, patterns.hourlyDistribution().size());
        assertEquals(2L, patterns.hourlyDistribution().get(9).transactionCount());
        assertEquals(7, patterns.dayOfWeekDistribution().size());
        assertEquals(2L, patterns.weekdayVsWeekend().weekdayTransactionCount());
        assertEquals(2L, patterns.weekdayVsWeekend().weekendTransactionCount());
        assertEquals(new BigDecimal("1999.99"), patterns.weekdayVsWeekend().weekdayTransactionValue());
        assertEquals(new BigDecimal("60000.00"), patterns.weekdayVsWeekend().weekendTransactionValue());
        assertEquals(1L, patterns.amountDistribution().get(0).transactionCount()); // SMALL
        assertEquals(1L, patterns.amountDistribution().get(1).transactionCount()); // MEDIUM
        assertEquals(1L, patterns.amountDistribution().get(2).transactionCount()); // LARGE
        assertEquals(1L, patterns.amountDistribution().get(3).transactionCount()); // VERY_LARGE
        assertEquals("INSUFFICIENT_BALANCE", patterns.failureAnalysis().mostFrequentRejectionReason());
        assertEquals("SYSTEM_ERROR", patterns.failureAnalysis().mostFrequentSystemFailureCategory());
    }

    @Test
    void modelPerformanceAndBusinessInsights_returnVerifiedMetricsAndDeterministicInsights() {
        ModelPerformanceResponse ml = financialAnalyticsService.getModelPerformance();
        assertTrue(ml.available());
        assertEquals("OFFLINE_PAYSIM_EVALUATION", ml.evaluationType());
        assertEquals(10, ml.evaluations().size());
        assertNotNull(ml.comparison());
        assertEquals(new BigDecimal("0.3120"), ml.comparison().precisionImprovement());
        assertEquals(new BigDecimal("-0.1273"), ml.comparison().recallChange());
        assertEquals(new BigDecimal("0.1454"), ml.comparison().f1ScoreImprovement());
        assertEquals(6363L, ml.comparison().falsePositiveReduction());
        assertEquals(new BigDecimal("81.81"), ml.comparison().falsePositiveReductionPercentage());
        assertEquals(510L, ml.comparison().falseNegativeIncrease());
        assertEquals(-510L, ml.comparison().detectedFraudChange());

        BusinessInsightsResponse emptyInsights = financialAnalyticsService.getBusinessInsights("2026-01-01", "2026-01-05", null);
        assertFalse(emptyInsights.insights().isEmpty());
        assertEquals("INSUFFICIENT_DATA", emptyInsights.insights().get(0).trend());

        Instant ts = Instant.parse("2026-01-15T10:00:00Z");
        transactionRepository.save(new TransactionRecord("ins-1", null, null, alice, bob,
                new BigDecimal("500.00"), BigDecimal.ZERO, TransactionStatus.SUCCESS, ts, ts, null));
        BusinessInsightsResponse insights = financialAnalyticsService.getBusinessInsights("2026-01-15", "2026-01-15", null);
        assertTrue(insights.insights().size() >= 1 && insights.insights().size() <= 5);
    }
}
