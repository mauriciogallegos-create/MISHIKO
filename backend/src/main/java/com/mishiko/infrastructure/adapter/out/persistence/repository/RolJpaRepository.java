package com.mishiko.infrastructure.adapter.out.persistence.repository;

import com.mishiko.domain.model.RolNombre;
import com.mishiko.infrastructure.adapter.out.persistence.entity.RolEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RolJpaRepository extends JpaRepository<RolEntity, Long> {
    Optional<RolEntity> findByNombre(RolNombre nombre);
}
