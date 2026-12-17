package com.jpmc.midascore.service;

import com.jpmc.midascore.dto.analytics.BusinessInsightsResponse;
import com.jpmc.midascore.dto.analytics.BusinessInsightsResponse.BusinessInsight;
import com.jpmc.midascore.dto.analytics.BusinessOverviewResponse;
import com.jpmc.midascore.dto.analytics.CustomerInsightsResponse;
import com.jpmc.midascore.dto.analytics.FinancialComparisonResponse;
import com.jpmc.midascore.dto.analytics.FinancialComparisonResponse.MetricComparison;
import com.jpmc.midascore.dto.analytics.FinancialOverviewResponse;
import com.jpmc.midascore.dto.analytics.ModelPerformanceResponse;
import com.jpmc.midascore.dto.analytics.ModelPerformanceResponse.ModelComparisonSummary;
import com.jpmc.midascore.dto.analytics.ModelPerformanceResponse.ModelMetricEntry;
import com.jpmc.midascore.dto.analytics.TransactionPatternsResponse;
import com.jpmc.midascore.dto.analytics.TransactionPatternsResponse.*;
import com.jpmc.midascore.dto.analytics.TransactionStatusResponse;
import com.jpmc.midascore.dto.analytics.TransactionStatusResponse.RejectionCategory;
import com.jpmc.midascore.dto.analytics.TransactionTrendResponse;
import com.jpmc.midascore.dto.analytics.TransactionTrendResponse.TrendPoint;
import com.jpmc.midascore.entity.FraudPredictionStatus;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.exception.InvalidTransactionException;
import com.jpmc.midascore.reporting.ReportingDataService;
import com.jpmc.midascore.reporting.dto.ModelPerformanceExport;
import com.jpmc.midascore.repository.AnalyticsRepository;
import com.jpmc.midascore.service.AnalyticsDateService.DateRange;
import com.jpmc.midascore.service.AnalyticsDateService.TrendInterval;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class FinancialAnalyticsService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal ZERO_MONEY = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final List<String> AMOUNT_CATEGORIES = List.of("SMALL", "MEDIUM", "LARGE", "VERY_LARGE");

    private final AnalyticsRepository analyticsRepository;
    private final AnalyticsDateService dateService;
    private final CustomerAnalyticsService customerAnalyticsService;
    private final ReportingDataService reportingDataService;

    public FinancialAnalyticsService(
            AnalyticsRepository analyticsRepository,
            AnalyticsDateService dateService,
            CustomerAnalyticsService customerAnalyticsService,
            ReportingDataService reportingDataService) {
        this.analyticsRepository = analyticsRepository;
        this.dateService = dateService;
        this.customerAnalyticsService = customerAnalyticsService;
        this.reportingDataService = reportingDataService;
    }

    public FinancialOverviewResponse getFinancialOverview(String startDateParam, String endDateParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        return buildOverviewForRange(range);
    }

    public BusinessOverviewResponse getBusinessOverview(String startDateParam, String endDateParam, String presetParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam, presetParam);
        FinancialOverviewResponse ov = buildOverviewForRange(range);
        CustomerInsightsResponse cust = customerAnalyticsService.getCustomerInsights(
                range.startDate().toString(), range.endDate().toString(), null);

        long calendarDays = ChronoUnit.DAYS.between(range.startDate(), range.endDate()) + 1;
        BigDecimal avgDailyValue = ov.totalTransactionValue()
                .divide(BigDecimal.valueOf(calendarDays), 2, RoundingMode.HALF_UP);
        BigDecimal avgDailyCount = BigDecimal.valueOf(ov.successfulTransactions())
                .divide(BigDecimal.valueOf(calendarDays), 2, RoundingMode.HALF_UP);
        BigDecimal failureRate = calculatePercentage(ov.failedTransactions(), ov.totalTransactions());
        BigDecimal customerActivityRate = calculatePercentage(ov.activeCustomers(), ov.totalAccounts());
        BigDecimal avgTxPerActive = ov.activeCustomers() > 0
                ? BigDecimal.valueOf(ov.successfulTransactions())
                        .divide(BigDecimal.valueOf(ov.activeCustomers()), 2, RoundingMode.HALF_UP)
                : null;
        BigDecimal incentiveRatio = ov.totalTransactionValue().compareTo(BigDecimal.ZERO) > 0
                ? ov.totalIncentives().multiply(HUNDRED).divide(ov.totalTransactionValue(), 2, RoundingMode.HALF_UP)
                : null;

        return new BusinessOverviewResponse(
                ov.startDate(),
                ov.endDate(),
                ov.timezone(),
                calendarDays,
                ov.totalAccounts(),
                ov.totalAccounts(),
                ov.activeCustomers(),
                cust.inactiveCustomers(),
                cust.insufficientDataCustomers(),
                ov.totalTransactions(),
                ov.successfulTransactions(),
                ov.rejectedTransactions(),
                ov.failedTransactions(),
                ov.pendingTransactions(),
                ov.totalTransactionValue(),
                ov.totalIncentives(),
                ov.averageTransactionValue(),
                ov.highestTransaction(),
                ov.lowestTransaction(),
                avgDailyValue,
                avgDailyCount,
                ov.successRate(),
                ov.rejectionRate(),
                failureRate,
                customerActivityRate,
                avgTxPerActive,
                incentiveRatio,
                ov.suspiciousTransactions()
        );
    }

    private FinancialOverviewResponse buildOverviewForRange(DateRange range) {
        Object[] acc = analyticsRepository.getAccountSummary();
        long totalAccounts = ((Number) acc[0]).longValue();
        BigDecimal totalBalance = scaleMoney((BigDecimal) acc[1]);

        Object[] txAgg = analyticsRepository.getSuccessfulTransactionAggregates(range.startUtc(), range.endUtc());
        long successCount = ((Number) txAgg[0]).longValue();
        BigDecimal totalTxValue = scaleMoney((BigDecimal) txAgg[1]);
        BigDecimal totalIncentives = scaleMoney((BigDecimal) txAgg[2]);
        BigDecimal lowestTx = txAgg[3] != null ? scaleMoney((BigDecimal) txAgg[3]) : ZERO_MONEY;
        BigDecimal highestTx = txAgg[4] != null ? scaleMoney((BigDecimal) txAgg[4]) : ZERO_MONEY;

        BigDecimal avgTxValue = successCount > 0
                ? totalTxValue.divide(BigDecimal.valueOf(successCount), 2, RoundingMode.HALF_UP)
                : ZERO_MONEY;

        long pendingCount = analyticsRepository.countPendingTransactions(range.startUtc(), range.endUtc());
        AuditTotals auditTotals = readAuditTotals(range.startUtc(), range.endUtc());

        long totalAttempts = successCount + auditTotals.rejected + auditTotals.failed + pendingCount;
        BigDecimal successRate = calculatePercentage(successCount, totalAttempts);
        BigDecimal rejectionRate = calculatePercentage(auditTotals.rejected, totalAttempts);

        long suspiciousCount = countSuspiciousPredictions(range.startUtc(), range.endUtc());
        long activeCustomers = analyticsRepository.countActiveCustomers(range.startUtc(), range.endUtc());

        return new FinancialOverviewResponse(
                range.startDate(),
                range.endDate(),
                range.zoneId().getId(),
                totalAccounts,
                totalBalance,
                totalTxValue,
                totalAttempts,
                successCount,
                auditTotals.rejected,
                auditTotals.failed,
                pendingCount,
                totalIncentives,
                avgTxValue,
                highestTx,
                lowestTx,
                successRate,
                rejectionRate,
                suspiciousCount,
                activeCustomers
        );
    }

    public TransactionTrendResponse getTransactionTrends(String startDateParam, String endDateParam, String intervalParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        TrendInterval interval = dateService.parseInterval(intervalParam);

        List<LocalDate> buckets = dateService.enumerateBuckets(range.startDate(), range.endDate(), interval);
        Map<LocalDate, TrendAccumulator> map = new LinkedHashMap<>();
        for (LocalDate b : buckets) {
            map.put(b, new TrendAccumulator());
        }

        for (Object[] row : analyticsRepository.getSuccessfulTransactionsLight(range.startUtc(), range.endUtc())) {
            Instant createdAt = (Instant) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            BigDecimal incentive = (BigDecimal) row[2];
            LocalDate bucket = dateService.bucketStart(createdAt, interval, range.zoneId());
            TrendAccumulator acc = map.get(bucket);
            if (acc != null) {
                acc.successCount++;
                acc.totalValue = acc.totalValue.add(amount);
                acc.totalIncentive = acc.totalIncentive.add(incentive);
            }
        }

        for (Object[] row : analyticsRepository.getAuditEventsLight(range.startUtc(), range.endUtc())) {
            Instant createdAt = (Instant) row[0];
            TransactionStatus status = (TransactionStatus) row[1];
            LocalDate bucket = dateService.bucketStart(createdAt, interval, range.zoneId());
            TrendAccumulator acc = map.get(bucket);
            if (acc != null) {
                if (status == TransactionStatus.REJECTED) {
                    acc.rejectedCount++;
                } else if (status == TransactionStatus.FAILED) {
                    acc.failedCount++;
                }
            }
        }

        for (Object[] row : analyticsRepository.getPredictionsInRange(range.startUtc(), range.endUtc())) {
            Instant createdAt = (Instant) row[0];
            FraudPredictionStatus predStatus = (FraudPredictionStatus) row[1];
            boolean suspicious = Boolean.TRUE.equals(row[4]);
            if (predStatus == FraudPredictionStatus.COMPLETED && suspicious) {
                LocalDate bucket = dateService.bucketStart(createdAt, interval, range.zoneId());
                TrendAccumulator acc = map.get(bucket);
                if (acc != null) {
                    acc.suspiciousCount++;
                }
            }
        }

        List<TrendPoint> points = new ArrayList<>();
        for (Map.Entry<LocalDate, TrendAccumulator> entry : map.entrySet()) {
            TrendAccumulator acc = entry.getValue();
            BigDecimal val = scaleMoney(acc.totalValue);
            BigDecimal avg = acc.successCount > 0
                    ? val.divide(BigDecimal.valueOf(acc.successCount), 2, RoundingMode.HALF_UP)
                    : ZERO_MONEY;
            points.add(new TrendPoint(
                    entry.getKey().toString(),
                    acc.successCount,
                    val,
                    avg,
                    scaleMoney(acc.totalIncentive),
                    acc.rejectedCount,
                    acc.failedCount,
                    acc.suspiciousCount
            ));
        }

        return new TransactionTrendResponse(interval.name(), range.startDate(), range.endDate(), range.zoneId().getId(), points);
    }

    public TransactionStatusResponse getTransactionStatus(String startDateParam, String endDateParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        Object[] txAgg = analyticsRepository.getSuccessfulTransactionAggregates(range.startUtc(), range.endUtc());
        long successCount = ((Number) txAgg[0]).longValue();
        long pendingCount = analyticsRepository.countPendingTransactions(range.startUtc(), range.endUtc());
        AuditTotals auditTotals = readAuditTotals(range.startUtc(), range.endUtc());

        long totalAttempts = successCount + auditTotals.rejected + auditTotals.failed + pendingCount;
        List<RejectionCategory> categories = getRejectionReasonsForRange(range);

        return new TransactionStatusResponse(
                range.startDate(),
                range.endDate(),
                range.zoneId().getId(),
                totalAttempts,
                successCount,
                auditTotals.rejected,
                auditTotals.failed,
                pendingCount,
                calculatePercentage(successCount, totalAttempts),
                calculatePercentage(auditTotals.rejected, totalAttempts),
                calculatePercentage(auditTotals.failed, totalAttempts),
                categories
        );
    }

    public List<RejectionCategory> getRejectionReasons(String startDateParam, String endDateParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        return getRejectionReasonsForRange(range);
    }

    private List<RejectionCategory> getRejectionReasonsForRange(DateRange range) {
        List<String> reasons = analyticsRepository.getRejectionFailureReasons(range.startUtc(), range.endUtc());
        Map<String, Long> grouped = new LinkedHashMap<>();
        for (String reason : reasons) {
            String cat = classifyRejectionReason(reason);
            grouped.merge(cat, 1L, Long::sum);
        }

        long total = reasons.size();
        return grouped.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .map(e -> new RejectionCategory(e.getKey(), e.getValue(), calculatePercentage(e.getValue(), total)))
                .toList();
    }

    public FinancialComparisonResponse getFinancialComparison(
            String startDateParam, String endDateParam, String comparisonTypeParam) {
        return getFinancialComparison(startDateParam, endDateParam, comparisonTypeParam, null);
    }

    public FinancialComparisonResponse getFinancialComparison(
            String startDateParam, String endDateParam, String comparisonTypeParam, String presetParam) {
        DateRange current = dateService.resolve(startDateParam, endDateParam, presetParam);
        String compType = (comparisonTypeParam == null || comparisonTypeParam.isBlank())
                ? "PREVIOUS_PERIOD"
                : comparisonTypeParam.trim().toUpperCase();

        LocalDate prevStart;
        LocalDate prevEnd;
        long spanDays = ChronoUnit.DAYS.between(current.startDate(), current.endDate()) + 1;

        switch (compType) {
            case "PREVIOUS_PERIOD" -> {
                prevEnd = current.startDate().minusDays(1);
                prevStart = prevEnd.minusDays(spanDays - 1);
            }
            case "MONTH_TO_DATE" -> {
                prevStart = current.startDate().minusMonths(1);
                LocalDate prevMonthEnd = prevStart.withDayOfMonth(prevStart.lengthOfMonth());
                LocalDate candidateEnd = current.endDate().minusMonths(1);
                prevEnd = candidateEnd.isAfter(prevMonthEnd) ? prevMonthEnd : candidateEnd;
            }
            case "WEEK_TO_DATE" -> {
                prevStart = current.startDate().minusWeeks(1);
                prevEnd = current.endDate().minusWeeks(1);
            }
            default -> throw new InvalidTransactionException(
                    "Unsupported comparisonType '" + comparisonTypeParam + "'. Allowed: PREVIOUS_PERIOD, MONTH_TO_DATE, WEEK_TO_DATE.");
        }

        DateRange previous = new DateRange(
                prevStart,
                prevEnd,
                prevStart.atStartOfDay(current.zoneId()).toInstant(),
                prevEnd.plusDays(1).atStartOfDay(current.zoneId()).toInstant(),
                current.zoneId()
        );

        FinancialOverviewResponse curOv = buildOverviewForRange(current);
        FinancialOverviewResponse prevOv = buildOverviewForRange(previous);

        BigDecimal curFailRate = calculatePercentage(curOv.failedTransactions(), curOv.totalTransactions());
        BigDecimal prevFailRate = calculatePercentage(prevOv.failedTransactions(), prevOv.totalTransactions());
        BigDecimal curCoverage = calculatePercentage(countCompletedPredictions(current.startUtc(), current.endUtc()), curOv.successfulTransactions());
        BigDecimal prevCoverage = calculatePercentage(countCompletedPredictions(previous.startUtc(), previous.endUtc()), prevOv.successfulTransactions());

        List<MetricComparison> comparisons = List.of(
                buildComparison("TRANSACTION_VALUE", curOv.totalTransactionValue(), prevOv.totalTransactionValue()),
                buildComparison("TRANSACTION_COUNT", BigDecimal.valueOf(curOv.successfulTransactions()), BigDecimal.valueOf(prevOv.successfulTransactions())),
                buildComparison("AVERAGE_TRANSACTION_VALUE", curOv.averageTransactionValue(), prevOv.averageTransactionValue()),
                buildComparison("ACTIVE_CUSTOMERS", BigDecimal.valueOf(curOv.activeCustomers()), BigDecimal.valueOf(prevOv.activeCustomers())),
                buildComparison("TOTAL_INCENTIVES", curOv.totalIncentives(), prevOv.totalIncentives()),
                buildComparison("SUSPICIOUS_ALERTS", BigDecimal.valueOf(curOv.suspiciousTransactions()), BigDecimal.valueOf(prevOv.suspiciousTransactions())),
                buildRateComparison("SUCCESS_RATE", curOv.successRate(), prevOv.successRate()),
                buildRateComparison("REJECTION_RATE", curOv.rejectionRate(), prevOv.rejectionRate()),
                buildRateComparison("FAILURE_RATE", curFailRate, prevFailRate),
                buildRateComparison("PREDICTION_COVERAGE", curCoverage, prevCoverage)
        );

        return new FinancialComparisonResponse(
                current.startDate(), current.endDate(),
                previous.startDate(), previous.endDate(),
                current.zoneId().getId(), comparisons
        );
    }

    public TransactionPatternsResponse getTransactionPatterns(String startDateParam, String endDateParam, String presetParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam, presetParam);
        List<Object[]> successRows = analyticsRepository.getSuccessfulTransactionsLight(range.startUtc(), range.endUtc());
        List<Object[]> auditRows = analyticsRepository.getAuditEventsLight(range.startUtc(), range.endUtc());
        List<Object[]> failureReasonRows = analyticsRepository.getAuditFailureReasons(range.startUtc(), range.endUtc());

        long[] hourCounts = new long[24];
        BigDecimal[] hourAmounts = new BigDecimal[24];
        Arrays.fill(hourAmounts, BigDecimal.ZERO);

        Map<DayOfWeek, long[]> dowCounts = new EnumMap<>(DayOfWeek.class); // [0]=success, [1]=nonSuccessAttempts
        Map<DayOfWeek, BigDecimal> dowAmounts = new EnumMap<>(DayOfWeek.class);
        for (DayOfWeek dow : DayOfWeek.values()) {
            dowCounts.put(dow, new long[2]);
            dowAmounts.put(dow, BigDecimal.ZERO);
        }

        long weekdayCount = 0;
        long weekendCount = 0;
        BigDecimal weekdayValue = BigDecimal.ZERO;
        BigDecimal weekendValue = BigDecimal.ZERO;

        Map<String, long[]> catCounts = new LinkedHashMap<>();
        Map<String, BigDecimal> catAmounts = new LinkedHashMap<>();
        for (String cat : AMOUNT_CATEGORIES) {
            catCounts.put(cat, new long[1]);
            catAmounts.put(cat, BigDecimal.ZERO);
        }

        BigDecimal totalSettledValue = BigDecimal.ZERO;
        for (Object[] row : successRows) {
            Instant createdAt = (Instant) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            ZonedDateTime zdt = createdAt.atZone(range.zoneId());

            int hour = zdt.getHour();
            hourCounts[hour]++;
            hourAmounts[hour] = hourAmounts[hour].add(amount);

            DayOfWeek dow = zdt.getDayOfWeek();
            dowCounts.get(dow)[0]++;
            dowAmounts.put(dow, dowAmounts.get(dow).add(amount));

            if (dow == DayOfWeek.SATURDAY || dow == DayOfWeek.SUNDAY) {
                weekendCount++;
                weekendValue = weekendValue.add(amount);
            } else {
                weekdayCount++;
                weekdayValue = weekdayValue.add(amount);
            }

            String cat = ReportingDataService.categorizeAmount(amount);
            catCounts.get(cat)[0]++;
            catAmounts.put(cat, catAmounts.get(cat).add(amount));
            totalSettledValue = totalSettledValue.add(amount);
        }

        for (Object[] row : auditRows) {
            Instant createdAt = (Instant) row[0];
            TransactionStatus st = (TransactionStatus) row[1];
            if (st == TransactionStatus.REJECTED || st == TransactionStatus.FAILED) {
                DayOfWeek dow = createdAt.atZone(range.zoneId()).getDayOfWeek();
                dowCounts.get(dow)[1]++;
            }
        }

        List<HourlyPattern> hourlyList = new ArrayList<>(24);
        Integer peakHour = null;
        long maxHourCount = 0;
        for (int h = 0; h < 24; h++) {
            long cnt = hourCounts[h];
            BigDecimal amt = scaleMoney(hourAmounts[h]);
            BigDecimal avg = cnt > 0 ? amt.divide(BigDecimal.valueOf(cnt), 2, RoundingMode.HALF_UP) : ZERO_MONEY;
            hourlyList.add(new HourlyPattern(h, cnt, amt, avg));
            if (cnt > maxHourCount) {
                maxHourCount = cnt;
                peakHour = h;
            }
        }

        List<DayOfWeekPattern> dowList = new ArrayList<>(7);
        for (DayOfWeek dow : DayOfWeek.values()) {
            long succ = dowCounts.get(dow)[0];
            long fail = dowCounts.get(dow)[1];
            BigDecimal amt = scaleMoney(dowAmounts.get(dow));
            BigDecimal avg = succ > 0 ? amt.divide(BigDecimal.valueOf(succ), 2, RoundingMode.HALF_UP) : ZERO_MONEY;
            BigDecimal rate = calculatePercentage(succ, succ + fail);
            dowList.add(new DayOfWeekPattern(dow.name(), dow.getValue(), succ, amt, avg, rate));
        }

        BigDecimal scaledWeekdayVal = scaleMoney(weekdayValue);
        BigDecimal scaledWeekendVal = scaleMoney(weekendValue);
        BigDecimal scaledTotalVal = scaleMoney(totalSettledValue);
        WeekdayWeekendSummary wwSummary = new WeekdayWeekendSummary(
                weekdayCount,
                weekendCount,
                scaledWeekdayVal,
                scaledWeekendVal,
                calculatePercentageMoney(scaledWeekdayVal, scaledTotalVal),
                calculatePercentageMoney(scaledWeekendVal, scaledTotalVal)
        );

        long totalSuccessCount = successRows.size();
        List<AmountCategoryDistribution> amountDist = new ArrayList<>(AMOUNT_CATEGORIES.size());
        for (String cat : AMOUNT_CATEGORIES) {
            long cnt = catCounts.get(cat)[0];
            BigDecimal amt = scaleMoney(catAmounts.get(cat));
            amountDist.add(new AmountCategoryDistribution(
                    cat,
                    cnt,
                    amt,
                    calculatePercentage(cnt, totalSuccessCount),
                    calculatePercentageMoney(amt, scaledTotalVal)
            ));
        }

        FailureAnalysisSummary failureSummary = buildFailureAnalysis(failureReasonRows);

        return new TransactionPatternsResponse(
                range.startDate(),
                range.endDate(),
                range.zoneId().getId(),
                peakHour,
                hourlyList,
                dowList,
                wwSummary,
                amountDist,
                failureSummary
        );
    }

    public ModelPerformanceResponse getModelPerformance() {
        List<ModelPerformanceExport> exports = reportingDataService.buildVerifiedModelPerformance();
        if (exports == null || exports.isEmpty()) {
            return new ModelPerformanceResponse(
                    "OFFLINE_PAYSIM_EVALUATION",
                    "PaySim",
                    false,
                    "Verified offline ML evaluation results are currently unavailable.",
                    List.of(),
                    null
            );
        }

        List<ModelMetricEntry> entries = exports.stream()
                .map(e -> new ModelMetricEntry(
                        e.modelVersion(),
                        e.modelAlgorithm(),
                        e.datasetName(),
                        e.evaluationSplit(),
                        e.transactionCategory(),
                        e.decisionThreshold(),
                        e.totalRecords(),
                        e.actualFraudCount(),
                        e.truePositive(),
                        e.trueNegative(),
                        e.falsePositive(),
                        e.falseNegative(),
                        e.accuracy(),
                        e.precision(),
                        e.recall(),
                        e.f1Score(),
                        e.rocAuc(),
                        e.averagePrecision(),
                        calculateRate(e.falsePositive(), e.trueNegative()),
                        calculateRate(e.falseNegative(), e.truePositive())
                ))
                .toList();

        ModelMetricEntry v1TestAll = findEntry(entries, "1.0.0", "TEST", "ALL");
        ModelMetricEntry v11TestAll = findEntry(entries, "1.1.0", "TEST", "ALL");
        ModelComparisonSummary comparison = null;
        if (v1TestAll != null && v11TestAll != null) {
            Long fpReduction = (v1TestAll.falsePositives() != null && v11TestAll.falsePositives() != null)
                    ? v1TestAll.falsePositives() - v11TestAll.falsePositives()
                    : null;
            BigDecimal fpReductionPct = (fpReduction != null && v1TestAll.falsePositives() > 0)
                    ? BigDecimal.valueOf(fpReduction).multiply(HUNDRED)
                            .divide(BigDecimal.valueOf(v1TestAll.falsePositives()), 2, RoundingMode.HALF_UP)
                    : null;
            Long fnIncrease = (v1TestAll.falseNegatives() != null && v11TestAll.falseNegatives() != null)
                    ? v11TestAll.falseNegatives() - v1TestAll.falseNegatives()
                    : null;
            Long detectedChange = (v1TestAll.truePositives() != null && v11TestAll.truePositives() != null)
                    ? v11TestAll.truePositives() - v1TestAll.truePositives()
                    : null;
            comparison = new ModelComparisonSummary(
                    "1.0.0",
                    "1.1.0",
                    "TEST",
                    "ALL",
                    v11TestAll.precision().subtract(v1TestAll.precision()),
                    v11TestAll.recall().subtract(v1TestAll.recall()),
                    v11TestAll.f1Score().subtract(v1TestAll.f1Score()),
                    fpReduction,
                    fpReductionPct,
                    fnIncrease,
                    detectedChange
            );
        }

        return new ModelPerformanceResponse(
                "OFFLINE_PAYSIM_EVALUATION",
                "PaySim",
                true,
                "Offline PaySim benchmark evaluation metrics; separate from live operational fraud monitoring.",
                entries,
                comparison
        );
    }

    public BusinessInsightsResponse getBusinessInsights(String startDateParam, String endDateParam, String presetParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam, presetParam);
        String startStr = range.startDate().toString();
        String endStr = range.endDate().toString();
        String periodLabel = startStr + " to " + endStr;

        FinancialComparisonResponse comparison = getFinancialComparison(startStr, endStr, "PREVIOUS_PERIOD", null);
        TransactionPatternsResponse patterns = getTransactionPatterns(startStr, endStr, null);
        CustomerInsightsResponse customerInsights = customerAnalyticsService.getCustomerInsights(startStr, endStr, null);

        List<BusinessInsight> insights = new ArrayList<>();

        findMetric(comparison, "TRANSACTION_VALUE").ifPresent(m -> {
            if (!"UNCHANGED".equals(m.direction()) && !"INSUFFICIENT_DATA".equals(m.direction())) {
                String verb = "INCREASE".equals(m.direction()) ? "increased" : "decreased";
                String pctText = m.percentageChange() != null ? " (" + m.percentageChange() + "%)" : "";
                insights.add(new BusinessInsight(
                        "VOLUME",
                        "Transaction Volume " + ("INCREASE".equals(m.direction()) ? "Growth" : "Decline"),
                        "Settled transaction value " + verb + " from " + m.previousValue() + " to " + m.currentValue() + pctText + ".",
                        m.currentValue(), m.previousValue(), m.absoluteChange(), m.direction(), periodLabel));
            }
        });

        findMetric(comparison, "SUCCESS_RATE").ifPresent(m -> {
            if (!"UNCHANGED".equals(m.direction()) && !"INSUFFICIENT_DATA".equals(m.direction())) {
                String verb = "INCREASE".equals(m.direction()) ? "improved" : "decreased";
                insights.add(new BusinessInsight(
                        "RELIABILITY",
                        "Transaction Success Rate " + ("INCREASE".equals(m.direction()) ? "Improved" : "Declined"),
                        "Transaction success rate " + verb + " from " + m.previousValue() + "% to " + m.currentValue() + "%.",
                        m.currentValue(), m.previousValue(), m.percentagePointChange(), m.direction(), periodLabel));
            }
        });

        if (patterns.peakHour() != null) {
            HourlyPattern peak = patterns.hourlyDistribution().get(patterns.peakHour());
            insights.add(new BusinessInsight(
                    "TIMING",
                    "Peak Transaction Hour",
                    String.format("Hour %02d:00 (%s) recorded the highest settled volume with %d transactions totaling %s.",
                            peak.hour(), range.zoneId().getId(), peak.transactionCount(), peak.totalSettledAmount()),
                    BigDecimal.valueOf(peak.transactionCount()), null, null, "PEAK", periodLabel));
        }

        if (patterns.failureAnalysis().totalRejectedAndFailedAttempts() > 0 && !patterns.failureAnalysis().categories().isEmpty()) {
            FailureCategoryItem topFailure = patterns.failureAnalysis().categories().get(0);
            insights.add(new BusinessInsight(
                    "FAILURES",
                    "Leading Failure Category",
                    topFailure.category() + " (" + topFailure.outcomeType() + ") accounted for " + topFailure.attemptCount()
                            + " attempts (" + topFailure.percentageContribution() + "% of failures).",
                    BigDecimal.valueOf(topFailure.attemptCount()), null, null, "HIGHEST", periodLabel));
        }

        AmountCategoryDistribution topAmountCat = patterns.amountDistribution().stream()
                .filter(c -> c.transactionCount() > 0)
                .max(Comparator.comparing(AmountCategoryDistribution::totalAmount))
                .orElse(null);
        if (topAmountCat != null) {
            insights.add(new BusinessInsight(
                    "AMOUNT_DISTRIBUTION",
                    "Dominant Amount Tier",
                    topAmountCat.category() + " transactions contributed " + topAmountCat.percentageOfTotalValue()
                            + "% of total settled value (" + topAmountCat.totalAmount() + ").",
                    topAmountCat.totalAmount(), null, null, "DOMINANT", periodLabel));
        }

        if (insights.size() < 5 && customerInsights.totalCustomers() > 0 && customerInsights.activeCustomers() > 0) {
            String topSeg = dominantSegment(customerInsights);
            insights.add(new BusinessInsight(
                    "CUSTOMERS",
                    "Customer Activity Snapshot",
                    customerInsights.activeCustomers() + " of " + customerInsights.totalCustomers()
                            + " customers were active (" + customerInsights.customerActivityPercentage()
                            + "%), with " + topSeg + " as the largest segment.",
                    customerInsights.customerActivityPercentage(), null, null, "INFO", periodLabel));
        }

        if (insights.isEmpty()) {
            insights.add(new BusinessInsight(
                    "GENERAL",
                    "Insufficient Period Activity",
                    "No settled or attempted transactions were recorded in the selected reporting period.",
                    BigDecimal.ZERO, null, null, "INSUFFICIENT_DATA", periodLabel));
        }

        return new BusinessInsightsResponse(
                range.startDate(),
                range.endDate(),
                range.zoneId().getId(),
                insights.size() > 5 ? insights.subList(0, 5) : insights
        );
    }

    private FailureAnalysisSummary buildFailureAnalysis(List<Object[]> failureReasonRows) {
        Map<String, long[]> counts = new LinkedHashMap<>();
        Map<String, String> outcomeByKey = new HashMap<>();
        Map<String, Long> rejectionOnlyCounts = new HashMap<>();
        Map<String, Long> failureOnlyCounts = new HashMap<>();

        for (Object[] row : failureReasonRows) {
            TransactionStatus st = (TransactionStatus) row[0];
            String reason = (String) row[1];
            String cat = ReportingDataService.categorizeFailureReason(reason);
            String key = st.name() + "|" + cat;
            counts.computeIfAbsent(key, k -> new long[1])[0]++;
            outcomeByKey.put(key, st.name());
            if (st == TransactionStatus.REJECTED) {
                rejectionOnlyCounts.merge(cat, 1L, Long::sum);
            } else if (st == TransactionStatus.FAILED) {
                failureOnlyCounts.merge(cat, 1L, Long::sum);
            }
        }

        long total = failureReasonRows.size();
        List<FailureCategoryItem> items = counts.entrySet().stream()
                .sorted(Comparator.<Map.Entry<String, long[]>>comparingLong(e -> e.getValue()[0]).reversed()
                        .thenComparing(Map.Entry::getKey))
                .map(e -> {
                    String cat = e.getKey().substring(e.getKey().indexOf('|') + 1);
                    long cnt = e.getValue()[0];
                    return new FailureCategoryItem(cat, outcomeByKey.get(e.getKey()), cnt, calculatePercentage(cnt, total));
                })
                .toList();

        String topRejection = rejectionOnlyCounts.entrySet().stream()
                .max(Map.Entry.<String, Long>comparingByValue().thenComparing(Map.Entry.comparingByKey()))
                .map(Map.Entry::getKey)
                .orElse(null);
        String topFailure = failureOnlyCounts.entrySet().stream()
                .max(Map.Entry.<String, Long>comparingByValue().thenComparing(Map.Entry.comparingByKey()))
                .map(Map.Entry::getKey)
                .orElse(null);

        return new FailureAnalysisSummary(total, topRejection, topFailure, items);
    }

    private MetricComparison buildRateComparison(String metric, BigDecimal current, BigDecimal previous) {
        if (current == null || previous == null) {
            return new MetricComparison(metric, current, previous, null, null, null, "INSUFFICIENT_DATA");
        }
        BigDecimal abs = current.subtract(previous).setScale(2, RoundingMode.HALF_UP);
        BigDecimal pct = calculateGrowthPercentage(current, previous);
        int cmp = current.compareTo(previous);
        String direction = cmp > 0 ? "INCREASE" : (cmp < 0 ? "DECREASE" : "UNCHANGED");
        return new MetricComparison(metric, current, previous, abs, pct, abs, direction);
    }

    private static BigDecimal calculateRate(Long numerator, Long denominatorComplement) {
        if (numerator == null || denominatorComplement == null) {
            return null;
        }
        long denom = numerator + denominatorComplement;
        if (denom <= 0) {
            return null;
        }
        return BigDecimal.valueOf(numerator).divide(BigDecimal.valueOf(denom), 4, RoundingMode.HALF_UP);
    }

    private static ModelMetricEntry findEntry(List<ModelMetricEntry> entries, String version, String split, String cat) {
        return entries.stream()
                .filter(e -> version.equals(e.modelVersion()) && split.equals(e.evaluationSplit()) && cat.equals(e.transactionCategory()))
                .findFirst()
                .orElse(null);
    }

    private static Optional<MetricComparison> findMetric(FinancialComparisonResponse comp, String metric) {
        return comp.comparisons().stream().filter(c -> metric.equals(c.metric())).findFirst();
    }

    private static String dominantSegment(CustomerInsightsResponse ci) {
        Map<String, Long> segs = new LinkedHashMap<>();
        segs.put("HIGH_ACTIVITY", ci.highActivityCustomers());
        segs.put("MODERATE_ACTIVITY", ci.moderateActivityCustomers());
        segs.put("LOW_ACTIVITY", ci.lowActivityCustomers());
        segs.put("INACTIVE", ci.inactiveCustomers());
        segs.put("INSUFFICIENT_DATA", ci.insufficientDataCustomers());
        return segs.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse("INSUFFICIENT_DATA");
    }

    private long countCompletedPredictions(Instant startUtc, Instant endUtc) {
        long cnt = 0;
        for (Object[] row : analyticsRepository.getPredictionsInRange(startUtc, endUtc)) {
            if (row[1] == FraudPredictionStatus.COMPLETED) {
                cnt++;
            }
        }
        return cnt;
    }

    private static BigDecimal calculatePercentageMoney(BigDecimal numerator, BigDecimal denominator) {
        if (numerator == null || denominator == null || denominator.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        return numerator.multiply(HUNDRED).divide(denominator, 2, RoundingMode.HALF_UP);
    }

    public BigDecimal calculateGrowthPercentage(BigDecimal currentValue, BigDecimal previousValue) {
        if (currentValue == null || previousValue == null || previousValue.compareTo(BigDecimal.ZERO) == 0) {
            return null;
        }
        return currentValue.subtract(previousValue)
                .multiply(HUNDRED)
                .divide(previousValue, 2, RoundingMode.HALF_UP);
    }

    private MetricComparison buildComparison(String metric, BigDecimal current, BigDecimal previous) {
        BigDecimal cur = current != null ? current : BigDecimal.ZERO;
        BigDecimal prev = previous != null ? previous : BigDecimal.ZERO;
        BigDecimal abs = cur.subtract(prev);
        BigDecimal pct = calculateGrowthPercentage(cur, prev);
        int cmp = cur.compareTo(prev);
        String direction = cmp > 0 ? "INCREASE" : (cmp < 0 ? "DECREASE" : "UNCHANGED");
        return new MetricComparison(metric, cur, prev, abs, pct, direction);
    }

    private String classifyRejectionReason(String reason) {
        if (reason == null) {
            return "OTHER_VALIDATION_FAILURE";
        }
        String lower = reason.toLowerCase(Locale.ROOT);
        if (lower.contains("insufficient")) {
            return "INSUFFICIENT_BALANCE";
        }
        if (lower.contains("sender account")) {
            return "INVALID_SENDER";
        }
        if (lower.contains("recipient account")) {
            return "INVALID_RECIPIENT";
        }
        if (lower.contains("same")) {
            return "SELF_TRANSFER";
        }
        if (lower.contains("amount") || lower.contains("decimal") || lower.contains("limit")) {
            return "INVALID_AMOUNT";
        }
        return "OTHER_VALIDATION_FAILURE";
    }

    private AuditTotals readAuditTotals(Instant startUtc, Instant endUtc) {
        long rejected = 0;
        long failed = 0;
        for (Object[] row : analyticsRepository.getAuditCountsByStatus(startUtc, endUtc)) {
            TransactionStatus st = (TransactionStatus) row[0];
            long cnt = ((Number) row[1]).longValue();
            if (st == TransactionStatus.REJECTED) {
                rejected = cnt;
            } else if (st == TransactionStatus.FAILED) {
                failed = cnt;
            }
        }
        return new AuditTotals(rejected, failed);
    }

    private long countSuspiciousPredictions(Instant startUtc, Instant endUtc) {
        long cnt = 0;
        for (Object[] row : analyticsRepository.getPredictionsInRange(startUtc, endUtc)) {
            FraudPredictionStatus status = (FraudPredictionStatus) row[1];
            boolean suspicious = Boolean.TRUE.equals(row[4]);
            if (status == FraudPredictionStatus.COMPLETED && suspicious) {
                cnt++;
            }
        }
        return cnt;
    }

    public static BigDecimal calculatePercentage(long numerator, long denominator) {
        if (denominator <= 0) {
            return null;
        }
        return BigDecimal.valueOf(numerator)
                .multiply(HUNDRED)
                .divide(BigDecimal.valueOf(denominator), 2, RoundingMode.HALF_UP);
    }

    private static BigDecimal scaleMoney(BigDecimal val) {
        return val == null ? ZERO_MONEY : val.setScale(2, RoundingMode.HALF_UP);
    }

    private record AuditTotals(long rejected, long failed) {
    }

    private static class TrendAccumulator {
        long successCount = 0;
        BigDecimal totalValue = BigDecimal.ZERO;
        BigDecimal totalIncentive = BigDecimal.ZERO;
        long rejectedCount = 0;
        long failedCount = 0;
        long suspiciousCount = 0;
    }
}
