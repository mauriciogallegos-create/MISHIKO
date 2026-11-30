package com.mishiko.infrastructure.adapter.out.persistence.repository;

import com.mishiko.infrastructure.adapter.out.persistence.entity.EstadoPedidoEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EstadoPedidoJpaRepository extends JpaRepository<EstadoPedidoEntity, Long> {
    List<EstadoPedidoEntity> findByPedidoIdOrderByCreatedAtDesc(Long pedidoId);
}
