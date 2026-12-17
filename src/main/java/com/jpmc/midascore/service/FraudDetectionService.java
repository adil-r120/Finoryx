package com.jpmc.midascore.service;

import com.jpmc.midascore.client.FraudDetectionClient;
import com.jpmc.midascore.dto.FraudPredictionRequest;
import com.jpmc.midascore.dto.FraudPredictionResponse;
import com.jpmc.midascore.entity.FraudPrediction;
import com.jpmc.midascore.entity.FraudPredictionStatus;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

/**
 * Evaluates transactions in monitoring mode using the FastAPI fraud detection service
 * and persists results without blocking valid settlements.
 */
@Service
public class FraudDetectionService {
    private static final Logger logger = LoggerFactory.getLogger(FraudDetectionService.class);

    private final FraudDetectionClient fraudDetectionClient;
    private final FraudPredictionRepository fraudPredictionRepository;
    private final boolean enabled;

    public FraudDetectionService(
            FraudDetectionClient fraudDetectionClient,
            FraudPredictionRepository fraudPredictionRepository,
            @Value("${fraud.detection.enabled:false}") boolean enabled) {
        this.fraudDetectionClient = fraudDetectionClient;
        this.fraudPredictionRepository = fraudPredictionRepository;
        this.enabled = enabled;
    }

    public FraudPrediction evaluateOutsideTransaction(
            String transactionId,
            BigDecimal amount,
            Instant createdAt) {
        if (!enabled) {
            return new FraudPrediction(
                    transactionId,
                    null,
                    "NOT_EVALUATED",
                    false,
                    FraudPredictionStatus.NOT_EVALUATED,
                    null,
                    createdAt
            );
        }

        int hourUtc = (createdAt != null ? createdAt : Instant.now()).atZone(ZoneOffset.UTC).getHour();
        FraudPredictionRequest req = new FraudPredictionRequest(amount, "TRANSFER", hourUtc);
        Optional<FraudPredictionResponse> responseOpt = fraudDetectionClient.predict(req);

        if (responseOpt.isEmpty()) {
            return new FraudPrediction(
                    transactionId,
                    null,
                    "UNKNOWN",
                    false,
                    FraudPredictionStatus.UNAVAILABLE,
                    null,
                    createdAt
            );
        }

        FraudPredictionResponse res = responseOpt.get();
        if (Boolean.TRUE.equals(res.getSuspicious())) {
            logger.warn("Suspicious transaction flagged in monitoring mode: transactionId={}, riskScore={}, riskLevel={}",
                    transactionId, res.getRiskScore(), res.getRiskLevel());
        }

        return new FraudPrediction(
                transactionId,
                res.getRiskScore(),
                res.getRiskLevel().toUpperCase(),
                Boolean.TRUE.equals(res.getSuspicious()),
                FraudPredictionStatus.COMPLETED,
                res.getModelVersion(),
                createdAt
        );
    }

    public void savePredictionIfAbsent(FraudPrediction prediction) {
        if (prediction == null) {
            return;
        }
        if (fraudPredictionRepository.findByTransactionId(prediction.getTransactionId()).isPresent()) {
            return;
        }
        try {
            fraudPredictionRepository.save(prediction);
        } catch (DataIntegrityViolationException e) {
            logger.debug("Duplicate fraud prediction skipped for transactionId={}", prediction.getTransactionId());
        }
    }
}
