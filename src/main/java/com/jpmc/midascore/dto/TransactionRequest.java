package com.jpmc.midascore.dto;

import java.math.BigDecimal;

/**
 * REST request payload for submitting a financial transaction.
 * Deserializes monetary amounts directly into BigDecimal to avoid float precision loss.
 */
public class TransactionRequest {
    private Long senderId;
    private Long recipientId;
    private BigDecimal amount;
    private String transactionId;

    public TransactionRequest() {
    }

    public TransactionRequest(Long senderId, Long recipientId, BigDecimal amount) {
        this.senderId = senderId;
        this.recipientId = recipientId;
        this.amount = amount;
    }

    public TransactionRequest(Long senderId, Long recipientId, BigDecimal amount, String transactionId) {
        this.senderId = senderId;
        this.recipientId = recipientId;
        this.amount = amount;
        this.transactionId = transactionId;
    }

    public Long getSenderId() {
        return senderId;
    }

    public void setSenderId(Long senderId) {
        this.senderId = senderId;
    }

    public Long getRecipientId() {
        return recipientId;
    }

    public void setRecipientId(Long recipientId) {
        this.recipientId = recipientId;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public void setTransactionId(String transactionId) {
        this.transactionId = transactionId;
    }
}
