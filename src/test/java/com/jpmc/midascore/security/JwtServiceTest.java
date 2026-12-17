package com.jpmc.midascore.security;

import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.repository.RevokedTokenRepository;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.context.ActiveProfiles;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class JwtServiceTest {

    @Autowired
    private JwtService jwtService;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private RevokedTokenRepository revokedTokenRepository;

    private AppUser user;

    @BeforeEach
    void setUp() {
        revokedTokenRepository.deleteAll();
        appUserRepository.deleteAll();
        user = appUserRepository.save(new AppUser(
                "jwt_user", "jwt_user@example.com", "$2a$04$dummyhashvalue12345678901234567890123456",
                UserRole.CUSTOMER, true, 10L, Instant.now()));
    }

    @Test
    void validTokenDecodesSuccessfully() {
        String token = jwtService.generateToken(user);
        Jwt decoded = jwtService.getJwtDecoder().decode(token);
        assertEquals(String.valueOf(user.getId()), decoded.getSubject());
        assertEquals("CUSTOMER", decoded.getClaimAsString("role"));
        assertNotNull(decoded.getId());
    }

    @Test
    void malformedAndTamperedTokensAreRejected() {
        assertThrows(JwtException.class, () -> jwtService.getJwtDecoder().decode("not.a.jwt"));

        String token = jwtService.generateToken(user);
        String tampered = token.substring(0, token.length() - 4) + "abcd";
        assertThrows(JwtException.class, () -> jwtService.getJwtDecoder().decode(tampered));
    }

    @Test
    void wrongIssuerAudienceAndExpiredTokensAreRejected() {
        String secret = "MidasCoreTestOnlySigningKeyForJUnitVerification256BitMinimum!";
        SecretKeySpec key = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        NimbusJwtEncoder customEncoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();

        // Expired token
        String expired = customEncoder.encode(JwtEncoderParameters.from(header, JwtClaimsSet.builder()
                .issuer("midascore").audience(List.of("midascore-api")).subject(String.valueOf(user.getId()))
                .issuedAt(Instant.now().minusSeconds(3600)).expiresAt(Instant.now().minusSeconds(10))
                .id(UUID.randomUUID().toString()).claim("tokenVersion", 0L).build())).getTokenValue();
        assertThrows(JwtException.class, () -> jwtService.getJwtDecoder().decode(expired));

        // Wrong issuer
        String wrongIss = customEncoder.encode(JwtEncoderParameters.from(header, JwtClaimsSet.builder()
                .issuer("evil-issuer").audience(List.of("midascore-api")).subject(String.valueOf(user.getId()))
                .issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(600))
                .id(UUID.randomUUID().toString()).claim("tokenVersion", 0L).build())).getTokenValue();
        assertThrows(JwtException.class, () -> jwtService.getJwtDecoder().decode(wrongIss));

        // Wrong audience
        String wrongAud = customEncoder.encode(JwtEncoderParameters.from(header, JwtClaimsSet.builder()
                .issuer("midascore").audience(List.of("other-api")).subject(String.valueOf(user.getId()))
                .issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(600))
                .id(UUID.randomUUID().toString()).claim("tokenVersion", 0L).build())).getTokenValue();
        assertThrows(JwtException.class, () -> jwtService.getJwtDecoder().decode(wrongAud));
    }

    @Test
    void revokedAndOldVersionTokensAreRejected() {
        String token = jwtService.generateToken(user);
        Jwt decoded = jwtService.getJwtDecoder().decode(token);

        jwtService.revokeToken(decoded.getId(), decoded.getExpiresAt());
        assertThrows(JwtException.class, () -> jwtService.getJwtDecoder().decode(token));

        // New token invalidated after tokenVersion increment
        String token2 = jwtService.generateToken(user);
        user.setPasswordHash("newHash", Instant.now(Clock.systemUTC()));
        appUserRepository.save(user);
        assertThrows(JwtException.class, () -> jwtService.getJwtDecoder().decode(token2));
    }
}
