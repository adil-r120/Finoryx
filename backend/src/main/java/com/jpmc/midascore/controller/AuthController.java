package com.jpmc.midascore.controller;

import com.jpmc.midascore.dto.auth.LoginRequest;
import com.jpmc.midascore.dto.auth.LoginResponse;
import com.jpmc.midascore.dto.auth.RegisterRequest;
import com.jpmc.midascore.dto.auth.UserProfileResponse;
import com.jpmc.midascore.security.AccountAccessService;
import com.jpmc.midascore.security.AuthenticatedUser;
import com.jpmc.midascore.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {"http://localhost:33400", "http://127.0.0.1:33400"})
public class AuthController {

    private static final String SESSION_COOKIE_NAME = "midascore_session";

    private final AuthService authService;
    private final AccountAccessService accountAccessService;

    public AuthController(AuthService authService, AccountAccessService accountAccessService) {
        this.authService = authService;
        this.accountAccessService = accountAccessService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserProfileResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        // Use socket remoteAddr directly; do not trust arbitrary X-Forwarded-For headers
        LoginResponse response = authService.login(request, httpRequest.getRemoteAddr());
        ResponseCookie cookie = buildSessionCookie(response.accessToken(), response.expiresIn(), httpRequest.isSecure());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<LoginResponse> refresh(
            @CookieValue(name = SESSION_COOKIE_NAME, required = false) String sessionToken,
            HttpServletRequest httpRequest) {
        LoginResponse response = authService.refreshFromCookieToken(sessionToken);
        ResponseCookie cookie = buildSessionCookie(response.accessToken(), response.expiresIn(), httpRequest.isSecure());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {
        AuthenticatedUser principal = accountAccessService.requireAuthenticatedUser();
        authService.logout(principal, jwt != null ? jwt.getExpiresAt() : null);
        ResponseCookie cleared = buildSessionCookie("", 0, httpRequest.isSecure());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cleared.toString())
                .body(Map.of("message", "Logged out successfully."));
    }

    private ResponseCookie buildSessionCookie(String token, long maxAgeSeconds, boolean secure) {
        return ResponseCookie.from(SESSION_COOKIE_NAME, token)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/api/auth")
                .maxAge(maxAgeSeconds)
                .build();
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> me() {
        AuthenticatedUser principal = accountAccessService.requireAuthenticatedUser();
        return ResponseEntity.ok(authService.getProfile(principal));
    }
}
