package com.mishiko.infrastructure.adapter.out.persistence.mapper;

import com.mishiko.domain.model.*;
import com.mishiko.infrastructure.adapter.out.persistence.entity.*;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
public class PersistenceMapper {

    public Restaurante toDomain(RestauranteEntity e) {
        if (e == null) return null;
        return Restaurante.builder()
                .id(e.getId())
                .nombre(e.getNombre())
                .descripcion(e.getDescripcion())
                .direccion(e.getDireccion())
                .telefono(e.getTelefono())
                .email(e.getEmail())
                .logoUrl(e.getLogoUrl())
                .activo(e.getActivo())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    public Rol toDomain(RolEntity e) {
        if (e == null) return null;
        return Rol.builder()
                .id(e.getId())
                .nombre(e.getNombre())
                .descripcion(e.getDescripcion())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    public Usuario toDomain(UsuarioEntity e) {
        if (e == null) return null;
        return Usuario.builder()
                .id(e.getId())
                .nombre(e.getNombre())
                .apellido(e.getApellido())
                .email(e.getEmail())
                .password(e.getPassword())
                .telefono(e.getTelefono())
                .fotoUrl(e.getFotoUrl())
                .activo(e.getActivo())
                .rol(toDomain(e.getRol()))
                .restaurante(e.getRestaurante() != null ? toDomain(e.getRestaurante()) : null)
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    public Categoria toDomain(CategoriaEntity e, long cantidadProductos) {
        if (e == null) return null;
        return Categoria.builder()
                .id(e.getId())
                .nombre(e.getNombre())
                .descripcion(e.getDescripcion())
                .imagenUrl(e.getImagenUrl())
                .activa(e.getActiva())
                .ordenDisplay(e.getOrdenDisplay())
                .restaurante(toDomain(e.getRestaurante()))
                .cantidadProductos(cantidadProductos)
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    public Producto toDomain(ProductoEntity e) {
        if (e == null) return null;
        return Producto.builder()
                .id(e.getId())
                .nombre(e.getNombre())
                .descripcion(e.getDescripcion())
                .precio(e.getPrecio())
                .costo(e.getCosto())
                .imagenUrl(e.getImagenUrl())
                .disponible(e.getDisponible())
                .stockPorciones(e.getStockPorciones())
                .estacion(e.getEstacion())
                .tiempoPreparacion(e.getTiempoPreparacion())
                .ordenDisplay(e.getOrdenDisplay())
                .alergenos(e.getAlergenos())
                .categoria(e.getCategoria() != null ? Categoria.builder()
                        .id(e.getCategoria().getId())
                        .nombre(e.getCategoria().getNombre())
                        .activa(e.getCategoria().getActiva())
                        .ordenDisplay(e.getCategoria().getOrdenDisplay())
                        .build() : null)
                .restaurante(toDomain(e.getRestaurante()))
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    public Mesa toDomain(MesaEntity e) {
        if (e == null) return null;
        return Mesa.builder()
                .id(e.getId())
                .numero(e.getNumero())
                .descripcion(e.getDescripcion())
                .capacidad(e.getCapacidad())
                .disponible(e.getDisponible())
                .codigoQr(e.getCodigoQr())
                .restaurante(toDomain(e.getRestaurante()))
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    public DetallePedido toDomain(DetallePedidoEntity e) {
        if (e == null) return null;
        return DetallePedido.builder()
                .id(e.getId())
                .cantidad(e.getCantidad())
                .precioUnitario(e.getPrecioUnitario())
                .subtotal(e.getSubtotal())
                .observaciones(e.getObservaciones())
                .producto(toDomain(e.getProducto()))
                .createdAt(e.getCreatedAt())
                .build();
    }

    public EstadoPedido toDomain(EstadoPedidoEntity e) {
        if (e == null) return null;
        return EstadoPedido.builder()
                .id(e.getId())
                .estadoAnterior(e.getEstadoAnterior())
                .estadoNuevo(e.getEstadoNuevo())
                .observacion(e.getObservacion())
                .usuario(e.getUsuario() != null ? toDomain(e.getUsuario()) : null)
                .createdAt(e.getCreatedAt())
                .build();
    }

    public Pedido toDomain(PedidoEntity e) {
        if (e == null) return null;
        List<DetallePedido> detalles = e.getDetalles().stream()
                .map(this::toDomain)
                .collect(Collectors.toList());
        List<EstadoPedido> historial = e.getHistorialEstados().stream()
                .map(this::toDomain)
                .collect(Collectors.toList());

        return Pedido.builder()
                .id(e.getId())
                .numeroPedido(e.getNumeroPedido())
                .solicitudId(e.getSolicitudId())
                .estado(e.getEstado())
                .nombreCliente(e.getNombreCliente())
                .observaciones(e.getObservaciones())
                .total(e.getTotal())
                .subtotal(e.getSubtotal())
                .igv(e.getIgv())
                .pagado(Boolean.TRUE.equals(e.getPagado()))
                .pagoSolicitado(Boolean.TRUE.equals(e.getPagoSolicitado()))
                .metodoPago(e.getMetodoPago())
                .propina(e.getPropina())
                .tipoComprobante(e.getTipoComprobante())
                .documentoCliente(e.getDocumentoCliente())
                .razonSocialCliente(e.getRazonSocialCliente())
                .paidAt(e.getPaidAt())
                .mesa(e.getMesa() != null ? toDomain(e.getMesa()) : null)
                .restaurante(e.getRestaurante() != null ? toDomain(e.getRestaurante()) : null)
                .usuario(e.getUsuario() != null ? toDomain(e.getUsuario()) : null)
                .detalles(detalles)
                .historialEstados(historial)
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    public Comprobante toDomain(ComprobanteEntity e) {
        if (e == null) return null;
        Pedido pedido = e.getPedido() != null ? Pedido.builder()
                .id(e.getPedido().getId())
                .numeroPedido(e.getPedido().getNumeroPedido())
                .subtotal(e.getPedido().getSubtotal())
                .igv(e.getPedido().getIgv())
                .total(e.getPedido().getTotal())
                .estado(e.getPedido().getEstado())
                .build() : null;
        return Comprobante.builder()
                .id(e.getId())
                .numeroComprobante(e.getNumeroComprobante())
                .tipoComprobante(e.getTipoComprobante())
                .subtotal(e.getSubtotal())
                .igv(e.getIgv())
                .total(e.getTotal())
                .metodoPago(e.getMetodoPago())
                .estadoPedido(e.getEstadoPedido())
                .pdfUrl(e.getPdfUrl())
                .nombreCliente(e.getNombreCliente())
                .pedido(pedido)
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    public PreferenciasMascota toDomain(PreferenciasMascotaEntity e) {
        if (e == null) return null;
        return PreferenciasMascota.builder()
                .id(e.getId())
                .nombreMascota(e.getNombreMascota())
                .colorPelaje(e.getColorPelaje())
                .vozSeleccionada(e.getVozSeleccionada())
                .volumen(e.getVolumen())
                .vozActiva(e.getVozActiva())
                .mostrarMascota(e.getMostrarMascota())
                .usuario(toDomain(e.getUsuario()))
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }
}
