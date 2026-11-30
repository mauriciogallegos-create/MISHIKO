package com.mishiko.domain.port.out;

import com.mishiko.domain.model.PreferenciasMascota;

import java.util.Optional;

public interface PreferenciasMascotaRepositoryPort {
    PreferenciasMascota save(PreferenciasMascota preferencias);
    Optional<PreferenciasMascota> findByUsuarioId(Long usuarioId);
}
