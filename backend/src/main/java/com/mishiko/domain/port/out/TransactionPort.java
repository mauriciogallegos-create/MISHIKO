package com.mishiko.domain.port.out;

import java.util.function.Supplier;

public interface TransactionPort {
    <T> T execute(Supplier<T> action);
    <T> T executeReadOnly(Supplier<T> action);
    void executeVoid(Runnable action);
}
