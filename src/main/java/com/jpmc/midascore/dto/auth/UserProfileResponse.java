package com.jpmc.midascore.dto.auth;

import java.time.Instant;

public record UserProfileResponse(
        Long id,
        String username,
        String email,
        String role,
        boolean enabled,
        Long financialAccountId,
        Instant createdAt,
        Instant lastLoginAt
) {
}
