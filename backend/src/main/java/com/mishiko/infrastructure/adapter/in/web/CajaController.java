package com.mishiko.infrastructure.adapter.in.web;

import com.mishiko.domain.port.in.CajaUseCase;
import com.mishiko.infrastructure.adapter.in.web.dto.PedidoResponse;
import com.mishiko.infrastructure.adapter.in.web.mapper.WebDtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class CajaController {

    private final CajaUseCase cajaUseCase;
    private final WebDtoMapper mapper;

    public record SolicitarPagoBody(
            String metodoPago,
            BigDecimal propina,
            String tipoComprobante,
            String documentoCliente,
            String razonSocialCliente,
            Long restauranteId
    ) {}

    public record RegistrarPagoBody(
            String metodoPago,
            BigDecimal montoRecibido,
            BigDecimal propina,
            String tipoComprobante,
            String documentoCliente,
            String razonSocialCliente,
            Long restauranteId
    ) {}

    public record CuentaMesaDto(
            Long mesaId,
            Integer mesaNumero,
            Long restauranteId,
            List<PedidoResponse> pedidos,
            BigDecimal subtotalConsumo,
            BigDecimal igvConsumo,
            BigDecimal totalConsumo,
            BigDecimal propinaSugerida,
            boolean pagoSolicitado,
            String metodoPagoSolicitado
    ) {}

    public record ArqueoCajaDto(
            BigDecimal totalVentas,
            BigDecimal costoEstimado,
            BigDecimal margenBruto,
            BigDecimal totalPropinas,
            Map<String, BigDecimal> porMetodoPago,
            int pedidosPagadosCount,
            int pedidosAbiertosCount,
            List<CuentaMesaDto> cuentasAbiertasMesas
    ) {}

    @GetMapping("/caja/cuenta/mesa/{mesaNumero}")
    public ResponseEntity<CuentaMesaDto> getCuentaAbiertaMesa(
            @PathVariable Integer mesaNumero,
            @RequestParam(defaultValue = "1") Long restauranteId) {
        return ResponseEntity.ok(toDto(cajaUseCase.getCuentaAbiertaMesa(mesaNumero, restauranteId)));
    }

    @PostMapping("/caja/mesa/{mesaNumero}/solicitar-pago")
    public ResponseEntity<CuentaMesaDto> solicitarPagoMesa(
            @PathVariable Integer mesaNumero,
            @RequestBody(required = false) SolicitarPagoBody body) {
        SolicitarPagoBody req = body != null ? body : new SolicitarPagoBody("YAPE", BigDecimal.ZERO, "BOLETA", null, null, 1L);
        var res = cajaUseCase.solicitarPagoMesa(new CajaUseCase.SolicitarPagoCommand(
                mesaNumero,
                req.restauranteId() != null ? req.restauranteId() : 1L,
                req.metodoPago(),
                req.propina(),
                req.tipoComprobante(),
                req.documentoCliente(),
                req.razonSocialCliente()
        ));
        return ResponseEntity.ok(toDto(res));
    }

    @PostMapping("/caja/mesa/{mesaNumero}/pagar")
    public ResponseEntity<CajaUseCase.ResumenPagoResult> registrarPagoMesa(
            @PathVariable Integer mesaNumero,
            @RequestBody RegistrarPagoBody body) {
        var res = cajaUseCase.registrarPagoMesa(new CajaUseCase.PagarMesaCommand(
                mesaNumero,
                body.restauranteId() != null ? body.restauranteId() : 1L,
                body.metodoPago(),
                body.montoRecibido(),
                body.propina(),
                body.tipoComprobante(),
                body.documentoCliente(),
                body.razonSocialCliente()
        ));
        return ResponseEntity.ok(res);
    }

    @GetMapping("/admin/caja/resumen")
    public ResponseEntity<ArqueoCajaDto> getResumenCaja(@RequestParam(defaultValue = "1") Long restauranteId) {
        var res = cajaUseCase.getResumenCaja(restauranteId);
        return ResponseEntity.ok(new ArqueoCajaDto(
                res.totalVentas(),
                res.costoEstimado(),
                res.margenBruto(),
                res.totalPropinas(),
                res.porMetodoPago(),
                res.pedidosPagadosCount(),
                res.pedidosAbiertosCount(),
                res.cuentasAbiertasMesas().stream().map(this::toDto).toList()
        ));
    }

    private CuentaMesaDto toDto(CajaUseCase.CuentaMesaResult r) {
        return new CuentaMesaDto(
                r.mesaId(),
                r.mesaNumero(),
                r.restauranteId(),
                r.pedidos().stream().map(mapper::toPedidoResponse).toList(),
                r.subtotalConsumo(),
                r.igvConsumo(),
                r.totalConsumo(),
                r.propinaSugerida(),
                r.pagoSolicitado(),
                r.metodoPagoSolicitado()
        );
    }
}
