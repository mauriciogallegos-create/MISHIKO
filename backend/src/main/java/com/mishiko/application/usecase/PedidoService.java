package com.mishiko.application.usecase;

import com.mishiko.domain.exception.RecursoNoEncontradoException;
import com.mishiko.domain.exception.ReglaNegocioException;
import com.mishiko.domain.model.DetallePedido;
import com.mishiko.domain.model.EstadoPedido;
import com.mishiko.domain.model.EstadoPedidoEnum;
import com.mishiko.domain.model.Mesa;
import com.mishiko.domain.model.Pedido;
import com.mishiko.domain.model.Producto;
import com.mishiko.domain.model.Usuario;
import com.mishiko.domain.port.in.PedidoUseCase;
import com.mishiko.domain.port.out.EventStreamPort;
import com.mishiko.domain.port.out.MesaRepositoryPort;
import com.mishiko.domain.port.out.PedidoRepositoryPort;
import com.mishiko.domain.port.out.ProductoRepositoryPort;
import com.mishiko.domain.port.out.TransactionPort;
import com.mishiko.domain.port.out.UsuarioRepositoryPort;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

public class PedidoService implements PedidoUseCase {

    private final PedidoRepositoryPort pedidoRepository;
    private final ProductoRepositoryPort productoRepository;
    private final MesaRepositoryPort mesaRepository;
    private final UsuarioRepositoryPort usuarioRepository;
    private final TransactionPort transactionPort;
    private final EventStreamPort eventStream;

    public PedidoService(
            PedidoRepositoryPort pedidoRepository,
            ProductoRepositoryPort productoRepository,
            MesaRepositoryPort mesaRepository,
            UsuarioRepositoryPort usuarioRepository,
            TransactionPort transactionPort) {
        this(pedidoRepository, productoRepository, mesaRepository, usuarioRepository, transactionPort, (t, p) -> {});
    }

    public PedidoService(
            PedidoRepositoryPort pedidoRepository,
            ProductoRepositoryPort productoRepository,
            MesaRepositoryPort mesaRepository,
            UsuarioRepositoryPort usuarioRepository,
            TransactionPort transactionPort,
            EventStreamPort eventStream) {
        this.pedidoRepository = pedidoRepository;
        this.productoRepository = productoRepository;
        this.mesaRepository = mesaRepository;
        this.usuarioRepository = usuarioRepository;
        this.transactionPort = transactionPort;
        this.eventStream = eventStream != null ? eventStream : (t, p) -> {};
    }

    @Override
    public Pedido crearPedido(CrearPedidoCommand command) {
        return transactionPort.execute(() -> {
            Mesa mesa = mesaRepository.buscarParaCrearPedido(command.mesaId())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Mesa", command.mesaId()));

            if (!mesa.getRestaurante().getId().equals(command.restauranteId())) {
                throw new ReglaNegocioException("La mesa no está disponible para este restaurante");
            }
            if (command.solicitudId() != null) {
                var existente = pedidoRepository.findByMesaIdAndSolicitudId(mesa.getId(), command.solicitudId());
                if (existente.isPresent()) {
                    return existente.get();
                }
            }
            if (!Boolean.TRUE.equals(mesa.getDisponible())) {
                throw new ReglaNegocioException("La mesa no está disponible para este restaurante");
            }

            Pedido pedido = Pedido.builder()
                    .numeroPedido("TMP" + UUID.randomUUID().toString().replace("-", "").substring(0, 17))
                    .solicitudId(command.solicitudId())
                    .estado(EstadoPedidoEnum.PENDIENTE)
                    .nombreCliente(command.nombreCliente())
                    .observaciones(command.observaciones())
                    .mesa(mesa)
                    .restaurante(mesa.getRestaurante())
                    .build();

            boolean stockModificado = false;
            for (ItemCommand item : command.items()) {
                Producto producto = productoRepository.findById(item.productoId())
                        .orElseThrow(() -> new RecursoNoEncontradoException("Producto", item.productoId()));

                if (!producto.getRestaurante().getId().equals(command.restauranteId())) {
                    throw new ReglaNegocioException("El producto no pertenece al restaurante del pedido");
                }
                if (!Boolean.TRUE.equals(producto.getDisponible())) {
                    throw new ReglaNegocioException("El producto '" + producto.getNombre() + "' no está disponible");
                }
                if (producto.descontarStock(item.cantidad())) {
                    productoRepository.save(producto);
                    stockModificado = true;
                }

                BigDecimal itemSubtotal = producto.getPrecio()
                        .multiply(BigDecimal.valueOf(item.cantidad()))
                        .setScale(2, RoundingMode.HALF_UP);

                DetallePedido detalle = DetallePedido.builder()
                        .producto(producto)
                        .cantidad(item.cantidad())
                        .precioUnitario(producto.getPrecio())
                        .subtotal(itemSubtotal)
                        .observaciones(item.observaciones())
                        .build();

                pedido.getDetalles().add(detalle);
            }

            pedido.calcularTotales();
            pedido.getHistorialEstados().add(EstadoPedido.builder()
                    .estadoNuevo(EstadoPedidoEnum.PENDIENTE)
                    .observacion("Pedido creado")
                    .build());

            Pedido saved = pedidoRepository.save(pedido);
            saved.asignarNumeroPedidoDesdeId();
            Pedido finalSaved = pedidoRepository.save(saved);
            final boolean publishStock = stockModificado;

            eventStream.publish("NEW_ORDER", Map.of(
                    "pedidoId", finalSaved.getId(),
                    "numeroPedido", finalSaved.getNumeroPedido(),
                    "mesaNumero", finalSaved.getMesa() != null ? finalSaved.getMesa().getNumero() : 0,
                    "total", finalSaved.getTotal()
            ));
            if (publishStock) {
                eventStream.publish("STOCK_UPDATE", Map.of("restauranteId", command.restauranteId()));
            }
            return finalSaved;
        });
    }

