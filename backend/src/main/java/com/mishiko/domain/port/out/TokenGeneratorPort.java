package com.mishiko.domain.port.out;

import java.util.List;

public interface TokenGeneratorPort {
    String generateToken(String email, List<String> roles);
}
