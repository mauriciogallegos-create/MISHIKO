package com.mishiko.domain.port.out;

import java.util.List;

public interface AuthenticatorPort {
    List<String> authenticate(String email, String password);
}
