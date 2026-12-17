package com.jpmc.midascore.security;

import com.jpmc.midascore.entity.UserRole;

/**
 * Authenticated principal metadata resolved from the validated JWT and database user record.
 */
public record AuthenticatedUser(
        Long userId,
        String username,
        UserRole role,
        Long financialAccountId,
        long tokenVersion,
        String jti
) {
}
