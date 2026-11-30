package com.mishiko.domain.port.out;

public interface EventStreamPort {
    void publish(String eventType, Object payload);
}
