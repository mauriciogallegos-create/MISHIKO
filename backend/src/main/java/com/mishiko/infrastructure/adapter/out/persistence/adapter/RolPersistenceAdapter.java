package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.model.Rol;
import com.mishiko.domain.model.RolNombre;
import com.mishiko.domain.port.out.RolRepositoryPort;
import com.mishiko.infrastructure.adapter.out.persistence.mapper.PersistenceMapper;
import com.mishiko.infrastructure.adapter.out.persistence.repository.RolJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
public class RolPersistenceAdapter implements RolRepositoryPort {

    private final RolJpaRepository rolJpaRepository;
    private final PersistenceMapper mapper;

    @Override
    public Optional<Rol> findByNombre(RolNombre nombre) {
        return rolJpaRepository.findByNombre(nombre).map(mapper::toDomain);
    }
}
