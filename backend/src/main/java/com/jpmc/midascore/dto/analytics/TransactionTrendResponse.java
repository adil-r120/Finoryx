package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record TransactionTrendResponse(
        String interval,
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        List<TrendPoint> data
) {
    public record TrendPoint(
            String periodStart,
            long transactionCount,
            BigDecimal transactionValue,
            BigDecimal averageAmount,
            BigDecimal incentiveAmount,
            long rejectedCount,
            long failedCount,
            long suspiciousCount
    ) {
    }
}
