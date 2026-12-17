package com.jpmc.midascore.dto.auth;

public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        UserSummary user
) {
    public record UserSummary(
            Long id,
            String username,
            String role,
            Long financialAccountId
    ) {
    }
}
