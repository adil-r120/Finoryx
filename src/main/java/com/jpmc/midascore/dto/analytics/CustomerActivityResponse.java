package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CustomerActivityResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        List<SegmentSummary> segments,
        List<CashFlowPoint> cashFlow
) {
    public record SegmentSummary(
            String segment,
            long customerCount,
            BigDecimal customerPercentage,
            BigDecimal aggregateTransactionValue,
            BigDecimal averageTransactionCount
    ) {
    }

    public record CashFlowPoint(
            String periodStart,
            BigDecimal incomingTransfers,
            BigDecimal outgoingTransfers,
            BigDecimal incentives,
            BigDecimal netCashFlow,
            long incomingCount,
            long outgoingCount
    ) {
    }
}
