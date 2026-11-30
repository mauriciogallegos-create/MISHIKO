package com.mishiko.domain.model;

import com.mishiko.domain.exception.ReglaNegocioException;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Pedido {

    private static final BigDecimal TASA_IGV = new BigDecimal("0.18");

    private Long id;
    private String numeroPedido;
    private String solicitudId;

    @Builder.Default
    private EstadoPedidoEnum estado = EstadoPedidoEnum.PENDIENTE;

    private String nombreCliente;
    private String observaciones;

    @Builder.Default
    private BigDecimal total = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal igv = BigDecimal.ZERO;

    @Builder.Default
    private Boolean pagado = false;

    @Builder.Default
    private Boolean pagoSolicitado = false;

    private String metodoPago;

    @Builder.Default
    private BigDecimal propina = BigDecimal.ZERO;

    private String tipoComprobante;
    private String documentoCliente;
    private String razonSocialCliente;
    private LocalDateTime paidAt;

    private Mesa mesa;
    private Restaurante restaurante;
    private Usuario usuario;

    @Builder.Default
    private List<DetallePedido> detalles = new ArrayList<>();

    @Builder.Default
    private List<EstadoPedido> historialEstados = new ArrayList<>();

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public void calcularTotales() {
        BigDecimal suma = detalles.stream()
                .map(DetallePedido::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        this.subtotal = suma.setScale(2, RoundingMode.HALF_UP);
        this.igv = this.subtotal.multiply(TASA_IGV).setScale(2, RoundingMode.HALF_UP);
        this.total = this.subtotal.add(this.igv).setScale(2, RoundingMode.HALF_UP);
    }

    public void asignarNumeroPedidoDesdeId() {
        if (this.id != null) {
            this.numeroPedido = "PED-" + Long.toUnsignedString(this.id, 36).toUpperCase(Locale.ROOT);
        }
    }

    public boolean cambiarEstado(EstadoPedidoEnum nuevoEstado, String observacion, Usuario usuario) {
        if (this.estado == nuevoEstado) {
            return false;
        }
        if (!this.estado.permiteTransicionA(nuevoEstado)) {
            throw new ReglaNegocioException("El pedido no puede pasar de " + this.estado + " a " + nuevoEstado);
        }
        EstadoPedidoEnum estadoAnterior = this.estado;
        this.estado = nuevoEstado;
        this.historialEstados.add(EstadoPedido.builder()
                .estadoAnterior(estadoAnterior)
                .estadoNuevo(nuevoEstado)
                .observacion(observacion)
                .usuario(usuario)
                .build());
        return true;
    }

    public void solicitarPago(String metodoPago, BigDecimal propina, String tipoComprobante,
                              String documentoCliente, String razonSocialCliente) {
        this.pagoSolicitado = true;
        this.metodoPago = metodoPago;
        this.propina = propina != null ? propina.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
        this.tipoComprobante = tipoComprobante != null ? tipoComprobante : "PRECUENTA";
        this.documentoCliente = documentoCliente;
        this.razonSocialCliente = razonSocialCliente;
    }

    public void marcarPagado(String metodoPago, BigDecimal propina, String tipoComprobante,
                             String documentoCliente, String razonSocialCliente, LocalDateTime fechaPago) {
        this.pagado = true;
        this.pagoSolicitado = false;
        this.metodoPago = metodoPago;
        this.propina = propina != null ? propina.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
        this.tipoComprobante = tipoComprobante != null ? tipoComprobante : "BOLETA";
        this.documentoCliente = documentoCliente;
        this.razonSocialCliente = razonSocialCliente;
        this.paidAt = fechaPago != null ? fechaPago : LocalDateTime.now();
    }
}
