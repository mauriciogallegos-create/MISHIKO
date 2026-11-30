package com.mishiko.infrastructure.adapter.in.web.mapper;

import com.mishiko.domain.model.Categoria;
import com.mishiko.domain.model.Comprobante;
import com.mishiko.domain.model.Mesa;
import com.mishiko.domain.model.Pedido;
import com.mishiko.domain.model.Producto;
import com.mishiko.domain.port.in.AuthUseCase;
import com.mishiko.infrastructure.adapter.in.web.dto.*;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
public class WebDtoMapper {

    public AuthResponse toAuthResponse(AuthUseCase.AuthResult result) {
        return AuthResponse.builder()
                .token(result.token())
                .tipo(result.tipo())
                .id(result.id())
                .email(result.email())
                .nombre(result.nombre())
                .apellido(result.apellido())
                .rol(result.rol())
                .build();
    }

    public PedidoResponse toPedidoResponse(Pedido p) {
        List<PedidoResponse.DetallePedidoResponse> detalles = p.getDetalles().stream()
                .map(d -> PedidoResponse.DetallePedidoResponse.builder()
                        .id(d.getId())
                        .productoId(d.getProducto().getId())
                        .productoNombre(d.getProducto().getNombre())
                        .productoImagenUrl(d.getProducto().getImagenUrl())
                        .cantidad(d.getCantidad())
                        .precioUnitario(d.getPrecioUnitario())
                        .subtotal(d.getSubtotal())
                        .observaciones(d.getObservaciones())
                        .build())
                .collect(Collectors.toList());

        return PedidoResponse.builder()
                .id(p.getId())
                .numeroPedido(p.getNumeroPedido())
                .estado(p.getEstado().name())
                .nombreCliente(p.getNombreCliente())
                .observaciones(p.getObservaciones())
                .mesaId(p.getMesa() != null ? p.getMesa().getId() : null)
                .mesaNumero(p.getMesa() != null ? p.getMesa().getNumero() : null)
                .restauranteId(p.getRestaurante() != null ? p.getRestaurante().getId() : null)
                .subtotal(p.getSubtotal())
                .igv(p.getIgv())
                .total(p.getTotal())
                .pagado(Boolean.TRUE.equals(p.getPagado()))
                .pagoSolicitado(Boolean.TRUE.equals(p.getPagoSolicitado()))
                .metodoPago(p.getMetodoPago())
                .propina(p.getPropina())
                .tipoComprobante(p.getTipoComprobante())
                .documentoCliente(p.getDocumentoCliente())
                .razonSocialCliente(p.getRazonSocialCliente())
                .paidAt(p.getPaidAt())
                .detalles(detalles)
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }

    public ProductoResponse toProductoResponse(Producto p) {
        return ProductoResponse.builder()
                .id(p.getId())
                .nombre(p.getNombre())
                .descripcion(p.getDescripcion())
                .precio(p.getPrecio())
                .costo(p.getCosto())
                .imagenUrl(p.getImagenUrl())
                .disponible(p.getDisponible())
                .stockPorciones(p.getStockPorciones())
                .estacion(p.getEstacion())
                .tiempoPreparacion(p.getTiempoPreparacion())
                .ordenDisplay(p.getOrdenDisplay())
                .alergenos(p.getAlergenos())
                .categoriaId(p.getCategoria() != null ? p.getCategoria().getId() : null)
                .categoriaNombre(p.getCategoria() != null ? p.getCategoria().getNombre() : null)
                .restauranteId(p.getRestaurante() != null ? p.getRestaurante().getId() : null)
                .createdAt(p.getCreatedAt())
                .build();
    }

    public CategoriaResponse toCategoriaResponse(Categoria c) {
        return CategoriaResponse.builder()
                .id(c.getId())
                .nombre(c.getNombre())
                .descripcion(c.getDescripcion())
                .imagenUrl(c.getImagenUrl())
                .activa(c.getActiva())
                .ordenDisplay(c.getOrdenDisplay())
                .restauranteId(c.getRestaurante() != null ? c.getRestaurante().getId() : null)
                .cantidadProductos(c.getCantidadProductos())
                .build();
    }

    public MesaResponse toMesaResponse(Mesa m) {
        return MesaResponse.builder()
                .id(m.getId())
                .numero(m.getNumero())
                .descripcion(m.getDescripcion())
                .capacidad(m.getCapacidad())
                .disponible(m.getDisponible())
                .qrUrl("/api/mesas/" + m.getId() + "/qr")
                .restauranteId(m.getRestaurante() != null ? m.getRestaurante().getId() : null)
                .restauranteNombre(m.getRestaurante() != null ? m.getRestaurante().getNombre() : null)
                .build();
    }

    public ComprobanteResponse toComprobanteResponse(Comprobante c) {
        return ComprobanteResponse.builder()
                .id(c.getId())
                .numeroComprobante(c.getNumeroComprobante())
                .pedidoId(c.getPedido().getId())
                .numeroPedido(c.getPedido().getNumeroPedido())
                .subtotal(c.getSubtotal())
                .impuesto(c.getIgv())
                .total(c.getTotal())
                .metodoPago(c.getMetodoPago())
                .estadoPedido(c.getEstadoPedido())
                .createdAt(c.getCreatedAt())
                .build();
    }
}
