package com.mishiko.infrastructure.adapter.out.persistence.repository;

import com.mishiko.infrastructure.adapter.out.persistence.entity.PreferenciasMascotaEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PreferenciasMascotaJpaRepository extends JpaRepository<PreferenciasMascotaEntity, Long> {
    Optional<PreferenciasMascotaEntity> findByUsuarioId(Long usuarioId);
}
