package com.jpmc.midascore.dto.auth;

import java.time.Instant;
import java.util.List;

public record UserProfileResponse(
        Long id,
        String username,
        String email,
        String role,
        boolean enabled,
        Long financialAccountId,
        Instant createdAt,
        Instant lastLoginAt,
        List<String> privileges
) {
    public UserProfileResponse(
            Long id,
            String username,
            String email,
            String role,
            boolean enabled,
            Long financialAccountId,
            Instant createdAt,
            Instant lastLoginAt) {
        this(id, username, email, role, enabled, financialAccountId, createdAt, lastLoginAt, List.of());
    }
}
