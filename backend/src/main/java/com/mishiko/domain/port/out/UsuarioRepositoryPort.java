package com.mishiko.domain.port.out;

import com.mishiko.domain.model.Usuario;

import java.util.Optional;

public interface UsuarioRepositoryPort {
    Usuario save(Usuario usuario);
    Optional<Usuario> findByEmail(String email);
    boolean existsByEmail(String email);
}
