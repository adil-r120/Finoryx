package com.jpmc.midascore.service;

import com.jpmc.midascore.dto.admin.AdminUserMetricsResponse;
import com.jpmc.midascore.dto.admin.SecurityAuditSummaryResponse;
import com.jpmc.midascore.dto.admin.SecurityAuditSummaryResponse.DailySecurityActivityDto;
import com.jpmc.midascore.dto.admin.UserSummaryResponse;
import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.SecurityAuditRecord;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.exception.InvalidTransactionException;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.repository.SecurityAuditRepository;
import com.jpmc.midascore.security.AuthenticatedUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class UserManagementService {

    private final AppUserRepository appUserRepository;
    private final SecurityAuditRepository securityAuditRepository;
    private final SecurityAuditService securityAuditService;
    private final Clock clock;

    public UserManagementService(
            AppUserRepository appUserRepository,
            SecurityAuditRepository securityAuditRepository,
            SecurityAuditService securityAuditService,
            Clock clock) {
        this.appUserRepository = appUserRepository;
        this.securityAuditRepository = securityAuditRepository;
        this.securityAuditService = securityAuditService;
        this.clock = clock;
    }

    public Page<UserSummaryResponse> listUsers(int page, int size) {
        return listUsers(page, size, null, null, null, "id", "asc");
    }

    public Page<UserSummaryResponse> listUsers(
            int page,
            int size,
            String roleParam,
            Boolean enabled,
            String search,
            String sortBy,
            String sortDir) {
        UserRole role = null;
        if (roleParam != null && !roleParam.isBlank() && !"ALL".equalsIgnoreCase(roleParam)) {
            try {
                role = UserRole.valueOf(roleParam.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException e) {
                throw new InvalidTransactionException("Unsupported role filter: " + roleParam);
            }
        }
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        String safeSortField = switch (sortBy == null ? "id" : sortBy) {
            case "username", "createdAt", "lastLoginAt", "role", "enabled" -> sortBy;
            default -> "id";
        };
        Sort.Direction direction = "desc".equalsIgnoreCase(sortDir) ? Sort.Direction.DESC : Sort.Direction.ASC;
        PageRequest pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by(direction, safeSortField)
        );
        return appUserRepository.searchUsers(role, enabled, normalizedSearch, pageable).map(this::toSummary);
    }

    public AdminUserMetricsResponse getUsersSummary() {
        return new AdminUserMetricsResponse(
                appUserRepository.count(),
                appUserRepository.countByEnabledTrue(),
                appUserRepository.countByEnabledFalse(),
                appUserRepository.countByRole(UserRole.CUSTOMER),
                appUserRepository.countByRole(UserRole.ADMIN),
                appUserRepository.countByRole(UserRole.ANALYST)
        );
    }

    public UserSummaryResponse getUser(Long id) {
        if (id == null || id <= 0) {
            throw new InvalidTransactionException("User ID must be positive.");
        }
        AppUser user = appUserRepository.findById(id)
                .orElseThrow(() -> new AccountNotFoundException("User not found: " + id));
        return toSummary(user);
    }

    @Transactional
    public UserSummaryResponse updateAccountStatus(Long targetUserId, boolean enabled, AuthenticatedUser adminUser) {
        if (targetUserId == null || targetUserId <= 0) {
            throw new InvalidTransactionException("User ID must be positive.");
        }
        AppUser target = appUserRepository.findById(targetUserId)
                .orElseThrow(() -> new AccountNotFoundException("User not found: " + targetUserId));

        if (!enabled) {
            if (target.getId().equals(adminUser.userId())) {
                throw new InvalidTransactionException("Administrators cannot deactivate their own account.");
            }
            if (target.getRole() == UserRole.ADMIN && appUserRepository.countByRoleAndEnabledTrue(UserRole.ADMIN) <= 1) {
                throw new InvalidTransactionException("Cannot deactivate the last active administrator.");
            }
        }

        target.setEnabled(enabled, Instant.now(clock));
        AppUser saved = appUserRepository.save(target);

        String eventType = enabled ? "ACCOUNT_ACTIVATED" : "ACCOUNT_DEACTIVATED";
        securityAuditService.record(saved.getId(), saved.getUsername(), eventType, "SUCCESS", "BY_ADMIN_" + adminUser.userId());
        return toSummary(saved);
    }

    public Page<SecurityAuditRecord> listSecurityAudits(int page, int size) {
        return listSecurityAudits(page, size, null, null, null, null, null);
    }

    public Page<SecurityAuditRecord> listSecurityAudits(
            int page,
            int size,
            String eventType,
            String outcome,
            String search,
            Instant startTs,
            Instant endTs) {
        String normEvent = (eventType == null || eventType.isBlank() || "ALL".equalsIgnoreCase(eventType))
                ? null : eventType.trim().toUpperCase(Locale.ROOT);
        String normOutcome = (outcome == null || outcome.isBlank() || "ALL".equalsIgnoreCase(outcome))
                ? null : outcome.trim().toUpperCase(Locale.ROOT);
        String normSearch = (search == null || search.isBlank()) ? null : search.trim();
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        return securityAuditRepository.searchAudits(normEvent, normOutcome, normSearch, startTs, endTs, pageable);
    }

    public SecurityAuditSummaryResponse getSecurityAuditSummary(Instant startTs, Instant endTs) {
        List<SecurityAuditRecord> records = securityAuditRepository.findByTimestampWindow(startTs, endTs);
        long loginSuccess = 0;
        long loginFailed = 0;
        long accessDenied = 0;
        long statusChanges = 0;
        long passwordChanged = 0;
        long logout = 0;

        Map<String, long[]> dailyMap = new LinkedHashMap<>();
        for (SecurityAuditRecord r : records) {
            String evt = r.getEventType();
            String day = LocalDate.ofInstant(r.getTimestamp(), ZoneOffset.UTC).toString();
            long[] counts = dailyMap.computeIfAbsent(day, k -> new long[2]);
            if ("LOGIN_SUCCESS".equals(evt)) {
                loginSuccess++;
                counts[0]++;
            } else if ("LOGIN_FAILED".equals(evt)) {
                loginFailed++;
                counts[1]++;
            } else if ("ACCESS_DENIED".equals(evt)) {
                accessDenied++;
            } else if ("ACCOUNT_ACTIVATED".equals(evt) || "ACCOUNT_DEACTIVATED".equals(evt)) {
                statusChanges++;
            } else if ("PASSWORD_CHANGED".equals(evt)) {
                passwordChanged++;
            } else if ("LOGOUT".equals(evt)) {
                logout++;
            }
        }

        List<DailySecurityActivityDto> daily = new ArrayList<>();
        for (Map.Entry<String, long[]> entry : dailyMap.entrySet()) {
            daily.add(new DailySecurityActivityDto(entry.getKey(), entry.getValue()[0], entry.getValue()[1]));
        }

        return new SecurityAuditSummaryResponse(
                records.size(),
                loginSuccess,
                loginFailed,
                accessDenied,
                statusChanges,
                passwordChanged,
                logout,
                daily
        );
    }

    private UserSummaryResponse toSummary(AppUser user) {
        return new UserSummaryResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole().name(),
                user.isEnabled(),
                user.getFinancialAccountId(),
                user.getTokenVersion(),
                user.getCreatedAt(),
                user.getLastLoginAt()
        );
    }
}
