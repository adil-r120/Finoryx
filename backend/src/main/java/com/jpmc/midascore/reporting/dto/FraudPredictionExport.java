package com.jpmc.midascore.reporting.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record FraudPredictionExport(
        Long predictionId,
        String transactionId,
        String predictionStatus,
        BigDecimal riskScore,
        String riskLevel,
        boolean isSuspicious,
        String modelVersion,
        String predictionSource,
        Instant predictionTimestampUtc,
        LocalDate predictionDate,
        String yearMonth
) {
}
