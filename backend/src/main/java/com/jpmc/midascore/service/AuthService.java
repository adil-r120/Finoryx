package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.dto.auth.*;
import com.jpmc.midascore.dto.auth.LoginResponse.UserSummary;
import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.exception.DuplicateTransactionException;
import com.jpmc.midascore.exception.InvalidTransactionException;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.security.AuthenticatedUser;
import com.jpmc.midascore.security.JwtService;
import com.jpmc.midascore.security.LoginAttemptService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Locale;

@Service
public class AuthService {

    private static final int BCRYPT_MAX_BYTES = 72;

    private final AppUserRepository appUserRepository;
    private final DatabaseConduit databaseConduit;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptService loginAttemptService;
    private final SecurityAuditService securityAuditService;
    private final Clock clock;

    public AuthService(
            AppUserRepository appUserRepository,
            DatabaseConduit databaseConduit,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            LoginAttemptService loginAttemptService,
            SecurityAuditService securityAuditService,
            Clock clock) {
        this.appUserRepository = appUserRepository;
        this.databaseConduit = databaseConduit;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginAttemptService = loginAttemptService;
        this.securityAuditService = securityAuditService;
        this.clock = clock;
    }

    @Transactional
    public UserProfileResponse register(RegisterRequest request) {
        String username = request.username().trim();
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);

        validatePasswordPolicy(request.password(), request.confirmPassword());

        if (appUserRepository.existsByUsernameIgnoreCase(username)) {
            throw new DuplicateTransactionException("Username is already registered.");
        }
        if (appUserRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateTransactionException("Email is already registered.");
        }

        // Public registration always creates a CUSTOMER with a new zero-balance financial account
        UserRecord account = databaseConduit.save(new UserRecord(username, BigDecimal.ZERO));
        Instant now = Instant.now(clock);
        String hash = passwordEncoder.encode(request.password());
        AppUser user = new AppUser(username, normalizedEmail, hash, UserRole.CUSTOMER, true, account.getId(), now);

        try {
            AppUser saved = appUserRepository.save(user);
            securityAuditService.record(saved.getId(), saved.getUsername(), "REGISTER", "SUCCESS", "CUSTOMER_CREATED");
            return toProfileResponse(saved);
        } catch (DataIntegrityViolationException e) {
            throw new DuplicateTransactionException("Username or email is already registered.");
        }
    }

    @Transactional
    public LoginResponse login(LoginRequest request, String sourceKey) {
        String identifier = request.identifier().trim();
        String normalizedIdentifier = identifier.toLowerCase(Locale.ROOT);

        loginAttemptService.checkAllowed(normalizedIdentifier);
        if (sourceKey != null && !sourceKey.isBlank()) {
            loginAttemptService.checkAllowed("src:" + sourceKey);
        }

        AppUser user = appUserRepository.findByUsernameIgnoreCase(identifier)
                .or(() -> appUserRepository.findByEmailIgnoreCase(normalizedIdentifier))
                .orElse(null);

        if (user == null || !user.isEnabled() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            loginAttemptService.recordFailure(normalizedIdentifier);
            if (sourceKey != null && !sourceKey.isBlank()) {
                loginAttemptService.recordFailure("src:" + sourceKey);
            }
            String reason = (user != null && !user.isEnabled()) ? "ACCOUNT_DISABLED" : "INVALID_CREDENTIALS";
            securityAuditService.record(user != null ? user.getId() : null, identifier, "LOGIN_FAILED", "FAILURE", reason);
            throw new BadCredentialsException("Invalid credentials.");
        }

        loginAttemptService.recordSuccess(normalizedIdentifier);
        if (sourceKey != null && !sourceKey.isBlank()) {
            loginAttemptService.recordSuccess("src:" + sourceKey);
        }

        user.setLastLoginAt(Instant.now(clock));
        appUserRepository.save(user);

        String token = jwtService.generateToken(user);
        securityAuditService.record(user.getId(), user.getUsername(), "LOGIN_SUCCESS", "SUCCESS", "JWT_ISSUED");

        return new LoginResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds(),
                new UserSummary(user.getId(), user.getUsername(), user.getRole().name(), user.getFinancialAccountId())
        );
    }

    public void logout(AuthenticatedUser principal, Instant expiresAt) {
        jwtService.revokeToken(principal.jti(), expiresAt);
        securityAuditService.record(principal.userId(), principal.username(), "LOGOUT", "SUCCESS", "TOKEN_REVOKED");
    }

    public LoginResponse refreshFromCookieToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new BadCredentialsException("Session cookie is missing.");
        }
        try {
            var jwt = jwtService.getJwtDecoder().decode(rawToken);
            Long userId = Long.valueOf(jwt.getSubject());
            Object tvObj = jwt.getClaim("tokenVersion");
            Long tokenVersion = (tvObj instanceof Number n) ? n.longValue() : null;
            AppUser user = appUserRepository.findById(userId)
                    .orElseThrow(() -> new BadCredentialsException("Invalid session."));
            if (!user.isEnabled() || tokenVersion == null || user.getTokenVersion() != tokenVersion) {
                throw new BadCredentialsException("Session is no longer valid.");
            }
            String freshToken = jwtService.generateToken(user);
            return new LoginResponse(
                    freshToken,
                    "Bearer",
                    jwtService.getExpirationSeconds(),
                    new UserSummary(user.getId(), user.getUsername(), user.getRole().name(), user.getFinancialAccountId())
            );
        } catch (BadCredentialsException e) {
            throw e;
        } catch (Exception e) {
            throw new BadCredentialsException("Session expired or invalid.");
        }
    }

    public UserProfileResponse getProfile(AuthenticatedUser principal) {
        AppUser user = appUserRepository.findById(principal.userId())
                .orElseThrow(() -> new AccountNotFoundException("User not found."));
        return toProfileResponse(user);
    }

    @Transactional
    public void changePassword(AuthenticatedUser principal, ChangePasswordRequest request) {
        AppUser user = appUserRepository.findById(principal.userId())
                .orElseThrow(() -> new AccountNotFoundException("User not found."));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            securityAuditService.record(user.getId(), user.getUsername(), "PASSWORD_CHANGE", "FAILURE", "WRONG_CURRENT_PASSWORD");
            throw new InvalidTransactionException("Current password is incorrect.");
        }

        validatePasswordPolicy(request.newPassword(), request.confirmPassword());

        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new InvalidTransactionException("New password must be different from the current password.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()), Instant.now(clock));
        appUserRepository.save(user);
        securityAuditService.record(user.getId(), user.getUsername(), "PASSWORD_CHANGE", "SUCCESS", "TOKENS_INVALIDATED");
    }

    private void validatePasswordPolicy(String password, String confirmPassword) {
        if (password == null || password.isBlank()) {
            throw new InvalidTransactionException("Password is required.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            throw new InvalidTransactionException("Password exceeds maximum supported length of 72 UTF-8 bytes.");
        }
        if (!password.equals(confirmPassword)) {
            throw new InvalidTransactionException("Password and confirmation do not match.");
        }
    }

    private UserProfileResponse toProfileResponse(AppUser user) {
        return new UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole().name(),
                user.isEnabled(),
                user.getFinancialAccountId(),
                user.getCreatedAt(),
                user.getLastLoginAt(),
                user.getRole().getPrivileges()
        );
    }
}
