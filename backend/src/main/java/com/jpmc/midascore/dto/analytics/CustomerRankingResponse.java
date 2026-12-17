package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CustomerRankingResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        String sortBy,
        int limit,
        List<RankedCustomer> customers
) {
    public record RankedCustomer(
            int rank,
            Long customerId,
            String customerName,
            BigDecimal totalSent,
            BigDecimal totalReceived,
            long transactionCount,
            BigDecimal totalIncentives
    ) {
    }
}
