package com.mishiko.domain.port.out;

import com.mishiko.domain.model.EstadoPedidoEnum;
import com.mishiko.domain.model.Pedido;

import java.util.List;
import java.util.Optional;

public interface PedidoRepositoryPort {
    Pedido save(Pedido pedido);
    Optional<Pedido> findById(Long id);
    Optional<Pedido> findByNumeroPedido(String numeroPedido);
    Optional<Pedido> buscarParaActualizarEstado(Long id);
    Optional<Pedido> findByMesaIdAndSolicitudId(Long mesaId, String solicitudId);
    List<Pedido> findByRestauranteIdOrderByCreatedAtDesc(Long restauranteId);
    List<Pedido> findByMesaIdAndPagadoFalseOrderByCreatedAtDesc(Long mesaId);
    List<Pedido> findByEstadoIn(List<EstadoPedidoEnum> estados);
    boolean existsByMesaId(Long mesaId);
}
