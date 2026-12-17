package com.jpmc.midascore.repository;

import com.jpmc.midascore.entity.FraudPrediction;
import com.jpmc.midascore.entity.FraudPredictionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface FraudPredictionRepository extends JpaRepository<FraudPrediction, Long> {
    Optional<FraudPrediction> findByTransactionId(String transactionId);

    Page<FraudPrediction> findAllByOrderByIdDesc(Pageable pageable);

    Page<FraudPrediction> findBySuspiciousTrueOrderByIdDesc(Pageable pageable);

    Page<FraudPrediction> findByRiskLevelOrderByIdDesc(String riskLevel, Pageable pageable);

    Page<FraudPrediction> findByPredictionStatusOrderByIdDesc(FraudPredictionStatus status, Pageable pageable);

    @Query("""
            SELECT fp.transactionId, t.amount, t.createdAt, fp.riskLevel, fp.predictionStatus, fp.createdAt
            FROM FraudPrediction fp
            JOIN TransactionRecord t ON fp.transactionId = t.transactionId
            WHERE t.sender.id = :accountId AND fp.suspicious = true
            ORDER BY fp.id DESC
            """)
    Page<Object[]> findCustomerSuspiciousAlerts(@Param("accountId") Long accountId, Pageable pageable);

    long countBySuspiciousTrue();

    long countByPredictionStatus(FraudPredictionStatus status);
}
