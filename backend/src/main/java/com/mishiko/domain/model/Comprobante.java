package com.mishiko.domain.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Comprobante {
    private Long id;
    private String numeroComprobante;
    @Builder.Default
    private String tipoComprobante = "TICKET";
    private BigDecimal subtotal;
    private BigDecimal igv;
    private BigDecimal total;
    private String metodoPago;
    private String estadoPedido;
    private String pdfUrl;
    private String nombreCliente;
    private Pedido pedido;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
