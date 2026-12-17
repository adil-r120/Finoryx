package com.jpmc.midascore.controller;

import com.jpmc.midascore.entity.FraudPrediction;
import com.jpmc.midascore.entity.FraudPredictionStatus;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import com.jpmc.midascore.security.AccountAccessService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/fraud")
@CrossOrigin(origins = {"http://localhost:33400", "http://127.0.0.1:33400"})
public class FraudController {

    private final FraudPredictionRepository fraudPredictionRepository;
    private final AccountAccessService accountAccessService;

    public FraudController(
            FraudPredictionRepository fraudPredictionRepository,
            AccountAccessService accountAccessService) {
        this.fraudPredictionRepository = fraudPredictionRepository;
        this.accountAccessService = accountAccessService;
    }

    @GetMapping("/predictions")
    public Page<FraudPrediction> getPredictions(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "riskLevel", required = false) String riskLevel,
            @RequestParam(value = "status", required = false) FraudPredictionStatus status) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        if (riskLevel != null && !riskLevel.isBlank()) {
            return fraudPredictionRepository.findByRiskLevelOrderByIdDesc(riskLevel.trim().toUpperCase(), pageable);
        }
        if (status != null) {
            return fraudPredictionRepository.findByPredictionStatusOrderByIdDesc(status, pageable);
        }
        return fraudPredictionRepository.findAllByOrderByIdDesc(pageable);
    }

    @GetMapping("/alerts")
    public Page<FraudPrediction> getAlerts(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        return fraudPredictionRepository.findBySuspiciousTrueOrderByIdDesc(pageable);
    }

    @GetMapping("/summary")
    public Map<String, Object> getSummary() {
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalPredictions", fraudPredictionRepository.count());
        summary.put("suspiciousAlerts", fraudPredictionRepository.countBySuspiciousTrue());
        summary.put("completed", fraudPredictionRepository.countByPredictionStatus(FraudPredictionStatus.COMPLETED));
        summary.put("unavailable", fraudPredictionRepository.countByPredictionStatus(FraudPredictionStatus.UNAVAILABLE));
        summary.put("notEvaluated", fraudPredictionRepository.countByPredictionStatus(FraudPredictionStatus.NOT_EVALUATED));
        return summary;
    }

    @GetMapping("/me/alerts")
    public Page<Map<String, Object>> getMyAlerts(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        Long ownedAccountId = accountAccessService.requireOwnedAccountId(null);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        if (ownedAccountId == null) {
            return Page.empty(pageable);
        }
        return fraudPredictionRepository.findCustomerSuspiciousAlerts(ownedAccountId, pageable)
                .map(row -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("transactionId", row[0]);
                    item.put("amount", (BigDecimal) row[1]);
                    item.put("transactionDate", (Instant) row[2]);
                    item.put("riskLevel", row[3]);
                    item.put("predictionStatus", ((FraudPredictionStatus) row[4]).name());
                    item.put("predictionTimestamp", (Instant) row[5]);
                    return item;
                });
    }

    @GetMapping("/transactions/{transactionId}")
    public FraudPrediction getByTransactionId(@PathVariable String transactionId) {
        accountAccessService.requireTransactionAccess(transactionId);
        return fraudPredictionRepository.findByTransactionId(transactionId)
                .orElseThrow(() -> new AccountNotFoundException("Fraud prediction not found for transactionId=" + transactionId));
    }
}
