package com.jpmc.midascore.component;

import com.jpmc.midascore.entity.TransactionAuditRecord;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
public class DatabaseConduit {
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final TransactionAuditRepository transactionAuditRepository;

    public DatabaseConduit(
            UserRepository userRepository,
            TransactionRepository transactionRepository,
            TransactionAuditRepository transactionAuditRepository) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.transactionAuditRepository = transactionAuditRepository;
    }

    public UserRecord save(UserRecord userRecord) {
        return userRepository.save(userRecord);
    }

    public UserRecord findById(long id) {
        return userRepository.findById(id);
    }

    public TransactionRecord save(TransactionRecord transactionRecord) {
        return transactionRepository.save(transactionRecord);
    }

    public TransactionAuditRecord saveAudit(TransactionAuditRecord auditRecord) {
        return transactionAuditRepository.save(auditRecord);
    }

    public Optional<TransactionRecord> findByTransactionId(String transactionId) {
        return transactionRepository.findByTransactionId(transactionId);
    }

    public Optional<TransactionRecord> findByIdempotencyKey(String idempotencyKey) {
        return transactionRepository.findByIdempotencyKey(idempotencyKey);
    }

    public List<UserRecord> findAllUsers() {
        return userRepository.findAll();
    }

    public List<TransactionRecord> findAllTransactions() {
        return transactionRepository.findAllByOrderByIdDesc();
    }

    public Page<TransactionRecord> findAllTransactions(Pageable pageable) {
        return transactionRepository.findAllByOrderByIdDesc(pageable);
    }

    public List<TransactionAuditRecord> findAuditRecords(TransactionStatus status) {
        if (status == null) {
            return transactionAuditRepository.findAllByOrderByIdDesc();
        }
        return transactionAuditRepository.findByStatusOrderByIdDesc(status);
    }
}
