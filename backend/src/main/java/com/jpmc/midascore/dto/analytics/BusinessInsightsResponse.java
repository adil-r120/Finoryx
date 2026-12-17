package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record BusinessInsightsResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        List<BusinessInsight> insights
) {
    public record BusinessInsight(
            String category,
            String title,
            String description,
            BigDecimal currentValue,
            BigDecimal previousValue,
            BigDecimal change,
            String trend,
            String reportingPeriod
    ) {
    }
}
