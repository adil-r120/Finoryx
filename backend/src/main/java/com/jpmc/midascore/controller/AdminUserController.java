package com.jpmc.midascore.controller;

import com.jpmc.midascore.dto.admin.AccountStatusRequest;
import com.jpmc.midascore.dto.admin.AdminUserMetricsResponse;
import com.jpmc.midascore.dto.admin.SecurityAuditSummaryResponse;
import com.jpmc.midascore.dto.admin.UserSummaryResponse;
import com.jpmc.midascore.entity.SecurityAuditRecord;
import com.jpmc.midascore.security.AccountAccessService;
import com.jpmc.midascore.security.AuthenticatedUser;
import com.jpmc.midascore.service.UserManagementService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = {"http://localhost:33400", "http://127.0.0.1:33400"})
public class AdminUserController {

    private final UserManagementService userManagementService;
    private final AccountAccessService accountAccessService;

    public AdminUserController(
            UserManagementService userManagementService,
            AccountAccessService accountAccessService) {
        this.userManagementService = userManagementService;
        this.accountAccessService = accountAccessService;
    }

    @GetMapping("/users")
    public Page<UserSummaryResponse> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) Boolean enabled,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        return userManagementService.listUsers(page, size, role, enabled, search, sortBy, sortDir);
    }

    @GetMapping("/users/summary")
    public AdminUserMetricsResponse getUsersSummary() {
        return userManagementService.getUsersSummary();
    }

    @GetMapping("/users/{id}")
    public UserSummaryResponse getUser(@PathVariable Long id) {
        return userManagementService.getUser(id);
    }

    @PatchMapping("/users/{id}/status")
    public UserSummaryResponse updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody AccountStatusRequest request) {
        AuthenticatedUser admin = accountAccessService.requireAuthenticatedUser();
        return userManagementService.updateAccountStatus(id, request.enabled(), admin);
    }

    @GetMapping("/security-audits")
    public Page<SecurityAuditRecord> listSecurityAudits(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String eventType,
            @RequestParam(required = false) String outcome,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        Instant startTs = startDate != null ? startDate.atStartOfDay(ZoneOffset.UTC).toInstant() : null;
        Instant endTs = endDate != null ? endDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).minusNanos(1).toInstant() : null;
        return userManagementService.listSecurityAudits(page, size, eventType, outcome, search, startTs, endTs);
    }

    @GetMapping("/security-audits/summary")
    public SecurityAuditSummaryResponse getSecurityAuditsSummary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        Instant startTs = startDate != null ? startDate.atStartOfDay(ZoneOffset.UTC).toInstant() : null;
        Instant endTs = endDate != null ? endDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).minusNanos(1).toInstant() : null;
        return userManagementService.getSecurityAuditSummary(startTs, endTs);
    }
}
