package com.jpmc.midascore.dto.admin;

import java.time.Instant;

public record UserSummaryResponse(
        Long id,
        String username,
        String email,
        String role,
        boolean enabled,
        Long financialAccountId,
        long tokenVersion,
        Instant createdAt,
        Instant lastLoginAt
) {
}
