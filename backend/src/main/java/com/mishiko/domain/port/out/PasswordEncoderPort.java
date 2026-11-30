package com.mishiko.domain.port.out;

public interface PasswordEncoderPort {
    String encode(String rawPassword);
}
