package com.jpmc.midascore.dto.admin;

public record AdminUserMetricsResponse(
        long totalUsers,
        long activeUsers,
        long disabledUsers,
        long customerCount,
        long adminCount,
        long analystCount
) {
}
