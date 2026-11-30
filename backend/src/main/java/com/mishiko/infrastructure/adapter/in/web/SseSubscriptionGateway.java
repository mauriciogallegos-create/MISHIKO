package com.mishiko.infrastructure.adapter.in.web;

import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

public interface SseSubscriptionGateway {
    SseEmitter subscribe();
}
