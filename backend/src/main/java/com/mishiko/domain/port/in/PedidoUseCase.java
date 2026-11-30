package com.mishiko.domain.port.in;

import com.mishiko.domain.model.Pedido;

import java.util.List;

public interface PedidoUseCase {

    record ItemCommand(Long productoId, Integer cantidad, String observaciones) {}

    record CrearPedidoCommand(
            Long mesaId,
            Long restauranteId,
            String solicitudId,
            String nombreCliente,
            String observaciones,
            List<ItemCommand> items
    ) {}

    record ActualizarEstadoCommand(String estado, String observacion, String emailUsuario) {}

    Pedido crearPedido(CrearPedidoCommand command);

    Pedido getPedidoById(Long id);

    Pedido getPedidoByNumero(String numeroPedido);

    Pedido actualizarEstado(Long id, ActualizarEstadoCommand command);

    List<Pedido> getPedidosByRestaurante(Long restauranteId);

    List<Pedido> getPedidosActivos();
}
