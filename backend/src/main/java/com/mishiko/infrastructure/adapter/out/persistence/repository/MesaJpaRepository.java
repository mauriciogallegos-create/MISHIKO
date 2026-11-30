package com.mishiko.infrastructure.adapter.out.persistence.repository;

import com.mishiko.infrastructure.adapter.out.persistence.entity.MesaEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MesaJpaRepository extends JpaRepository<MesaEntity, Long> {
    List<MesaEntity> findByRestauranteId(Long restauranteId);
    List<MesaEntity> findByRestauranteIdOrderByNumeroAsc(Long restauranteId);
    Optional<MesaEntity> findByRestauranteIdAndNumero(Long restauranteId, Integer numero);
    boolean existsByRestauranteIdAndNumero(Long restauranteId, Integer numero);
    boolean existsByRestauranteIdAndNumeroAndIdNot(Long restauranteId, Integer numero, Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM MesaEntity m WHERE m.id = :id")
    Optional<MesaEntity> buscarParaCrearPedido(@Param("id") Long id);
}
