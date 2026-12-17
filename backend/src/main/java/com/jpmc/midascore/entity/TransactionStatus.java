package com.jpmc.midascore.entity;

/**
 * Lifecycle status of a financial transaction or attempt.
 */
public enum TransactionStatus {
    PENDING,
    SUCCESS,
    REJECTED,
    FAILED
}
