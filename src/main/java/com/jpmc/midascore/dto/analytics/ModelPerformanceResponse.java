package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.util.List;

public record ModelPerformanceResponse(
        String evaluationType,
        String datasetName,
        boolean available,
        String message,
        List<ModelMetricEntry> evaluations,
        ModelComparisonSummary comparison
) {
    public record ModelMetricEntry(
            String modelVersion,
            String algorithm,
            String datasetName,
            String evaluationSplit,
            String transactionCategory,
            BigDecimal decisionThreshold,
            long totalEvaluationRecords,
            long actualFraudCount,
            Long truePositives,
            Long trueNegatives,
            Long falsePositives,
            Long falseNegatives,
            BigDecimal accuracy,
            BigDecimal precision,
            BigDecimal recall,
            BigDecimal f1Score,
            BigDecimal rocAuc,
            BigDecimal averagePrecision,
            BigDecimal falsePositiveRate,
            BigDecimal falseNegativeRate
    ) {
    }

    public record ModelComparisonSummary(
            String baselineVersion,
            String candidateVersion,
            String evaluationSplit,
            String transactionCategory,
            BigDecimal precisionImprovement,
            BigDecimal recallChange,
            BigDecimal f1ScoreImprovement,
            Long falsePositiveReduction,
            BigDecimal falsePositiveReductionPercentage,
            Long falseNegativeIncrease,
            Long detectedFraudChange
    ) {
    }
}
