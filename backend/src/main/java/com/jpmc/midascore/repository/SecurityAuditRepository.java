package com.jpmc.midascore.repository;

import com.jpmc.midascore.entity.SecurityAuditRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface SecurityAuditRepository extends JpaRepository<SecurityAuditRecord, Long> {
    Page<SecurityAuditRecord> findAllByOrderByIdDesc(Pageable pageable);

    @Query("""
            SELECT s FROM SecurityAuditRecord s
            WHERE (:eventType IS NULL OR s.eventType = :eventType)
              AND (:outcome IS NULL OR s.outcome = :outcome)
              AND (:startTs IS NULL OR s.timestamp >= :startTs)
              AND (:endTs IS NULL OR s.timestamp <= :endTs)
              AND (:search IS NULL OR LOWER(COALESCE(s.username, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(s.reasonCode, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(s.eventType) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY s.id DESC
            """)
    Page<SecurityAuditRecord> searchAudits(
            @Param("eventType") String eventType,
            @Param("outcome") String outcome,
            @Param("search") String search,
            @Param("startTs") Instant startTs,
            @Param("endTs") Instant endTs,
            Pageable pageable);

    @Query("""
            SELECT s FROM SecurityAuditRecord s
            WHERE (:startTs IS NULL OR s.timestamp >= :startTs)
              AND (:endTs IS NULL OR s.timestamp <= :endTs)
            ORDER BY s.timestamp ASC
            """)
    List<SecurityAuditRecord> findByTimestampWindow(
            @Param("startTs") Instant startTs,
            @Param("endTs") Instant endTs);
}
