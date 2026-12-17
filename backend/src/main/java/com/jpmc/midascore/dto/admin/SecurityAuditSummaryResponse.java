package com.jpmc.midascore.dto.admin;

import java.util.List;

public record SecurityAuditSummaryResponse(
        long totalEvents,
        long loginSuccessCount,
        long loginFailedCount,
        long accessDeniedCount,
        long accountStatusChangeCount,
        long passwordChangedCount,
        long logoutCount,
        List<DailySecurityActivityDto> dailyActivity
) {
    public record DailySecurityActivityDto(
            String date,
            long successCount,
            long failedCount
    ) {
    }
}
