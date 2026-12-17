package com.jpmc.midascore.service;

import com.jpmc.midascore.dto.analytics.FraudAnalyticsResponse;
import com.jpmc.midascore.dto.analytics.FraudAnalyticsResponse.FraudTrendPoint;
import com.jpmc.midascore.dto.analytics.FraudAnalyticsResponse.RiskBucket;
import com.jpmc.midascore.entity.FraudPredictionStatus;
import com.jpmc.midascore.reporting.ReportingDataService;
import com.jpmc.midascore.repository.AnalyticsRepository;
import com.jpmc.midascore.service.AnalyticsDateService.DateRange;
import com.jpmc.midascore.service.AnalyticsDateService.TrendInterval;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class FraudAnalyticsService {

    private static final BigDecimal ZERO_MONEY = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final List<String> RISK_ORDER = List.of("LOW", "MEDIUM", "HIGH", "UNKNOWN", "NOT_EVALUATED");

    private final AnalyticsRepository analyticsRepository;
    private final AnalyticsDateService dateService;

    public FraudAnalyticsService(AnalyticsRepository analyticsRepository, AnalyticsDateService dateService) {
        this.analyticsRepository = analyticsRepository;
        this.dateService = dateService;
    }

    public FraudAnalyticsResponse getFraudOverview(String startDateParam, String endDateParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        List<Object[]> rows = analyticsRepository.getPredictionsInRange(range.startUtc(), range.endUtc());

        long total = rows.size();
        long completed = 0;
        long unavailable = 0;
        long notEvaluated = 0;
        long suspicious = 0;
        long nonSuspiciousCompleted = 0;
        long highRisk = 0;
        long mlServicePredictions = 0;
        long syntheticDemoPredictions = 0;
        double scoreSum = 0.0;
        long scoreCount = 0;
        Double highestScore = null;

        for (Object[] row : rows) {
            FraudPredictionStatus status = (FraudPredictionStatus) row[1];
            String riskLevel = (String) row[2];
            Double score = (Double) row[3];
            boolean isSuspicious = Boolean.TRUE.equals(row[4]);
            String modelVersion = (String) row[6];
            String source = ReportingDataService.resolvePredictionSource(modelVersion, status);
            if ("ML_SERVICE".equals(source)) {
                mlServicePredictions++;
            } else if ("SYNTHETIC_DEMO_FIXTURE".equals(source)) {
                syntheticDemoPredictions++;
            }

            if (status == FraudPredictionStatus.COMPLETED) {
                completed++;
                if (isSuspicious) {
                    suspicious++;
                } else {
                    nonSuspiciousCompleted++;
                }
                if ("HIGH".equalsIgnoreCase(riskLevel)) {
                    highRisk++;
                }
                if (score != null) {
                    scoreSum += score;
                    scoreCount++;
                    highestScore = (highestScore == null) ? score : Math.max(highestScore, score);
                }
            } else if (status == FraudPredictionStatus.UNAVAILABLE) {
                unavailable++;
            } else {
                notEvaluated++;
            }
        }

        Double avgScore = scoreCount > 0
                ? BigDecimal.valueOf(scoreSum / scoreCount).setScale(4, RoundingMode.HALF_UP).doubleValue()
                : null;
        Object[] txAgg = analyticsRepository.getSuccessfulTransactionAggregates(range.startUtc(), range.endUtc());
        long eligibleTxCount = ((Number) txAgg[0]).longValue();
        BigDecimal eligibleSettledValue = txAgg[1] != null ? ((BigDecimal) txAgg[1]).setScale(2, RoundingMode.HALF_UP) : ZERO_MONEY;
        long withPredictions = analyticsRepository.countEligibleTransactionsWithPredictions(range.startUtc(), range.endUtc());
        long withoutPredictionRecords = Math.max(0L, eligibleTxCount - withPredictions);

        BigDecimal suspiciousRate = FinancialAnalyticsService.calculatePercentage(suspicious, completed);
        BigDecimal predictionCoverage = FinancialAnalyticsService.calculatePercentage(completed, eligibleTxCount);
        BigDecimal suspiciousSettledAmount = analyticsRepository.getSuspiciousSettledAmount(range.startUtc(), range.endUtc());
        if (suspiciousSettledAmount == null) {
            suspiciousSettledAmount = ZERO_MONEY;
        } else {
            suspiciousSettledAmount = suspiciousSettledAmount.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal suspiciousValuePct = eligibleSettledValue.compareTo(BigDecimal.ZERO) > 0
                ? suspiciousSettledAmount.multiply(new BigDecimal("100")).divide(eligibleSettledValue, 2, RoundingMode.HALF_UP)
                : null;
        List<RiskBucket> riskDistribution = buildRiskDistribution(rows);

        return new FraudAnalyticsResponse(
                range.startDate(),
                range.endDate(),
                range.zoneId().getId(),
                total,
                completed,
                unavailable,
                notEvaluated,
                suspicious,
                nonSuspiciousCompleted,
                highRisk,
                avgScore,
                highestScore,
                suspiciousRate,
                predictionCoverage,
                suspiciousSettledAmount,
                riskDistribution,
                List.of(),
                eligibleTxCount,
                withoutPredictionRecords,
                suspiciousValuePct,
                mlServicePredictions,
                syntheticDemoPredictions
        );
    }

    public FraudAnalyticsResponse getFraudTrends(String startDateParam, String endDateParam, String intervalParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        TrendInterval interval = dateService.parseInterval(intervalParam);

        List<LocalDate> buckets = dateService.enumerateBuckets(range.startDate(), range.endDate(), interval);
        Map<LocalDate, FraudTrendAcc> map = new LinkedHashMap<>();
        for (LocalDate b : buckets) {
            map.put(b, new FraudTrendAcc());
        }

        for (Object[] row : analyticsRepository.getPredictionsInRange(range.startUtc(), range.endUtc())) {
            Instant ts = (Instant) row[0];
            FraudPredictionStatus status = (FraudPredictionStatus) row[1];
            String riskLevel = (String) row[2];
            Double score = (Double) row[3];
            boolean isSuspicious = Boolean.TRUE.equals(row[4]);

            LocalDate bucket = dateService.bucketStart(ts, interval, range.zoneId());
            FraudTrendAcc acc = map.get(bucket);
            if (acc != null) {
                acc.total++;
                if (status == FraudPredictionStatus.COMPLETED) {
                    if (isSuspicious) {
                        acc.suspicious++;
                    }
                    if ("HIGH".equalsIgnoreCase(riskLevel)) {
                        acc.highRisk++;
                    }
                    if (score != null) {
                        acc.scoreSum += score;
                        acc.scoreCount++;
                    }
                } else if (status == FraudPredictionStatus.UNAVAILABLE) {
                    acc.unavailable++;
                }
            }
        }

        List<FraudTrendPoint> points = new ArrayList<>();
        for (Map.Entry<LocalDate, FraudTrendAcc> entry : map.entrySet()) {
            FraudTrendAcc acc = entry.getValue();
            Double avg = acc.scoreCount > 0
                    ? BigDecimal.valueOf(acc.scoreSum / acc.scoreCount).setScale(4, RoundingMode.HALF_UP).doubleValue()
                    : null;
            points.add(new FraudTrendPoint(
                    entry.getKey().toString(),
                    acc.total,
                    acc.suspicious,
                    acc.highRisk,
                    avg,
                    acc.unavailable
            ));
        }

        return new FraudAnalyticsResponse(
                range.startDate(), range.endDate(), range.zoneId().getId(),
                0, 0, 0, 0, 0, 0, 0, null, null, null, null, ZERO_MONEY,
                List.of(), points
        );
    }

    public FraudAnalyticsResponse getRiskDistribution(String startDateParam, String endDateParam) {
        DateRange range = dateService.resolve(startDateParam, endDateParam);
        List<Object[]> rows = analyticsRepository.getPredictionsInRange(range.startUtc(), range.endUtc());
        List<RiskBucket> distribution = buildRiskDistribution(rows);

        return new FraudAnalyticsResponse(
                range.startDate(), range.endDate(), range.zoneId().getId(),
                rows.size(), 0, 0, 0, 0, 0, 0, null, null, null, null, ZERO_MONEY,
                distribution, List.of()
        );
    }

    private List<RiskBucket> buildRiskDistribution(List<Object[]> rows) {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (String level : RISK_ORDER) {
            counts.put(level, 0L);
        }

        for (Object[] row : rows) {
            FraudPredictionStatus status = (FraudPredictionStatus) row[1];
            String level = (String) row[2];
            String bucket = switch (status) {
                case COMPLETED -> (level != null ? level.toUpperCase() : "UNKNOWN");
                case UNAVAILABLE -> "UNKNOWN";
                case NOT_EVALUATED -> "NOT_EVALUATED";
            };
            counts.merge(bucket, 1L, Long::sum);
        }

        long total = rows.size();
        List<RiskBucket> distribution = new ArrayList<>();
        for (Map.Entry<String, Long> e : counts.entrySet()) {
            distribution.add(new RiskBucket(e.getKey(), e.getValue(), FinancialAnalyticsService.calculatePercentage(e.getValue(), total)));
        }
        return distribution;
    }

    private static class FraudTrendAcc {
        long total = 0;
        long suspicious = 0;
        long highRisk = 0;
        long unavailable = 0;
        double scoreSum = 0.0;
        long scoreCount = 0;
    }
}