    @Override
    public Pedido getPedidoById(Long id) {
        return transactionPort.executeReadOnly(() ->
                pedidoRepository.findById(id)
                        .orElseThrow(() -> new RecursoNoEncontradoException("Pedido", id)));
    }

    @Override
    public Pedido getPedidoByNumero(String numeroPedido) {
        return transactionPort.executeReadOnly(() ->
                pedidoRepository.findByNumeroPedido(numeroPedido)
                        .orElseThrow(() -> new RecursoNoEncontradoException("Pedido no encontrado con número: " + numeroPedido)));
    }

    @Override
    public Pedido actualizarEstado(Long id, ActualizarEstadoCommand command) {
        return transactionPort.execute(() -> {
            Pedido pedido = pedidoRepository.buscarParaActualizarEstado(id)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Pedido", id));

            EstadoPedidoEnum nuevoEstado;
            try {
                nuevoEstado = EstadoPedidoEnum.valueOf(command.estado().trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException e) {
                throw new ReglaNegocioException("Estado inválido: " + command.estado());
            }

            Usuario usuario = command.emailUsuario() != null
                    ? usuarioRepository.findByEmail(command.emailUsuario()).orElse(null)
                    : null;

            boolean cambiado = pedido.cambiarEstado(nuevoEstado, command.observacion(), usuario);
            if (!cambiado) {
                return pedido;
            }
            Pedido updated = pedidoRepository.save(pedido);
            eventStream.publish("ORDER_STATUS", Map.of(
                    "pedidoId", updated.getId(),
                    "numeroPedido", updated.getNumeroPedido(),
                    "mesaNumero", updated.getMesa() != null ? updated.getMesa().getNumero() : 0,
                    "estado", updated.getEstado().name()
            ));
            return updated;
        });
    }

    @Override
    public List<Pedido> getPedidosByRestaurante(Long restauranteId) {
        return transactionPort.executeReadOnly(() ->
                pedidoRepository.findByRestauranteIdOrderByCreatedAtDesc(restauranteId));
    }

    @Override
    public List<Pedido> getPedidosActivos() {
        List<EstadoPedidoEnum> estadosActivos = Arrays.asList(
                EstadoPedidoEnum.PENDIENTE,
                EstadoPedidoEnum.CONFIRMADO,
                EstadoPedidoEnum.EN_PREPARACION,
                EstadoPedidoEnum.LISTO
        );
        return transactionPort.executeReadOnly(() ->
                pedidoRepository.findByEstadoIn(estadosActivos));
    }
}
