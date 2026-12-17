package com.jpmc.midascore.exception;

public class ConcurrentTransactionException extends RuntimeException {
    public ConcurrentTransactionException(String message, Throwable cause) {
        super(message, cause);
    }
}
