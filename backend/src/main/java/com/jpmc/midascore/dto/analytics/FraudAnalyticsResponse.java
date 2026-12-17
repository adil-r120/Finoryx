package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record FraudAnalyticsResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        long totalPredictions,
        long completedPredictions,
        long unavailablePredictions,
        long notEvaluatedPredictions,
        long suspiciousTransactions,
        long nonSuspiciousCompletedPredictions,
        long highRiskPredictions,
        Double averageRiskScore,
        Double highestRiskScore,
        BigDecimal suspiciousRate,
        BigDecimal predictionCoverage,
        BigDecimal suspiciousSettledAmount,
        List<RiskBucket> riskDistribution,
        List<FraudTrendPoint> trends,
        long totalEligibleTransactions,
        long transactionsWithoutPredictionRecords,
        BigDecimal suspiciousTransactionValuePercentage,
        long mlServicePredictions,
        long syntheticDemoPredictions
) {
    public FraudAnalyticsResponse(
            LocalDate startDate,
            LocalDate endDate,
            String timezone,
            long totalPredictions,
            long completedPredictions,
            long unavailablePredictions,
            long notEvaluatedPredictions,
            long suspiciousTransactions,
            long nonSuspiciousCompletedPredictions,
            long highRiskPredictions,
            Double averageRiskScore,
            Double highestRiskScore,
            BigDecimal suspiciousRate,
            BigDecimal predictionCoverage,
            BigDecimal suspiciousSettledAmount,
            List<RiskBucket> riskDistribution,
            List<FraudTrendPoint> trends) {
        this(startDate, endDate, timezone, totalPredictions, completedPredictions, unavailablePredictions,
                notEvaluatedPredictions, suspiciousTransactions, nonSuspiciousCompletedPredictions,
                highRiskPredictions, averageRiskScore, highestRiskScore, suspiciousRate, predictionCoverage,
                suspiciousSettledAmount, riskDistribution, trends,
                0L, 0L, null, 0L, 0L);
    }
    public record RiskBucket(
            String riskLevel,
            long count,
            BigDecimal percentage
    ) {
    }

    public record FraudTrendPoint(
            String periodStart,
            long totalPredictions,
            long suspiciousPredictions,
            long highRiskPredictions,
            Double averageRiskScore,
            long unavailableCount
    ) {
    }
}
