package com.jpmc.midascore.security;

import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;

/**
 * Enforces server-side financial account ownership and object-level authorization.
 */
@Service
public class AccountAccessService {

    private final AppUserRepository appUserRepository;
    private final TransactionRepository transactionRepository;

    public AccountAccessService(
            AppUserRepository appUserRepository,
            TransactionRepository transactionRepository) {
        this.appUserRepository = appUserRepository;
        this.transactionRepository = transactionRepository;
    }

    public AuthenticatedUser requireAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof Jwt jwt)) {
            throw new AccessDeniedException("Authentication is required.");
        }
        Long userId = Long.parseLong(jwt.getSubject());
        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> new AccessDeniedException("Authenticated user not found."));
        return new AuthenticatedUser(
                user.getId(),
                user.getUsername(),
                user.getRole(),
                user.getFinancialAccountId(),
                user.getTokenVersion(),
                jwt.getId()
        );
    }

    public Long requireOwnedAccountId(Long requestedAccountId) {
        AuthenticatedUser user = requireAuthenticatedUser();
        if (user.role() == UserRole.ADMIN) {
            return requestedAccountId != null ? requestedAccountId : user.financialAccountId();
        }
        if (user.role() == UserRole.ANALYST || user.financialAccountId() == null) {
            throw new AccessDeniedException("You do not have permission to access this financial account.");
        }
        if (requestedAccountId != null && !user.financialAccountId().equals(requestedAccountId)) {
            throw new AccessDeniedException("You can only access your own financial account.");
        }
        return user.financialAccountId();
    }

    public Long requireCustomerSenderAccountId() {
        AuthenticatedUser user = requireAuthenticatedUser();
        if (user.financialAccountId() == null || (user.role() != UserRole.CUSTOMER && user.role() != UserRole.ADMIN)) {
            throw new AccessDeniedException("Authenticated user does not own a financial account.");
        }
        return user.financialAccountId();
    }

    public void requireTransactionAccess(String transactionId) {
        AuthenticatedUser user = requireAuthenticatedUser();
        if (user.role() == UserRole.ADMIN) {
            return;
        }
        if (user.role() == UserRole.ANALYST || user.financialAccountId() == null) {
            throw new AccessDeniedException("You do not have permission to access this transaction.");
        }
        TransactionRecord tx = transactionRepository.findByTransactionId(transactionId)
                .orElseThrow(() -> new AccountNotFoundException("Transaction not found: " + transactionId));
        long ownedId = user.financialAccountId();
        if (!tx.getSender().getId().equals(ownedId) && !tx.getRecipient().getId().equals(ownedId)) {
            throw new AccessDeniedException("You do not have permission to access another customer's transaction.");
        }
    }

    public String scopeIdempotencyKey(String rawKey) {
        if (rawKey == null || rawKey.isBlank()) {
            return null;
        }
        AuthenticatedUser user = requireAuthenticatedUser();
        return "u" + user.userId() + ":" + rawKey.trim();
    }
}
