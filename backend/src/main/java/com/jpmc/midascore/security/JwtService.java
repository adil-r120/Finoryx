package com.jpmc.midascore.security;

import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.RevokedToken;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.repository.RevokedTokenRepository;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Generates and validates HS256 JWT access tokens using Spring Security's NimbusJwtEncoder/Decoder.
 * Includes a per-startup instanceId claim so tokens from prior in-memory H2 restarts are never accepted.
 */
@Service
public class JwtService {

    private final JwtEncoder jwtEncoder;
    private final JwtDecoder jwtDecoder;
    private final RevokedTokenRepository revokedTokenRepository;
    private final AppUserRepository appUserRepository;
    private final Clock clock;
    private final String issuer;
    private final String audience;
    private final long expirationSeconds;
    private final String startupInstanceId;

    public JwtService(
            @Value("${security.jwt.secret:}") String secret,
            @Value("${security.jwt.expiration-seconds:1800}") long expirationSeconds,
            @Value("${security.jwt.issuer:midascore}") String issuer,
            @Value("${security.jwt.audience:midascore-api}") String audience,
            RevokedTokenRepository revokedTokenRepository,
            AppUserRepository appUserRepository,
            Clock clock) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "JWT_SECRET must be configured via environment variable with at least 256 bits (32+ bytes).");
        }
        SecretKey key = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        this.jwtEncoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        this.revokedTokenRepository = revokedTokenRepository;
        this.appUserRepository = appUserRepository;
        this.clock = clock;
        this.issuer = issuer;
        this.audience = audience;
        this.expirationSeconds = expirationSeconds;
        this.startupInstanceId = UUID.randomUUID().toString();

        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        decoder.setJwtValidator(buildValidator());
        this.jwtDecoder = decoder;
    }

    public JwtDecoder getJwtDecoder() {
        return jwtDecoder;
    }

    public long getExpirationSeconds() {
        return expirationSeconds;
    }

    public String generateToken(AppUser user) {
        Instant now = Instant.now(clock);
        Instant exp = now.plusSeconds(expirationSeconds);
        String jti = UUID.randomUUID().toString();

        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .audience(List.of(audience))
                .subject(String.valueOf(user.getId()))
                .issuedAt(now)
                .expiresAt(exp)
                .id(jti)
                .claim("username", user.getUsername())
                .claim("role", user.getRole().name())
                .claim("tokenVersion", user.getTokenVersion())
                .claim("instanceId", startupInstanceId);

        if (user.getFinancialAccountId() != null) {
            claims.claim("financialAccountId", user.getFinancialAccountId());
        }

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue();
    }

    @Transactional
    public void revokeToken(String jti, Instant expiresAt) {
        if (jti == null || jti.isBlank()) {
            return;
        }
        revokedTokenRepository.deleteByExpiresAtBefore(Instant.now(clock));
        if (!revokedTokenRepository.existsByJti(jti)) {
            revokedTokenRepository.save(new RevokedToken(jti, expiresAt != null ? expiresAt : Instant.now(clock).plusSeconds(expirationSeconds)));
        }
    }

    private OAuth2TokenValidator<Jwt> buildValidator() {
        OAuth2TokenValidator<Jwt> timestampValidator = new JwtTimestampValidator();
        OAuth2TokenValidator<Jwt> issuerValidator = new JwtIssuerValidator(issuer);
        OAuth2TokenValidator<Jwt> audienceValidator = jwt -> {
            List<String> aud = jwt.getAudience();
            if (aud != null && aud.contains(audience)) {
                return OAuth2TokenValidatorResult.success();
            }
            return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Invalid token audience.", null));
        };
        OAuth2TokenValidator<Jwt> stateValidator = jwt -> {
            if (!startupInstanceId.equals(jwt.getClaimAsString("instanceId"))) {
                return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Token is no longer valid after server restart.", null));
            }
            String jti = jwt.getId();
            if (jti == null || revokedTokenRepository.existsByJti(jti)) {
                return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Token has been revoked.", null));
            }
            Long userId;
            try {
                userId = Long.parseLong(jwt.getSubject());
            } catch (Exception e) {
                return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Invalid token subject.", null));
            }
            AppUser user = appUserRepository.findById(userId).orElse(null);
            if (user == null || !user.isEnabled()) {
                return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "User account is disabled or missing.", null));
            }
            Long claimVersion = jwt.getClaim("tokenVersion");
            if (claimVersion == null || claimVersion.longValue() != user.getTokenVersion()) {
                return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Token version has been invalidated.", null));
            }
            return OAuth2TokenValidatorResult.success();
        };
        return new DelegatingOAuth2TokenValidator<>(timestampValidator, issuerValidator, audienceValidator, stateValidator);
    }
}
