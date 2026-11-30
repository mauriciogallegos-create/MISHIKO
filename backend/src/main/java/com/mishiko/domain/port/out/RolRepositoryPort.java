package com.mishiko.domain.port.out;

import com.mishiko.domain.model.Rol;
import com.mishiko.domain.model.RolNombre;

import java.util.Optional;

public interface RolRepositoryPort {
    Optional<Rol> findByNombre(RolNombre nombre);
}
