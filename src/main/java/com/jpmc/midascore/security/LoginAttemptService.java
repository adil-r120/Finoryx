package com.jpmc.midascore.security;

import com.jpmc.midascore.exception.TooManyRequestsException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Local in-memory login attempt throttling with bounded cache size and automatic cooldown.
 * Note: In multi-instance deployments, a shared store such as Redis would be required.
 */
@Service
public class LoginAttemptService {

    private static final int MAX_TRACKED_KEYS = 10_000;

    private final Clock clock;
    private final int maxFailedAttempts;
    private final Duration cooldownDuration;
    private final ConcurrentHashMap<String, AttemptState> attempts = new ConcurrentHashMap<>();

    public LoginAttemptService(
            Clock clock,
            @Value("${security.login.max-failed-attempts:5}") int maxFailedAttempts,
            @Value("${security.login.cooldown-minutes:15}") long cooldownMinutes) {
        this.clock = clock;
        this.maxFailedAttempts = maxFailedAttempts;
        this.cooldownDuration = Duration.ofMinutes(cooldownMinutes);
    }

    public void checkAllowed(String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        String normalized = key.trim().toLowerCase();
        AttemptState state = attempts.get(normalized);
        if (state == null) {
            return;
        }
        Instant now = Instant.now(clock);
        if (state.blockedUntil != null) {
            if (now.isBefore(state.blockedUntil)) {
                throw new TooManyRequestsException("Too many failed login attempts. Please try again later.");
            }
            attempts.remove(normalized);
        }
    }

    public void recordFailure(String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        String normalized = key.trim().toLowerCase();
        if (attempts.size() >= MAX_TRACKED_KEYS && !attempts.containsKey(normalized)) {
            evictExpired();
            if (attempts.size() >= MAX_TRACKED_KEYS) {
                attempts.clear();
            }
        }
        Instant now = Instant.now(clock);
        attempts.compute(normalized, (k, existing) -> {
            if (existing == null || (existing.blockedUntil != null && !now.isBefore(existing.blockedUntil))) {
                int count = 1;
                Instant blocked = count >= maxFailedAttempts ? now.plus(cooldownDuration) : null;
                return new AttemptState(count, blocked);
            }
            int nextCount = existing.failedCount + 1;
            Instant blocked = nextCount >= maxFailedAttempts ? now.plus(cooldownDuration) : existing.blockedUntil;
            return new AttemptState(nextCount, blocked);
        });
    }

    public void recordSuccess(String key) {
        if (key != null && !key.isBlank()) {
            attempts.remove(key.trim().toLowerCase());
        }
    }

    private void evictExpired() {
        Instant now = Instant.now(clock);
        for (Map.Entry<String, AttemptState> e : attempts.entrySet()) {
            if (e.getValue().blockedUntil != null && !now.isBefore(e.getValue().blockedUntil)) {
                attempts.remove(e.getKey());
            }
        }
    }

    private record AttemptState(int failedCount, Instant blockedUntil) {
    }
}
