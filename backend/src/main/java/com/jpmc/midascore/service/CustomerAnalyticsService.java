package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.dto.analytics.CustomerActivityResponse;
import com.jpmc.midascore.dto.analytics.CustomerActivityResponse.CashFlowPoint;
import com.jpmc.midascore.dto.analytics.CustomerActivityResponse.SegmentSummary;
import com.jpmc.midascore.dto.analytics.CustomerInsightsResponse;
import com.jpmc.midascore.dto.analytics.CustomerProfileResponse;
import com.jpmc.midascore.dto.analytics.CustomerRankingResponse;
import com.jpmc.midascore.dto.analytics.CustomerRankingResponse.RankedCustomer;
import com.jpmc.midascore.entity.FraudPrediction;
import com.jpmc.midascore.entity.FraudPredictionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.exception.InvalidTransactionException;
import com.jpmc.midascore.repository.AnalyticsRepository;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import com.jpmc.midascore.service.AnalyticsDateService.DateRange;
import com.jpmc.midascore.service.AnalyticsDateService.TrendInterval;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class CustomerAnalyticsService {

    private static final BigDecimal ZERO_MONEY = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final List<String> SEGMENT_ORDER = List.of(
            "HIGH_ACTIVITY", "MODERATE_ACTIVITY", "LOW_ACTIVITY", "INACTIVE", "INSUFFICIENT_DATA"
    );

    private final DatabaseConduit databaseConduit;
    private final AnalyticsRepository analyticsRepository;
    private final FraudPredictionRepository fraudPredictionRepository;
    private final AnalyticsDateService dateService;
    private final Clock clock;
    private final int highActivityMinTx;
    private final int moderateActivityMinTx;
    private final int lowActivityMinTx;

    public CustomerAnalyticsService(
            DatabaseConduit databaseConduit,
            AnalyticsRepository analyticsRepository,
            FraudPredictionRepository fraudPredictionRepository,
            AnalyticsDateService dateService,
            Clock clock,
            @Value("${analytics.segmentation.high-activity-min-tx:30}") int highActivityMinTx,
            @Value("${analytics.segmentation.moderate-activity-min-tx:10}") int moderateActivityMinTx,
            @Value("${analytics.segmentation.low-activity-min-tx:1}") int lowActivityMinTx) {
        this.databaseConduit = databaseConduit;
        this.analyticsRepository = analyticsRepository;
        this.fraudPredictionRepository = fraudPredictionRepository;
        this.dateService = dateService;
        this.clock = clock;
        this.highActivityMinTx = highActivityMinTx;
        this.moderateActivityMinTx = moderateActivityMinTx;
        this.lowActivityMinTx = lowActivityMinTx;
    }

    public CustomerProfileResponse getCustomerProfile(Long userId, String startDateParam, String endDateParam) {
        UserRecord account = requireCustomer(userId);
        DateRange range = dateService.resolve(startDateParam, endDateParam);

        Object[] outAgg = analyticsRepository.getCustomerOutgoingAggregates(userId, range.startUtc(), range.endUtc());
        long sentCount = ((Number) outAgg[0]).longValue();
        BigDecimal totalOutgoing = scaleMoney((BigDecimal) outAgg[1]);
        BigDecimal largestOutgoing = outAgg[2] != null ? scaleMoney((BigDecimal) outAgg[2]) : ZERO_MONEY;
        Instant lastSentAt = (Instant) outAgg[3];

        Object[] inAgg = analyticsRepository.getCustomerIncomingAggregates(userId, range.startUtc(), range.endUtc());
        long receivedCount = ((Number) inAgg[0]).longValue();
        BigDecimal totalIncoming = scaleMoney((BigDecimal) inAgg[1]);
        BigDecimal totalIncentives = scaleMoney((BigDecimal) inAgg[2]);
        BigDecimal largestIncoming = inAgg[3] != null ? scaleMoney((BigDecimal) inAgg[3]) : ZERO_MONEY;
        Instant lastReceivedAt = (Instant) inAgg[4];

        long totalTxCount = sentCount + receivedCount;
        BigDecimal netFlow = calculateNetFlow(totalIncoming, totalIncentives, totalOutgoing);
        BigDecimal avgOutgoing = sentCount > 0
                ? totalOutgoing.divide(BigDecimal.valueOf(sentCount), 2, RoundingMode.HALF_UP)
                : ZERO_MONEY;

        Instant lastSuccessAt = maxInstant(lastSentAt, lastReceivedAt);
        Instant latestAttemptAt = analyticsRepository.getCustomerLatestAttemptTimestamp(userId, range.startUtc(), range.endUtc());
        Instant mostRecentActivityAt = maxInstant(lastSuccessAt, latestAttemptAt);

        List<Object[]> txs = analyticsRepository.getCustomerTransactionsLight(userId, range.startUtc(), range.endUtc());
        Set<LocalDate> activeDaySet = new HashSet<>();
        Map<Integer, Long> hourCounts = new HashMap<>();
        List<String> outgoingTxIds = new ArrayList<>();

        for (Object[] row : txs) {
            Instant ts = (Instant) row[0];
            long senderId = ((Number) row[1]).longValue();
            String txId = (String) row[5];
            activeDaySet.add(ts.atZone(range.zoneId()).toLocalDate());
            int hourUtc = ts.atZone(ZoneOffset.UTC).getHour();
            hourCounts.merge(hourUtc, 1L, Long::sum);
            if (senderId == userId) {
                outgoingTxIds.add(txId);
            }
        }

        long activeDays = activeDaySet.size();
        BigDecimal avgDailyOutgoing = activeDays > 0
                ? totalOutgoing.divide(BigDecimal.valueOf(activeDays), 2, RoundingMode.HALF_UP)
                : ZERO_MONEY;

        Integer mostActiveHour = hourCounts.entrySet().stream()
                .max(Map.Entry.<Integer, Long>comparingByValue()
                        .thenComparing(Map.Entry.comparingByKey(Comparator.reverseOrder())))
                .map(Map.Entry::getKey)
                .orElse(null);

        Long daysSinceLastTx = lastSuccessAt != null
                ? Math.max(0L, ChronoUnit.DAYS.between(
                        lastSuccessAt.atZone(range.zoneId()).toLocalDate(),
                        LocalDate.now(clock.withZone(range.zoneId()))))
                : null;

        long priorCount = analyticsRepository.countCustomerHistoricalTransactions(userId, range.startUtc());
        String segment = classifySegment(totalTxCount, priorCount);

        // Risk summary over outgoing transactions
        long completedPreds = 0;
        long suspiciousCount = 0;
        long highRiskCount = 0;
        double scoreSum = 0.0;
        String latestPredStatus = null;
        Instant latestPredTime = null;

        for (String txId : outgoingTxIds) {
            Optional<FraudPrediction> predOpt = fraudPredictionRepository.findByTransactionId(txId);
            if (predOpt.isPresent()) {
                FraudPrediction fp = predOpt.get();
                if (latestPredTime == null || fp.getCreatedAt().isAfter(latestPredTime)) {
                    latestPredTime = fp.getCreatedAt();
                    latestPredStatus = fp.getPredictionStatus().name();
                }
                if (fp.getPredictionStatus() == FraudPredictionStatus.COMPLETED) {
                    completedPreds++;
                    if (fp.getRiskScore() != null) {
                        scoreSum += fp.getRiskScore();
                    }
                    if (fp.isSuspicious()) {
                        suspiciousCount++;
                    }
                    if ("HIGH".equalsIgnoreCase(fp.getRiskLevel())) {
                        highRiskCount++;
                    }
                }
            }
        }

        Double avgRiskScore = completedPreds > 0
                ? BigDecimal.valueOf(scoreSum / completedPreds).setScale(4, RoundingMode.HALF_UP).doubleValue()
                : null;
        BigDecimal predictionCoverage = FinancialAnalyticsService.calculatePercentage(completedPreds, sentCount);

        return new CustomerProfileResponse(
                account.getId(),
                account.getName(),
                range.startDate(),
                range.endDate(),
                range.zoneId().getId(),
                scaleMoney(account.getBalance()),
                lastSuccessAt,
                mostRecentActivityAt,
                totalIncoming,
                totalOutgoing,
                totalIncentives,
                netFlow,
                totalTxCount,
                sentCount,
                receivedCount,
                avgOutgoing,
                largestOutgoing,
                largestIncoming,
                activeDays,
                avgDailyOutgoing,
                mostActiveHour,
                daysSinceLastTx,
                segment,
                completedPreds,
                suspiciousCount,
                highRiskCount,
                avgRiskScore,
                latestPredStatus,
                predictionCoverage
        );
    }

    public CustomerActivityResponse getCustomerCashFlow(
            Long userId, String startDateParam, String endDateParam, String intervalParam) {
        requireCustomer(userId);
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        TrendInterval interval = dateService.parseInterval(intervalParam);

        List<LocalDate> buckets = dateService.enumerateBuckets(range.startDate(), range.endDate(), interval);
        Map<LocalDate, CashFlowAccumulator> map = new LinkedHashMap<>();
        for (LocalDate b : buckets) {
            map.put(b, new CashFlowAccumulator());
        }

        for (Object[] row : analyticsRepository.getCustomerTransactionsLight(userId, range.startUtc(), range.endUtc())) {
            Instant ts = (Instant) row[0];
            long senderId = ((Number) row[1]).longValue();
            long recipientId = ((Number) row[2]).longValue();
            BigDecimal amount = (BigDecimal) row[3];
            BigDecimal incentive = (BigDecimal) row[4];

            LocalDate bucket = dateService.bucketStart(ts, interval, range.zoneId());
            CashFlowAccumulator acc = map.get(bucket);
            if (acc != null) {
                if (recipientId == userId) {
                    acc.incoming = acc.incoming.add(amount);
                    acc.incentives = acc.incentives.add(incentive);
                    acc.incomingCount++;
                }
                if (senderId == userId) {
                    acc.outgoing = acc.outgoing.add(amount);
                    acc.outgoingCount++;
                }
            }
        }

        List<CashFlowPoint> points = new ArrayList<>();
        for (Map.Entry<LocalDate, CashFlowAccumulator> entry : map.entrySet()) {
            CashFlowAccumulator acc = entry.getValue();
            BigDecimal in = scaleMoney(acc.incoming);
            BigDecimal out = scaleMoney(acc.outgoing);
            BigDecimal inc = scaleMoney(acc.incentives);
            points.add(new CashFlowPoint(
                    entry.getKey().toString(),
                    in,
                    out,
                    inc,
                    calculateNetFlow(in, inc, out),
                    acc.incomingCount,
                    acc.outgoingCount
            ));
        }

        return new CustomerActivityResponse(range.startDate(), range.endDate(), range.zoneId().getId(), List.of(), points);
    }

    public CustomerActivityResponse getCustomerSegments(String startDateParam, String endDateParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        List<Object[]> rows = analyticsRepository.getCustomerActivityTotals(range.startUtc(), range.endUtc());

        Map<String, SegmentAccumulator> accMap = new LinkedHashMap<>();
        for (String seg : SEGMENT_ORDER) {
            accMap.put(seg, new SegmentAccumulator());
        }

        for (Object[] row : rows) {
            long sentCnt = ((Number) row[2]).longValue();
            BigDecimal sentAmt = (BigDecimal) row[3];
            long recvCnt = ((Number) row[4]).longValue();
            BigDecimal recvAmt = (BigDecimal) row[5];
            long priorCnt = ((Number) row[7]).longValue();

            long totalTx = sentCnt + recvCnt;
            BigDecimal totalValue = sentAmt.add(recvAmt);
            String segment = classifySegment(totalTx, priorCnt);

            SegmentAccumulator segAcc = accMap.get(segment);
            segAcc.customerCount++;
            segAcc.totalValue = segAcc.totalValue.add(totalValue);
            segAcc.totalTxCount += totalTx;
        }

        long totalCustomers = rows.size();
        List<SegmentSummary> summaries = new ArrayList<>();
        for (String seg : SEGMENT_ORDER) {
            SegmentAccumulator acc = accMap.get(seg);
            BigDecimal pct = FinancialAnalyticsService.calculatePercentage(acc.customerCount, totalCustomers);
            BigDecimal avgTx = acc.customerCount > 0
                    ? BigDecimal.valueOf(acc.totalTxCount).divide(BigDecimal.valueOf(acc.customerCount), 2, RoundingMode.HALF_UP)
                    : ZERO_MONEY;
            summaries.add(new SegmentSummary(
                    seg,
                    acc.customerCount,
                    pct != null ? pct : ZERO_MONEY,
                    scaleMoney(acc.totalValue),
                    avgTx
            ));
        }

        return new CustomerActivityResponse(range.startDate(), range.endDate(), range.zoneId().getId(), summaries, List.of());
    }

    public CustomerRankingResponse getTopCustomers(
            String startDateParam, String endDateParam, Integer limitParam, String sortByParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        int limit = (limitParam == null) ? 5 : limitParam;
        if (limit < 1 || limit > 100) {
            throw new InvalidTransactionException("limit must be between 1 and 100.");
        }

        String sortBy = (sortByParam == null || sortByParam.isBlank()) ? "TOTAL_SENT" : sortByParam.trim().toUpperCase();
        Comparator<CustomerRow> comparator = switch (sortBy) {
            case "TOTAL_SENT" -> Comparator.comparing((CustomerRow c) -> c.totalSent).reversed()
                    .thenComparingLong(c -> c.customerId);
            case "TOTAL_RECEIVED" -> Comparator.comparing((CustomerRow c) -> c.totalReceived).reversed()
                    .thenComparingLong(c -> c.customerId);
            case "TRANSACTION_COUNT" -> Comparator.comparingLong((CustomerRow c) -> c.txCount).reversed()
                    .thenComparingLong(c -> c.customerId);
            case "TOTAL_INCENTIVES" -> Comparator.comparing((CustomerRow c) -> c.totalIncentives).reversed()
                    .thenComparingLong(c -> c.customerId);
            default -> throw new InvalidTransactionException(
                    "Unsupported sortBy '" + sortByParam + "'. Allowed: TOTAL_SENT, TOTAL_RECEIVED, TRANSACTION_COUNT, TOTAL_INCENTIVES.");
        };

        List<CustomerRow> all = new ArrayList<>();
        for (Object[] row : analyticsRepository.getCustomerActivityTotals(range.startUtc(), range.endUtc())) {
            long id = ((Number) row[0]).longValue();
            String name = (String) row[1];
            long sentCnt = ((Number) row[2]).longValue();
            BigDecimal sentAmt = scaleMoney((BigDecimal) row[3]);
            long recvCnt = ((Number) row[4]).longValue();
            BigDecimal recvAmt = scaleMoney((BigDecimal) row[5]);
            BigDecimal incAmt = scaleMoney((BigDecimal) row[6]);
            all.add(new CustomerRow(id, name, sentAmt, recvAmt, sentCnt + recvCnt, incAmt));
        }

        all.sort(comparator);
        List<RankedCustomer> ranked = new ArrayList<>();
        int count = Math.min(limit, all.size());
        for (int i = 0; i < count; i++) {
            CustomerRow r = all.get(i);
            ranked.add(new RankedCustomer(i + 1, r.customerId, r.name, r.totalSent, r.totalReceived, r.txCount, r.totalIncentives));
        }

        return new CustomerRankingResponse(range.startDate(), range.endDate(), range.zoneId().getId(), sortBy, limit, ranked);
    }

    public CustomerInsightsResponse getCustomerInsights(String startDateParam, String endDateParam, String presetParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam, presetParam);
        Object[] accSummary = analyticsRepository.getAccountSummary();
        long totalAccounts = ((Number) accSummary[0]).longValue();
        BigDecimal totalBalance = scaleMoney((BigDecimal) accSummary[1]);
        BigDecimal avgBalance = totalAccounts > 0
                ? totalBalance.divide(BigDecimal.valueOf(totalAccounts), 2, RoundingMode.HALF_UP)
                : ZERO_MONEY;

        List<Object[]> rows = analyticsRepository.getCustomerActivityTotals(range.startUtc(), range.endUtc());
        long high = 0;
        long moderate = 0;
        long low = 0;
        long inactive = 0;
        long insufficient = 0;
        long totalSentCount = 0;
        long totalRecvCount = 0;
        BigDecimal totalSentValue = BigDecimal.ZERO;
        BigDecimal totalRecvValue = BigDecimal.ZERO;
        List<BigDecimal> outgoingAmounts = new ArrayList<>(rows.size());

        for (Object[] row : rows) {
            long sentCnt = ((Number) row[2]).longValue();
            BigDecimal sentAmt = scaleMoney((BigDecimal) row[3]);
            long recvCnt = ((Number) row[4]).longValue();
            BigDecimal recvAmt = scaleMoney((BigDecimal) row[5]);
            long priorCnt = ((Number) row[7]).longValue();

            String segment = classifySegment(sentCnt + recvCnt, priorCnt);
            switch (segment) {
                case "HIGH_ACTIVITY" -> high++;
                case "MODERATE_ACTIVITY" -> moderate++;
                case "LOW_ACTIVITY" -> low++;
                case "INACTIVE" -> inactive++;
                default -> insufficient++;
            }

            totalSentCount += sentCnt;
            totalRecvCount += recvCnt;
            totalSentValue = totalSentValue.add(sentAmt);
            totalRecvValue = totalRecvValue.add(recvAmt);
            outgoingAmounts.add(sentAmt);
        }

        long totalCustomers = rows.size();
        long activeCustomers = high + moderate + low;
        BigDecimal activityPct = FinancialAnalyticsService.calculatePercentage(activeCustomers, totalCustomers);

        BigDecimal avgOutgoing = totalSentCount > 0
                ? totalSentValue.divide(BigDecimal.valueOf(totalSentCount), 2, RoundingMode.HALF_UP)
                : ZERO_MONEY;
        BigDecimal avgIncoming = totalRecvCount > 0
                ? totalRecvValue.divide(BigDecimal.valueOf(totalRecvCount), 2, RoundingMode.HALF_UP)
                : ZERO_MONEY;

        outgoingAmounts.sort(Comparator.reverseOrder());
        BigDecimal top5Value = sumTop(outgoingAmounts, 5);
        BigDecimal top10Value = sumTop(outgoingAmounts, 10);
        BigDecimal scaledTotalSent = scaleMoney(totalSentValue);

        BigDecimal top5Pct = scaledTotalSent.compareTo(BigDecimal.ZERO) > 0
                ? top5Value.multiply(new BigDecimal("100")).divide(scaledTotalSent, 2, RoundingMode.HALF_UP)
                : null;
        BigDecimal top10Pct = scaledTotalSent.compareTo(BigDecimal.ZERO) > 0
                ? top10Value.multiply(new BigDecimal("100")).divide(scaledTotalSent, 2, RoundingMode.HALF_UP)
                : null;

        return new CustomerInsightsResponse(
                range.startDate(),
                range.endDate(),
                range.zoneId().getId(),
                totalCustomers,
                activeCustomers,
                inactive,
                insufficient,
                high,
                moderate,
                low,
                activityPct,
                avgBalance,
                avgOutgoing,
                avgIncoming,
                scaledTotalSent,
                top5Value,
                top5Pct,
                top10Value,
                top10Pct
        );
    }

    private static BigDecimal sumTop(List<BigDecimal> sortedDesc, int limit) {
        BigDecimal sum = BigDecimal.ZERO;
        int n = Math.min(limit, sortedDesc.size());
        for (int i = 0; i < n; i++) {
            sum = sum.add(sortedDesc.get(i));
        }
        return scaleMoney(sum);
    }

    public BigDecimal calculateNetFlow(BigDecimal incoming, BigDecimal incentives, BigDecimal outgoing) {
        return scaleMoney(incoming).add(scaleMoney(incentives)).subtract(scaleMoney(outgoing));
    }

    private String classifySegment(long periodTxCount, long priorTxCount) {
        if (periodTxCount >= highActivityMinTx) {
            return "HIGH_ACTIVITY";
        }
        if (periodTxCount >= moderateActivityMinTx) {
            return "MODERATE_ACTIVITY";
        }
        if (periodTxCount >= lowActivityMinTx) {
            return "LOW_ACTIVITY";
        }
        if (priorTxCount > 0) {
            return "INACTIVE";
        }
        return "INSUFFICIENT_DATA";
    }

    private UserRecord requireCustomer(Long userId) {
        if (userId == null || userId <= 0) {
            throw new InvalidTransactionException("Customer ID must be a positive number.");
        }
        UserRecord account = databaseConduit.findById(userId);
        if (account == null) {
            throw new AccountNotFoundException("Customer account not found: " + userId);
        }
        return account;
    }

    private static Instant maxInstant(Instant a, Instant b) {
        if (a == null) return b;
        if (b == null) return a;
        return a.isAfter(b) ? a : b;
    }

    private static BigDecimal scaleMoney(BigDecimal val) {
        return val == null ? ZERO_MONEY : val.setScale(2, RoundingMode.HALF_UP);
    }

    private record CustomerRow(long customerId, String name, BigDecimal totalSent, BigDecimal totalReceived, long txCount, BigDecimal totalIncentives) {
    }

    private static class CashFlowAccumulator {
        BigDecimal incoming = BigDecimal.ZERO;
        BigDecimal outgoing = BigDecimal.ZERO;
        BigDecimal incentives = BigDecimal.ZERO;
        long incomingCount = 0;
        long outgoingCount = 0;
    }

    private static class SegmentAccumulator {
        long customerCount = 0;
        BigDecimal totalValue = BigDecimal.ZERO;
        long totalTxCount = 0;
    }
}
