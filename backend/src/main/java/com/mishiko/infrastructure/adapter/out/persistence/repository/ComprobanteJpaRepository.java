package com.mishiko.infrastructure.adapter.out.persistence.repository;

import com.mishiko.infrastructure.adapter.out.persistence.entity.ComprobanteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ComprobanteJpaRepository extends JpaRepository<ComprobanteEntity, Long> {
    Optional<ComprobanteEntity> findByPedidoId(Long pedidoId);
    Optional<ComprobanteEntity> findByNumeroComprobante(String numeroComprobante);

    @Query("SELECT COALESCE(MAX(CAST(SUBSTRING(c.numeroComprobante, 5) AS long)), 0) FROM ComprobanteEntity c WHERE c.numeroComprobante LIKE 'COMP%'")
    Long findMaxNumeroComprobante();
}
