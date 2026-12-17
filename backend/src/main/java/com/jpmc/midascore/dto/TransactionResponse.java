package com.jpmc.midascore.dto;

import java.math.BigDecimal;

/**
 * Standard REST response for a submitted transaction.
 */
public class TransactionResponse {
    private boolean success;
    private String transactionId;
    private String status;
    private String message;
    private BigDecimal senderNewBalance;
    private BigDecimal recipientNewBalance;
    private BigDecimal incentive;

    public TransactionResponse() {
    }

    public TransactionResponse(
            boolean success,
            String transactionId,
            String status,
            String message,
            BigDecimal senderNewBalance,
            BigDecimal recipientNewBalance,
            BigDecimal incentive) {
        this.success = success;
        this.transactionId = transactionId;
        this.status = status;
        this.message = message;
        this.senderNewBalance = senderNewBalance;
        this.recipientNewBalance = recipientNewBalance;
        this.incentive = incentive;
    }

    public boolean isSuccess() {
        return success;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public String getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public BigDecimal getSenderNewBalance() {
        return senderNewBalance;
    }

    public BigDecimal getRecipientNewBalance() {
        return recipientNewBalance;
    }

    public BigDecimal getIncentive() {
        return incentive;
    }
}
