package com.jpmc.midascore.repository;

import com.jpmc.midascore.entity.TransactionAuditRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TransactionAuditRepository extends JpaRepository<TransactionAuditRecord, Long> {
    List<TransactionAuditRecord> findAllByOrderByIdDesc();

    List<TransactionAuditRecord> findByStatusOrderByIdDesc(TransactionStatus status);
}
