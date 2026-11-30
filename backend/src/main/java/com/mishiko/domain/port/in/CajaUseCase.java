package com.mishiko.domain.port.in;

import com.mishiko.domain.model.Pedido;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public interface CajaUseCase {

    record CuentaMesaResult(
            Long mesaId,
            Integer mesaNumero,
            Long restauranteId,
            List<Pedido> pedidos,
            BigDecimal subtotalConsumo,
            BigDecimal igvConsumo,
            BigDecimal totalConsumo,
            BigDecimal propinaSugerida,
            boolean pagoSolicitado,
            String metodoPagoSolicitado
    ) {}

    record SolicitarPagoCommand(
            Integer mesaNumero,
            Long restauranteId,
            String metodoPago,
            BigDecimal propina,
            String tipoComprobante,
            String documentoCliente,
            String razonSocialCliente
    ) {}

    record PagarMesaCommand(
            Integer mesaNumero,
            Long restauranteId,
            String metodoPago,
            BigDecimal montoRecibido,
            BigDecimal propina,
            String tipoComprobante,
            String documentoCliente,
            String razonSocialCliente
    ) {}

    record ResumenPagoResult(
            Integer mesaNumero,
            int pedidosCerrados,
            BigDecimal subtotal,
            BigDecimal igv,
            BigDecimal propina,
            BigDecimal totalCobrado,
            BigDecimal montoRecibido,
            BigDecimal vuelto,
            String metodoPago,
            String tipoComprobante,
            LocalDateTime paidAt
    ) {}

    record ArqueoCajaResult(
            BigDecimal totalVentas,
            BigDecimal costoEstimado,
            BigDecimal margenBruto,
            BigDecimal totalPropinas,
            Map<String, BigDecimal> porMetodoPago,
            int pedidosPagadosCount,
            int pedidosAbiertosCount,
            List<CuentaMesaResult> cuentasAbiertasMesas
    ) {}

    CuentaMesaResult getCuentaAbiertaMesa(Integer mesaNumero, Long restauranteId);

    CuentaMesaResult solicitarPagoMesa(SolicitarPagoCommand command);

    ResumenPagoResult registrarPagoMesa(PagarMesaCommand command);

    ArqueoCajaResult getResumenCaja(Long restauranteId);

    void llamarMozo(Integer mesaNumero, Long restauranteId, String motivo);
}
