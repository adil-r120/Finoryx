package com.jpmc.midascore.reporting.dto;

import java.math.BigDecimal;

public record ModelPerformanceExport(
        String modelVersion,
        String modelAlgorithm,
        String datasetName,
        String evaluationSplit,
        String transactionCategory,
        BigDecimal decisionThreshold,
        long totalRecords,
        long actualFraudCount,
        Long truePositive,
        Long trueNegative,
        Long falsePositive,
        Long falseNegative,
        BigDecimal accuracy,
        BigDecimal precision,
        BigDecimal recall,
        BigDecimal f1Score,
        BigDecimal rocAuc,
        BigDecimal averagePrecision
) {
}
