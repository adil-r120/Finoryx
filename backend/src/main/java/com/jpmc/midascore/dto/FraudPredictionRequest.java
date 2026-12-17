package com.jpmc.midascore.dto;

import java.math.BigDecimal;

public class FraudPredictionRequest {
    private BigDecimal amount;
    private String transactionType;
    private int hourOfDay;

    public FraudPredictionRequest() {
    }

    public FraudPredictionRequest(BigDecimal amount, String transactionType, int hourOfDay) {
        this.amount = amount;
        this.transactionType = transactionType;
        this.hourOfDay = hourOfDay;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getTransactionType() {
        return transactionType;
    }

    public void setTransactionType(String transactionType) {
        this.transactionType = transactionType;
    }

    public int getHourOfDay() {
        return hourOfDay;
    }

    public void setHourOfDay(int hourOfDay) {
        this.hourOfDay = hourOfDay;
    }
}
