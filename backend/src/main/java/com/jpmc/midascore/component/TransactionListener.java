package com.jpmc.midascore.component;

import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.exception.DuplicateTransactionException;
import com.jpmc.midascore.exception.InsufficientBalanceException;
import com.jpmc.midascore.exception.InvalidTransactionException;
import com.jpmc.midascore.foundation.Transaction;
import com.jpmc.midascore.service.TransactionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class TransactionListener {
    private static final Logger logger = LoggerFactory.getLogger(TransactionListener.class);

    private final TransactionService transactionService;

    public TransactionListener(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @KafkaListener(topics = "${general.kafka-topic}")
    public void listen(
            @Payload(required = false) Transaction transaction,
            @Header(value = KafkaHeaders.RECEIVED_TOPIC, required = false) String topic,
            @Header(value = KafkaHeaders.RECEIVED_PARTITION, required = false) Integer partition,
            @Header(value = KafkaHeaders.OFFSET, required = false) Long offset) {
        if (transaction == null) {
            logger.warn("Received null Kafka transaction payload on topic={}, partition={}, offset={}", topic, partition, offset);
            return;
        }

        // Derive a stable event ID for legacy messages so redeliveries remain idempotent
        String transactionId = (transaction.getTransactionId() != null && !transaction.getTransactionId().isBlank())
                ? transaction.getTransactionId().trim()
                : String.format("kafka-%s-%d-%d",
                        topic != null ? topic : "unknown",
                        partition != null ? partition : -1,
                        offset != null ? offset : -1L);

        try {
            BigDecimal amount = new BigDecimal(Float.toString(transaction.getAmount()));
            transactionService.processKafkaTransaction(
                    transactionId,
                    transaction.getSenderId(),
                    transaction.getRecipientId(),
                    amount
            );
        } catch (InvalidTransactionException | AccountNotFoundException | InsufficientBalanceException | DuplicateTransactionException e) {
            // Permanent business validation or duplicate errors must not block the Kafka consumer
            logger.warn("Kafka transaction rejected/skipped for transactionId={}: {}", transactionId, e.getMessage());
        }
    }
}
