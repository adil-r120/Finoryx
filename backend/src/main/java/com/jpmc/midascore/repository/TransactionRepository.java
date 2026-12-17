package com.jpmc.midascore.repository;

import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<TransactionRecord, Long> {
    Optional<TransactionRecord> findByTransactionId(String transactionId);

    Optional<TransactionRecord> findByIdempotencyKey(String idempotencyKey);

    List<TransactionRecord> findAllByOrderByIdDesc();

    Page<TransactionRecord> findAllByOrderByIdDesc(Pageable pageable);

    List<TransactionRecord> findByStatusOrderByIdDesc(TransactionStatus status);

    Page<TransactionRecord> findByStatusOrderByIdDesc(TransactionStatus status, Pageable pageable);
}
