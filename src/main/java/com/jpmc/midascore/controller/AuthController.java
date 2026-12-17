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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {"http://localhost:33400", "http://127.0.0.1:33400"})
public class AuthController {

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
        return ResponseEntity.ok(authService.login(request, httpRequest.getRemoteAddr()));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(@AuthenticationPrincipal Jwt jwt) {
        AuthenticatedUser principal = accountAccessService.requireAuthenticatedUser();
        authService.logout(principal, jwt != null ? jwt.getExpiresAt() : null);
        return ResponseEntity.ok(Map.of("message", "Logged out successfully."));
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> me() {
        AuthenticatedUser principal = accountAccessService.requireAuthenticatedUser();
        return ResponseEntity.ok(authService.getProfile(principal));
    }
}
