package com.jpmc.midascore.repository;

import com.jpmc.midascore.entity.TransactionStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Database-level aggregation queries for Phase 4 Financial Analytics and Customer 360.
 */
@Repository
public class AnalyticsRepository {

    @PersistenceContext
    private EntityManager em;

    public Object[] getAccountSummary() {
        return (Object[]) em.createQuery(
                "SELECT COUNT(u), COALESCE(SUM(u.balance), 0) FROM UserRecord u")
                .getSingleResult();
    }

    public Object[] getSuccessfulTransactionAggregates(Instant startUtc, Instant endUtc) {
        return (Object[]) em.createQuery(
                "SELECT COUNT(t), COALESCE(SUM(t.amount), 0), COALESCE(SUM(t.incentive), 0), " +
                "MIN(t.amount), MAX(t.amount) " +
                "FROM TransactionRecord t " +
                "WHERE t.status = :status AND t.createdAt >= :start AND t.createdAt < :end")
                .setParameter("status", TransactionStatus.SUCCESS)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getSingleResult();
    }

    public long countPendingTransactions(Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT COUNT(t) FROM TransactionRecord t " +
                "WHERE t.status = :status AND t.createdAt >= :start AND t.createdAt < :end", Long.class)
                .setParameter("status", TransactionStatus.PENDING)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getSingleResult();
    }

    public List<Object[]> getAuditCountsByStatus(Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT a.status, COUNT(a) FROM TransactionAuditRecord a " +
                "WHERE a.createdAt >= :start AND a.createdAt < :end GROUP BY a.status", Object[].class)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getResultList();
    }

    public List<String> getRejectionFailureReasons(Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT a.failureReason FROM TransactionAuditRecord a " +
                "WHERE a.status = :status AND a.createdAt >= :start AND a.createdAt < :end", String.class)
                .setParameter("status", TransactionStatus.REJECTED)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getResultList();
    }

    public long countActiveCustomers(Instant startUtc, Instant endUtc) {
        Long count = ((Number) em.createNativeQuery(
                "SELECT COUNT(DISTINCT customer_id) FROM (" +
                "  SELECT sender_id AS customer_id FROM transactions WHERE status = 'SUCCESS' AND created_at >= :start AND created_at < :end " +
                "  UNION " +
                "  SELECT recipient_id AS customer_id FROM transactions WHERE status = 'SUCCESS' AND created_at >= :start AND created_at < :end" +
                ") active_users")
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getSingleResult()).longValue();
        return count;
    }

    public List<Object[]> getSuccessfulTransactionsLight(Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT t.createdAt, t.amount, t.incentive, t.transactionId " +
                "FROM TransactionRecord t " +
                "WHERE t.status = :status AND t.createdAt >= :start AND t.createdAt < :end " +
                "ORDER BY t.createdAt ASC", Object[].class)
                .setParameter("status", TransactionStatus.SUCCESS)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getResultList();
    }

    public List<Object[]> getAuditEventsLight(Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT a.createdAt, a.status FROM TransactionAuditRecord a " +
                "WHERE a.createdAt >= :start AND a.createdAt < :end", Object[].class)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getResultList();
    }

    public List<Object[]> getPredictionsInRange(Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT f.createdAt, f.predictionStatus, f.riskLevel, f.riskScore, f.suspicious, f.transactionId, f.modelVersion " +
                "FROM FraudPrediction f " +
                "WHERE f.createdAt >= :start AND f.createdAt < :end " +
                "ORDER BY f.createdAt ASC", Object[].class)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getResultList();
    }

    public long countEligibleTransactionsWithPredictions(Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT COUNT(DISTINCT t.transactionId) FROM TransactionRecord t, FraudPrediction f " +
                "WHERE t.transactionId = f.transactionId AND t.status = :status " +
                "AND t.createdAt >= :start AND t.createdAt < :end", Long.class)
                .setParameter("status", TransactionStatus.SUCCESS)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getSingleResult();
    }

    public List<Object[]> getAuditFailureReasons(Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT a.status, a.failureReason FROM TransactionAuditRecord a " +
                "WHERE a.status IN (:rejected, :failed) AND a.createdAt >= :start AND a.createdAt < :end", Object[].class)
                .setParameter("rejected", TransactionStatus.REJECTED)
                .setParameter("failed", TransactionStatus.FAILED)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getResultList();
    }

    public BigDecimal getSuspiciousSettledAmount(Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT COALESCE(SUM(t.amount), 0) FROM TransactionRecord t, FraudPrediction f " +
                "WHERE t.transactionId = f.transactionId AND t.status = :status " +
                "AND f.suspicious = true AND t.createdAt >= :start AND t.createdAt < :end", BigDecimal.class)
                .setParameter("status", TransactionStatus.SUCCESS)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getSingleResult();
    }

    public Object[] getCustomerOutgoingAggregates(long userId, Instant startUtc, Instant endUtc) {
        return (Object[]) em.createQuery(
                "SELECT COUNT(t), COALESCE(SUM(t.amount), 0), MAX(t.amount), MAX(t.createdAt) " +
                "FROM TransactionRecord t " +
                "WHERE t.sender.id = :uid AND t.status = :status AND t.createdAt >= :start AND t.createdAt < :end")
                .setParameter("uid", userId)
                .setParameter("status", TransactionStatus.SUCCESS)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getSingleResult();
    }

    public Object[] getCustomerIncomingAggregates(long userId, Instant startUtc, Instant endUtc) {
        return (Object[]) em.createQuery(
                "SELECT COUNT(t), COALESCE(SUM(t.amount), 0), COALESCE(SUM(t.incentive), 0), MAX(t.amount), MAX(t.createdAt) " +
                "FROM TransactionRecord t " +
                "WHERE t.recipient.id = :uid AND t.status = :status AND t.createdAt >= :start AND t.createdAt < :end")
                .setParameter("uid", userId)
                .setParameter("status", TransactionStatus.SUCCESS)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getSingleResult();
    }

    public List<Object[]> getCustomerTransactionsLight(long userId, Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT t.createdAt, t.sender.id, t.recipient.id, t.amount, t.incentive, t.transactionId " +
                "FROM TransactionRecord t " +
                "WHERE (t.sender.id = :uid OR t.recipient.id = :uid) " +
                "AND t.status = :status AND t.createdAt >= :start AND t.createdAt < :end " +
                "ORDER BY t.createdAt ASC", Object[].class)
                .setParameter("uid", userId)
                .setParameter("status", TransactionStatus.SUCCESS)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getResultList();
    }

    public Instant getCustomerLatestAttemptTimestamp(long userId, Instant startUtc, Instant endUtc) {
        return em.createQuery(
                "SELECT MAX(a.createdAt) FROM TransactionAuditRecord a " +
                "WHERE (a.senderId = :uid OR a.recipientId = :uid) AND a.createdAt >= :start AND a.createdAt < :end",
                Instant.class)
                .setParameter("uid", userId)
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getSingleResult();
    }

    public long countCustomerHistoricalTransactions(long userId, Instant beforeUtc) {
        return em.createQuery(
                "SELECT COUNT(t) FROM TransactionRecord t " +
                "WHERE (t.sender.id = :uid OR t.recipient.id = :uid) AND t.status = :status AND t.createdAt < :before",
                Long.class)
                .setParameter("uid", userId)
                .setParameter("status", TransactionStatus.SUCCESS)
                .setParameter("before", beforeUtc)
                .getSingleResult();
    }

    public List<Object[]> getCustomerActivityTotals(Instant startUtc, Instant endUtc) {
        return em.createNativeQuery(
                "SELECT u.id, u.name, " +
                "  COALESCE(s.sent_cnt, 0) AS sent_cnt, COALESCE(s.sent_amt, 0) AS sent_amt, " +
                "  COALESCE(r.recv_cnt, 0) AS recv_cnt, COALESCE(r.recv_amt, 0) AS recv_amt, " +
                "  COALESCE(r.inc_amt, 0) AS inc_amt, " +
                "  COALESCE(prior_tx.prior_cnt, 0) AS prior_cnt " +
                "FROM users u " +
                "LEFT JOIN (SELECT sender_id, COUNT(*) AS sent_cnt, SUM(amount) AS sent_amt FROM transactions WHERE status = 'SUCCESS' AND created_at >= :start AND created_at < :end GROUP BY sender_id) s ON u.id = s.sender_id " +
                "LEFT JOIN (SELECT recipient_id, COUNT(*) AS recv_cnt, SUM(amount) AS recv_amt, SUM(incentive_amount) AS inc_amt FROM transactions WHERE status = 'SUCCESS' AND created_at >= :start AND created_at < :end GROUP BY recipient_id) r ON u.id = r.recipient_id " +
                "LEFT JOIN (SELECT cid, COUNT(*) AS prior_cnt FROM (" +
                "  SELECT sender_id AS cid FROM transactions WHERE status = 'SUCCESS' AND created_at < :start " +
                "  UNION ALL " +
                "  SELECT recipient_id AS cid FROM transactions WHERE status = 'SUCCESS' AND created_at < :start" +
                ") p GROUP BY cid) prior_tx ON u.id = prior_tx.cid")
                .setParameter("start", startUtc)
                .setParameter("end", endUtc)
                .getResultList();
    }
}
