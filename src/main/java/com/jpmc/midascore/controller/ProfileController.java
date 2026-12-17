package com.jpmc.midascore.controller;

import com.jpmc.midascore.dto.auth.ChangePasswordRequest;
import com.jpmc.midascore.dto.auth.UserProfileResponse;
import com.jpmc.midascore.security.AccountAccessService;
import com.jpmc.midascore.security.AuthenticatedUser;
import com.jpmc.midascore.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@CrossOrigin(origins = {"http://localhost:33400", "http://127.0.0.1:33400"})
public class ProfileController {

    private final AuthService authService;
    private final AccountAccessService accountAccessService;

    public ProfileController(AuthService authService, AccountAccessService accountAccessService) {
        this.authService = authService;
        this.accountAccessService = accountAccessService;
    }

    @GetMapping
    public ResponseEntity<UserProfileResponse> getProfile() {
        AuthenticatedUser principal = accountAccessService.requireAuthenticatedUser();
        return ResponseEntity.ok(authService.getProfile(principal));
    }

    @PutMapping("/password")
    public ResponseEntity<Map<String, Object>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        AuthenticatedUser principal = accountAccessService.requireAuthenticatedUser();
        authService.changePassword(principal, request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully. Please log in again."));
    }
}
