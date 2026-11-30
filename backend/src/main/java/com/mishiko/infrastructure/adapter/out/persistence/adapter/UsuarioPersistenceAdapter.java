package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.model.Usuario;
import com.mishiko.domain.port.out.UsuarioRepositoryPort;
import com.mishiko.infrastructure.adapter.out.persistence.entity.UsuarioEntity;
import com.mishiko.infrastructure.adapter.out.persistence.mapper.PersistenceMapper;
import com.mishiko.infrastructure.adapter.out.persistence.repository.RestauranteJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.RolJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
public class UsuarioPersistenceAdapter implements UsuarioRepositoryPort {

    private final UsuarioJpaRepository usuarioJpaRepository;
    private final RolJpaRepository rolJpaRepository;
    private final RestauranteJpaRepository restauranteJpaRepository;
    private final PersistenceMapper mapper;

    @Override
    public Usuario save(Usuario usuario) {
        UsuarioEntity entity;
        if (usuario.getId() != null) {
            entity = usuarioJpaRepository.findById(usuario.getId())
                    .orElseThrow(() -> new IllegalStateException("Usuario no encontrado: " + usuario.getId()));
        } else {
            entity = new UsuarioEntity();
        }
        entity.setNombre(usuario.getNombre());
        entity.setApellido(usuario.getApellido());
        entity.setEmail(usuario.getEmail());
        entity.setPassword(usuario.getPassword());
        entity.setTelefono(usuario.getTelefono());
        entity.setFotoUrl(usuario.getFotoUrl());
        entity.setActivo(usuario.getActivo());
        entity.setRol(rolJpaRepository.getReferenceById(usuario.getRol().getId()));
        entity.setRestaurante(usuario.getRestaurante() != null
                ? restauranteJpaRepository.getReferenceById(usuario.getRestaurante().getId())
                : null);
        return mapper.toDomain(usuarioJpaRepository.save(entity));
    }

    @Override
    public Optional<Usuario> findByEmail(String email) {
        return usuarioJpaRepository.findByEmail(email).map(mapper::toDomain);
    }

    @Override
    public boolean existsByEmail(String email) {
        return usuarioJpaRepository.existsByEmail(email);
    }
}
