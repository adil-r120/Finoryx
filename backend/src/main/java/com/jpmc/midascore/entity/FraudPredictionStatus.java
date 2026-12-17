package com.jpmc.midascore.entity;

/**
 * Status of an ML fraud evaluation for a settled transaction.
 */
public enum FraudPredictionStatus {
    COMPLETED,
    UNAVAILABLE,
    NOT_EVALUATED
}
