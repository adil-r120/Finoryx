package com.jpmc.midascore.controller;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.dto.TransactionRequest;
import com.jpmc.midascore.dto.TransactionResponse;
import com.jpmc.midascore.entity.TransactionAuditRecord;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.security.AccountAccessService;
import com.jpmc.midascore.service.TransactionService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:33400", "http://127.0.0.1:33400"})
public class DashboardApiController {

    private final DatabaseConduit databaseConduit;
    private final TransactionService transactionService;
    private final AccountAccessService accountAccessService;
    private final boolean seedEnabled;

    public DashboardApiController(
            DatabaseConduit databaseConduit,
            TransactionService transactionService,
            AccountAccessService accountAccessService,
            @Value("${app.seed.enabled:true}") boolean seedEnabled) {
        this.databaseConduit = databaseConduit;
        this.transactionService = transactionService;
        this.accountAccessService = accountAccessService;
        this.seedEnabled = seedEnabled;
    }

    @GetMapping("/users")
    public List<UserRecord> getUsers() {
        return databaseConduit.findAllUsers();
    }

    @GetMapping("/transactions/history")
    public List<TransactionRecord> getTransactionHistory(
            @RequestParam(value = "page", required = false) Integer page,
            @RequestParam(value = "size", required = false) Integer size) {
        if (page != null && size != null && page >= 0 && size > 0) {
            int boundedSize = Math.min(size, 100);
            return databaseConduit.findAllTransactions(PageRequest.of(page, boundedSize)).getContent();
        }
        return databaseConduit.findAllTransactions();
    }

    @GetMapping("/transactions/me")
    public List<TransactionRecord> getMyTransactions() {
        Long ownedAccountId = accountAccessService.requireOwnedAccountId(null);
        if (ownedAccountId == null) {
            return List.of();
        }
        return databaseConduit.findAllTransactions().stream()
                .filter(tx -> tx.getSender().getId().equals(ownedAccountId)
                        || tx.getRecipient().getId().equals(ownedAccountId))
                .toList();
    }

    @GetMapping("/transactions/attempts")
    public List<TransactionAuditRecord> getTransactionAttempts(
            @RequestParam(value = "status", required = false) TransactionStatus status) {
        return databaseConduit.findAuditRecords(status);
    }

    @PostMapping("/transactions")
    public ResponseEntity<TransactionResponse> submitTransaction(
            @RequestBody(required = false) TransactionRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        if (request == null) {
            accountAccessService.requireOwnedAccountId(null);
            TransactionRecord settled = transactionService.processRestTransaction(null, null, null, null, null);
            return ResponseEntity.ok(toResponse(settled));
        }
        Long verifiedSenderId = accountAccessService.requireOwnedAccountId(request.getSenderId());
        String scopedKey = accountAccessService.scopeIdempotencyKey(idempotencyKey);
        TransactionRecord settled = transactionService.processRestTransaction(
                verifiedSenderId,
                request.getRecipientId(),
                request.getAmount(),
                request.getTransactionId(),
                scopedKey
        );
        return ResponseEntity.ok(toResponse(settled));
    }

    @PostMapping("/transactions/transfer")
    public ResponseEntity<TransactionResponse> transferFromOwnedAccount(
            @RequestBody(required = false) TransactionRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        Long senderAccountId = accountAccessService.requireCustomerSenderAccountId();
        String scopedKey = accountAccessService.scopeIdempotencyKey(idempotencyKey);
        TransactionRecord settled = transactionService.processRestTransaction(
                senderAccountId,
                request != null ? request.getRecipientId() : null,
                request != null ? request.getAmount() : null,
                request != null ? request.getTransactionId() : null,
                scopedKey
        );
        return ResponseEntity.ok(toResponse(settled));
    }

    @PostMapping("/users/seed")
    public ResponseEntity<Map<String, Object>> seedAccounts() {
        Map<String, Object> response = new HashMap<>();
        if (!seedEnabled) {
            response.put("seeded", false);
            response.put("message", "Account seeding is disabled in this environment.");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
        }

        List<UserRecord> existing = databaseConduit.findAllUsers();
        if (existing.isEmpty()) {
            databaseConduit.save(new UserRecord("bernie", new BigDecimal("1200.23")));
            databaseConduit.save(new UserRecord("grommit", new BigDecimal("2215.37")));
            databaseConduit.save(new UserRecord("maria", new BigDecimal("2774.14")));
            databaseConduit.save(new UserRecord("mario", new BigDecimal("12.34")));
            databaseConduit.save(new UserRecord("waldorf", new BigDecimal("444.55")));
            databaseConduit.save(new UserRecord("whosit", new BigDecimal("888.90")));
            databaseConduit.save(new UserRecord("whatsit", new BigDecimal("777.60")));
            databaseConduit.save(new UserRecord("howsit", new BigDecimal("68.70")));
            databaseConduit.save(new UserRecord("wilbur", new BigDecimal("3476.21")));
            databaseConduit.save(new UserRecord("antonio", new BigDecimal("2121.54")));
            databaseConduit.save(new UserRecord("calypso", new BigDecimal("779421.33")));
            response.put("seeded", true);
            response.put("message", "Seeded 11 standard ledger accounts.");
        } else {
            response.put("seeded", false);
            response.put("message", "Accounts already exist (" + existing.size() + " accounts).");
        }
        response.put("users", databaseConduit.findAllUsers());
        return ResponseEntity.ok(response);
    }

    private TransactionResponse toResponse(TransactionRecord settled) {
        return new TransactionResponse(
                true,
                settled.getTransactionId(),
                settled.getStatus().name(),
                "Transaction settled successfully.",
                settled.getSender().getBalance(),
                settled.getRecipient().getBalance(),
                settled.getIncentive()
        );
    }
}
