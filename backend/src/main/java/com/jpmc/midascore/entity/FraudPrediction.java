package com.jpmc.midascore.entity;

import jakarta.persistence.*;

import java.time.Instant;

/**
 * Stores ML fraud risk monitoring results for settled transactions (H2 runtime).
 */
@Entity
@Table(name = "fraud_predictions")
public class FraudPrediction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "transaction_id", nullable = false, unique = true, length = 128)
    private String transactionId;

    @Column(name = "risk_score")
    private Double riskScore;

    @Column(name = "risk_level", nullable = false, length = 20)
    private String riskLevel;

    @Column(nullable = false)
    private boolean suspicious;

    @Enumerated(EnumType.STRING)
    @Column(name = "prediction_status", nullable = false, length = 20)
    private FraudPredictionStatus predictionStatus;

    @Column(name = "model_version", length = 32)
    private String modelVersion;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected FraudPrediction() {
    }

    public FraudPrediction(
            String transactionId,
            Double riskScore,
            String riskLevel,
            boolean suspicious,
            FraudPredictionStatus predictionStatus,
            String modelVersion,
            Instant createdAt) {
        this.transactionId = transactionId;
        this.riskScore = riskScore;
        this.riskLevel = riskLevel;
        this.suspicious = suspicious;
        this.predictionStatus = predictionStatus;
        this.modelVersion = modelVersion;
        this.createdAt = createdAt != null ? createdAt : Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public Double getRiskScore() {
        return riskScore;
    }

    public String getRiskLevel() {
        return riskLevel;
    }

    public boolean isSuspicious() {
        return suspicious;
    }

    public FraudPredictionStatus getPredictionStatus() {
        return predictionStatus;
    }

    public String getModelVersion() {
        return modelVersion;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
