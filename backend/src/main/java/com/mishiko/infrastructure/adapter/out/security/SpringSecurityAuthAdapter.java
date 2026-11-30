package com.mishiko.infrastructure.adapter.out.security;

import com.mishiko.domain.port.out.AuthenticatorPort;
import com.mishiko.domain.port.out.PasswordEncoderPort;
import com.mishiko.domain.port.out.TokenGeneratorPort;
import com.mishiko.infrastructure.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class SpringSecurityAuthAdapter implements PasswordEncoderPort, AuthenticatorPort, TokenGeneratorPort {

    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;

    @Override
    public String encode(String rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }

    @Override
    public List<String> authenticate(String email, String password) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, password)
        );
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.toList());
    }

    @Override
    public String generateToken(String email, List<String> roles) {
        return jwtTokenProvider.generateTokenFromEmail(email, roles);
    }
}
