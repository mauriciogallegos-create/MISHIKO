package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.model.EstadoPedido;
import com.mishiko.domain.model.EstadoPedidoEnum;
import com.mishiko.domain.model.Pedido;
import com.mishiko.domain.port.out.PedidoRepositoryPort;
import com.mishiko.infrastructure.adapter.out.persistence.entity.DetallePedidoEntity;
import com.mishiko.infrastructure.adapter.out.persistence.entity.EstadoPedidoEntity;
import com.mishiko.infrastructure.adapter.out.persistence.entity.PedidoEntity;
import com.mishiko.infrastructure.adapter.out.persistence.mapper.PersistenceMapper;
import com.mishiko.infrastructure.adapter.out.persistence.repository.MesaJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.PedidoJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.ProductoJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.RestauranteJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class PedidoPersistenceAdapter implements PedidoRepositoryPort {

    private final PedidoJpaRepository pedidoJpaRepository;
    private final MesaJpaRepository mesaJpaRepository;
    private final RestauranteJpaRepository restauranteJpaRepository;
    private final ProductoJpaRepository productoJpaRepository;
    private final UsuarioJpaRepository usuarioJpaRepository;
    private final PersistenceMapper mapper;

    @Override
    public Pedido save(Pedido pedido) {
        PedidoEntity entity;
        if (pedido.getId() != null) {
            entity = pedidoJpaRepository.findById(pedido.getId())
                    .orElseThrow(() -> new IllegalStateException("Pedido no encontrado: " + pedido.getId()));
            entity.setNumeroPedido(pedido.getNumeroPedido());
            entity.setEstado(pedido.getEstado());
            entity.setNombreCliente(pedido.getNombreCliente());
            entity.setObservaciones(pedido.getObservaciones());
            entity.setSubtotal(pedido.getSubtotal());
            entity.setIgv(pedido.getIgv());
            entity.setTotal(pedido.getTotal());
            entity.setPagado(Boolean.TRUE.equals(pedido.getPagado()));
            entity.setPagoSolicitado(Boolean.TRUE.equals(pedido.getPagoSolicitado()));
            entity.setMetodoPago(pedido.getMetodoPago());
            entity.setPropina(pedido.getPropina());
            entity.setTipoComprobante(pedido.getTipoComprobante());
            entity.setDocumentoCliente(pedido.getDocumentoCliente());
            entity.setRazonSocialCliente(pedido.getRazonSocialCliente());
            entity.setPaidAt(pedido.getPaidAt());

            for (EstadoPedido h : pedido.getHistorialEstados()) {
                if (h.getId() == null) {
                    entity.getHistorialEstados().add(toEstadoEntity(h, entity));
                }
            }
        } else {
            entity = PedidoEntity.builder()
                    .numeroPedido(pedido.getNumeroPedido())
                    .solicitudId(pedido.getSolicitudId())
                    .estado(pedido.getEstado())
                    .nombreCliente(pedido.getNombreCliente())
                    .observaciones(pedido.getObservaciones())
                    .subtotal(pedido.getSubtotal())
                    .igv(pedido.getIgv())
                    .total(pedido.getTotal())
                    .pagado(Boolean.TRUE.equals(pedido.getPagado()))
                    .pagoSolicitado(Boolean.TRUE.equals(pedido.getPagoSolicitado()))
                    .metodoPago(pedido.getMetodoPago())
                    .propina(pedido.getPropina())
                    .tipoComprobante(pedido.getTipoComprobante())
                    .documentoCliente(pedido.getDocumentoCliente())
                    .razonSocialCliente(pedido.getRazonSocialCliente())
                    .paidAt(pedido.getPaidAt())
                    .mesa(pedido.getMesa() != null ? mesaJpaRepository.getReferenceById(pedido.getMesa().getId()) : null)
                    .restaurante(restauranteJpaRepository.getReferenceById(pedido.getRestaurante().getId()))
                    .usuario(pedido.getUsuario() != null ? usuarioJpaRepository.getReferenceById(pedido.getUsuario().getId()) : null)
                    .build();

            for (var d : pedido.getDetalles()) {
                entity.getDetalles().add(DetallePedidoEntity.builder()
                        .cantidad(d.getCantidad())
                        .precioUnitario(d.getPrecioUnitario())
                        .subtotal(d.getSubtotal())
                        .observaciones(d.getObservaciones())
                        .producto(productoJpaRepository.getReferenceById(d.getProducto().getId()))
                        .pedido(entity)
                        .build());
            }

            for (EstadoPedido h : pedido.getHistorialEstados()) {
                entity.getHistorialEstados().add(toEstadoEntity(h, entity));
            }
        }

        PedidoEntity saved = pedidoJpaRepository.save(entity);
        return mapper.toDomain(saved);
    }

    @Override
    public Optional<Pedido> findById(Long id) {
        return pedidoJpaRepository.findById(id).map(mapper::toDomain);
    }

    @Override
    public Optional<Pedido> findByNumeroPedido(String numeroPedido) {
        return pedidoJpaRepository.findByNumeroPedido(numeroPedido).map(mapper::toDomain);
    }

    @Override
    public Optional<Pedido> buscarParaActualizarEstado(Long id) {
        return pedidoJpaRepository.buscarParaActualizarEstado(id).map(mapper::toDomain);
    }

    @Override
    public Optional<Pedido> findByMesaIdAndSolicitudId(Long mesaId, String solicitudId) {
        return pedidoJpaRepository.findByMesaIdAndSolicitudId(mesaId, solicitudId).map(mapper::toDomain);
    }

    @Override
    public List<Pedido> findByRestauranteIdOrderByCreatedAtDesc(Long restauranteId) {
        return pedidoJpaRepository.findByRestauranteIdOrderByCreatedAtDesc(restauranteId)
                .stream().map(mapper::toDomain).collect(Collectors.toList());
    }

    @Override
    public List<Pedido> findByMesaIdAndPagadoFalseOrderByCreatedAtDesc(Long mesaId) {
        return pedidoJpaRepository.findByMesaIdAndPagadoFalseOrderByCreatedAtDesc(mesaId)
                .stream().map(mapper::toDomain).collect(Collectors.toList());
    }

    @Override
    public List<Pedido> findByEstadoIn(List<EstadoPedidoEnum> estados) {
        return pedidoJpaRepository.findByEstadoIn(estados)
                .stream().map(mapper::toDomain).collect(Collectors.toList());
    }

    @Override
    public boolean existsByMesaId(Long mesaId) {
        return pedidoJpaRepository.existsByMesaId(mesaId);
    }

    private EstadoPedidoEntity toEstadoEntity(EstadoPedido h, PedidoEntity pedidoEntity) {
        return EstadoPedidoEntity.builder()
                .estadoAnterior(h.getEstadoAnterior())
                .estadoNuevo(h.getEstadoNuevo())
                .observacion(h.getObservacion())
                .pedido(pedidoEntity)
                .usuario(h.getUsuario() != null ? usuarioJpaRepository.getReferenceById(h.getUsuario().getId()) : null)
                .build();
    }
}
