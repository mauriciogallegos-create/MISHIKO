package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.model.PreferenciasMascota;
import com.mishiko.domain.port.out.PreferenciasMascotaRepositoryPort;
import com.mishiko.infrastructure.adapter.out.persistence.entity.PreferenciasMascotaEntity;
import com.mishiko.infrastructure.adapter.out.persistence.mapper.PersistenceMapper;
import com.mishiko.infrastructure.adapter.out.persistence.repository.PreferenciasMascotaJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
public class PreferenciasMascotaPersistenceAdapter implements PreferenciasMascotaRepositoryPort {

    private final PreferenciasMascotaJpaRepository prefJpaRepository;
    private final UsuarioJpaRepository usuarioJpaRepository;
    private final PersistenceMapper mapper;

    @Override
    public PreferenciasMascota save(PreferenciasMascota preferencias) {
        PreferenciasMascotaEntity entity;
        if (preferencias.getId() != null) {
            entity = prefJpaRepository.findById(preferencias.getId())
                    .orElseThrow(() -> new IllegalStateException("Preferencias no encontradas: " + preferencias.getId()));
        } else {
            entity = new PreferenciasMascotaEntity();
        }
        entity.setNombreMascota(preferencias.getNombreMascota());
        entity.setColorPelaje(preferencias.getColorPelaje());
        entity.setVozSeleccionada(preferencias.getVozSeleccionada());
        entity.setVolumen(preferencias.getVolumen());
        entity.setVozActiva(preferencias.getVozActiva());
        entity.setMostrarMascota(preferencias.getMostrarMascota());
        entity.setUsuario(usuarioJpaRepository.getReferenceById(preferencias.getUsuario().getId()));
        return mapper.toDomain(prefJpaRepository.save(entity));
    }

    @Override
    public Optional<PreferenciasMascota> findByUsuarioId(Long usuarioId) {
        return prefJpaRepository.findByUsuarioId(usuarioId).map(mapper::toDomain);
    }
}
