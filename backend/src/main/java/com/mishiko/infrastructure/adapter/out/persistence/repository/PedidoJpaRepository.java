package com.mishiko.infrastructure.adapter.out.persistence.repository;

import com.mishiko.domain.model.EstadoPedidoEnum;
import com.mishiko.infrastructure.adapter.out.persistence.entity.PedidoEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PedidoJpaRepository extends JpaRepository<PedidoEntity, Long> {
    List<PedidoEntity> findByMesaIdAndEstadoNot(Long mesaId, EstadoPedidoEnum estado);
    List<PedidoEntity> findByRestauranteIdOrderByCreatedAtDesc(Long restauranteId);

    @Query("SELECT p FROM PedidoEntity p WHERE p.mesa.id = :mesaId AND COALESCE(p.pagado, false) = false ORDER BY p.createdAt DESC")
    List<PedidoEntity> findByMesaIdAndPagadoFalseOrderByCreatedAtDesc(@Param("mesaId") Long mesaId);

    List<PedidoEntity> findByEstadoIn(List<EstadoPedidoEnum> estados);
    long countByRestauranteIdAndCreatedAtBetween(Long restauranteId, LocalDateTime inicio, LocalDateTime fin);
    Optional<PedidoEntity> findByNumeroPedido(String numeroPedido);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM PedidoEntity p WHERE p.id = :id")
    Optional<PedidoEntity> buscarParaActualizarEstado(@Param("id") Long id);

    Optional<PedidoEntity> findByMesaIdAndSolicitudId(Long mesaId, String solicitudId);
    boolean existsByMesaId(Long mesaId);
}
