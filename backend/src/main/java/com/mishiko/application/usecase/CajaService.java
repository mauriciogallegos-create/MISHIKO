package com.mishiko.application.usecase;

import com.mishiko.domain.exception.RecursoNoEncontradoException;
import com.mishiko.domain.exception.ReglaNegocioException;
import com.mishiko.domain.model.DetallePedido;
import com.mishiko.domain.model.EstadoPedidoEnum;
import com.mishiko.domain.model.Mesa;
import com.mishiko.domain.model.Pedido;
import com.mishiko.domain.port.in.CajaUseCase;
import com.mishiko.domain.port.out.EventStreamPort;
import com.mishiko.domain.port.out.MesaRepositoryPort;
import com.mishiko.domain.port.out.PedidoRepositoryPort;
import com.mishiko.domain.port.out.TransactionPort;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

public class CajaService implements CajaUseCase {

    private static final BigDecimal DEFAULT_COST_RATIO = new BigDecimal("0.35");

    private final PedidoRepositoryPort pedidoRepository;
    private final MesaRepositoryPort mesaRepository;
    private final EventStreamPort eventStream;
    private final TransactionPort transactionPort;

    public CajaService(
            PedidoRepositoryPort pedidoRepository,
            MesaRepositoryPort mesaRepository,
            EventStreamPort eventStream,
            TransactionPort transactionPort) {
        this.pedidoRepository = pedidoRepository;
        this.mesaRepository = mesaRepository;
        this.eventStream = eventStream != null ? eventStream : (t, p) -> {};
        this.transactionPort = transactionPort;
    }

    @Override
    public CuentaMesaResult getCuentaAbiertaMesa(Integer mesaNumero, Long restauranteId) {
        return transactionPort.executeReadOnly(() -> {
            Mesa mesa = findMesaByNumero(mesaNumero, restauranteId);
            List<Pedido> abiertos = getAbiertosDeMesa(mesa.getId());
            return buildCuentaResult(mesa, abiertos);
        });
    }

    @Override
    public CuentaMesaResult solicitarPagoMesa(SolicitarPagoCommand command) {
        CuentaMesaResult result = transactionPort.execute(() -> {
            Mesa mesa = findMesaByNumero(command.mesaNumero(), command.restauranteId());
            List<Pedido> abiertos = getAbiertosDeMesa(mesa.getId());
            if (abiertos.isEmpty()) {
                throw new ReglaNegocioException("La Mesa #" + command.mesaNumero() + " no tiene consumos abiertos por cobrar.");
            }
            String metodo = normalizarMetodo(command.metodoPago());
            for (int i = 0; i < abiertos.size(); i++) {
                Pedido p = abiertos.get(i);
                BigDecimal prop = (i == 0) ? command.propina() : BigDecimal.ZERO;
                p.solicitarPago(metodo, prop, command.tipoComprobante(), command.documentoCliente(), command.razonSocialCliente());
                pedidoRepository.save(p);
            }
            return buildCuentaResult(mesa, getAbiertosDeMesa(mesa.getId()));
        });

        eventStream.publish("PAYMENT_REQUESTED", Map.of(
                "mesaNumero", result.mesaNumero(),
                "totalConsumo", result.totalConsumo(),
                "metodoPago", result.metodoPagoSolicitado() != null ? result.metodoPagoSolicitado() : "YAPE",
                "timestamp", LocalDateTime.now().toString()
        ));
        return result;
    }

    @Override
    public ResumenPagoResult registrarPagoMesa(PagarMesaCommand command) {
        ResumenPagoResult resumen = transactionPort.execute(() -> {
            Mesa mesa = findMesaByNumero(command.mesaNumero(), command.restauranteId());
            List<Pedido> abiertos = getAbiertosDeMesa(mesa.getId());
            if (abiertos.isEmpty()) {
                throw new ReglaNegocioException("No hay pedidos abiertos para cobrar en Mesa #" + command.mesaNumero());
            }

            BigDecimal subtotal = abiertos.stream().map(Pedido::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
            BigDecimal igv = abiertos.stream().map(Pedido::getIgv).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
            BigDecimal consumoTotal = abiertos.stream().map(Pedido::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
            BigDecimal propina = command.propina() != null && command.propina().compareTo(BigDecimal.ZERO) > 0
                    ? command.propina().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal totalCobrado = consumoTotal.add(propina).setScale(2, RoundingMode.HALF_UP);

            String metodo = normalizarMetodo(command.metodoPago());
            BigDecimal recibido = command.montoRecibido() != null
                    ? command.montoRecibido().setScale(2, RoundingMode.HALF_UP)
                    : totalCobrado;

            if ("EFECTIVO".equals(metodo) && recibido.compareTo(totalCobrado) < 0) {
                throw new ReglaNegocioException("El efectivo recibido (S/ " + recibido + ") es menor al total a cobrar (S/ " + totalCobrado + ").");
            }
            BigDecimal vuelto = "EFECTIVO".equals(metodo)
                    ? recibido.subtract(totalCobrado).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            LocalDateTime now = LocalDateTime.now();
            String tipoComp = command.tipoComprobante() != null && !command.tipoComprobante().isBlank()
                    ? command.tipoComprobante().trim().toUpperCase(Locale.ROOT)
                    : "BOLETA";

            for (int i = 0; i < abiertos.size(); i++) {
                Pedido p = abiertos.get(i);
                BigDecimal prop = (i == 0) ? propina : BigDecimal.ZERO;
                p.marcarPagado(metodo, prop, tipoComp, command.documentoCliente(), command.razonSocialCliente(), now);
                pedidoRepository.save(p);
            }

            return new ResumenPagoResult(
                    mesa.getNumero(),
                    abiertos.size(),
                    subtotal,
                    igv,
                    propina,
                    totalCobrado,
                    recibido,
                    vuelto,
                    metodo,
                    tipoComp,
                    now
            );
        });

        eventStream.publish("TABLE_PAID", Map.of(
                "mesaNumero", resumen.mesaNumero(),
                "totalCobrado", resumen.totalCobrado(),
                "metodoPago", resumen.metodoPago(),
                "timestamp", resumen.paidAt().toString()
        ));
        return resumen;
    }

    @Override
    public ArqueoCajaResult getResumenCaja(Long restauranteId) {
        return transactionPort.executeReadOnly(() -> {
            List<Pedido> todos = pedidoRepository.findByRestauranteIdOrderByCreatedAtDesc(restauranteId)
                    .stream()
                    .filter(p -> p.getEstado() != EstadoPedidoEnum.CANCELADO)
                    .toList();

            List<Pedido> pagados = todos.stream().filter(p -> Boolean.TRUE.equals(p.getPagado())).toList();
            List<Pedido> abiertos = todos.stream().filter(p -> !Boolean.TRUE.equals(p.getPagado())).toList();

            BigDecimal totalVentas = pagados.stream()
                    .map(Pedido::getTotal)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal totalPropinas = pagados.stream()
                    .map(p -> p.getPropina() != null ? p.getPropina() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal costoEstimado = pagados.stream()
                    .flatMap(p -> p.getDetalles().stream())
                    .map(this::calcularCostoDetalle)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal margenBruto = totalVentas.subtract(costoEstimado).setScale(2, RoundingMode.HALF_UP);

            Map<String, BigDecimal> porMetodo = new LinkedHashMap<>();
            for (String m : List.of("YAPE", "PLIN", "TARJETA", "EFECTIVO")) {
                porMetodo.put(m, BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            }
            for (Pedido p : pagados) {
                String m = normalizarMetodo(p.getMetodoPago());
                BigDecimal prop = p.getPropina() != null ? p.getPropina() : BigDecimal.ZERO;
                BigDecimal monto = p.getTotal().add(prop);
                porMetodo.merge(m, monto, BigDecimal::add);
            }

            List<Mesa> mesas = mesaRepository.findByRestauranteIdOrderByNumeroAsc(restauranteId);
            Map<Long, List<Pedido>> abiertosPorMesa = abiertos.stream()
                    .filter(p -> p.getMesa() != null)
                    .collect(Collectors.groupingBy(p -> p.getMesa().getId()));

            List<CuentaMesaResult> cuentasAbiertas = mesas.stream()
                    .filter(m -> abiertosPorMesa.containsKey(m.getId()))
                    .map(m -> buildCuentaResult(m, abiertosPorMesa.get(m.getId())))
                    .toList();

            return new ArqueoCajaResult(
                    totalVentas,
                    costoEstimado,
                    margenBruto,
                    totalPropinas,
                    porMetodo,
                    pagados.size(),
                    abiertos.size(),
                    cuentasAbiertas
            );
        });
    }

    @Override
    public void llamarMozo(Integer mesaNumero, Long restauranteId, String motivo) {
        eventStream.publish("CALL_WAITER", Map.of(
                "mesaNumero", mesaNumero != null ? mesaNumero : 4,
                "restauranteId", restauranteId != null ? restauranteId : 1L,
                "motivo", motivo != null && !motivo.isBlank() ? motivo : "Asistencia en mesa",
                "timestamp", LocalDateTime.now().toString()
        ));
    }

    private Mesa findMesaByNumero(Integer mesaNumero, Long restauranteId) {
        Long restId = restauranteId != null ? restauranteId : 1L;
        return mesaRepository.findByRestauranteIdOrderByNumeroAsc(restId).stream()
                .filter(m -> m.getNumero().equals(mesaNumero))
                .findFirst()
                .orElseThrow(() -> new RecursoNoEncontradoException("Mesa #" + mesaNumero + " no encontrada"));
    }

    private List<Pedido> getAbiertosDeMesa(Long mesaId) {
        return pedidoRepository.findByMesaIdAndPagadoFalseOrderByCreatedAtDesc(mesaId)
                .stream()
                .filter(p -> p.getEstado() != EstadoPedidoEnum.CANCELADO)
                .toList();
    }

    private CuentaMesaResult buildCuentaResult(Mesa mesa, List<Pedido> abiertos) {
        BigDecimal subtotal = abiertos.stream().map(Pedido::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal igv = abiertos.stream().map(Pedido::getIgv).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = abiertos.stream().map(Pedido::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal propinaSugerida = total.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP);
        boolean pagoSolicitado = abiertos.stream().anyMatch(p -> Boolean.TRUE.equals(p.getPagoSolicitado()));
        String metodoSolicitado = abiertos.stream()
                .map(Pedido::getMetodoPago)
                .filter(m -> m != null && !m.isBlank())
                .findFirst()
                .orElse(null);

        return new CuentaMesaResult(
                mesa.getId(),
                mesa.getNumero(),
                mesa.getRestaurante() != null ? mesa.getRestaurante().getId() : 1L,
                abiertos,
                subtotal,
                igv,
                total,
                propinaSugerida,
                pagoSolicitado,
                metodoSolicitado
        );
    }

    private BigDecimal calcularCostoDetalle(DetallePedido detalle) {
        BigDecimal unitCost = detalle.getProducto() != null && detalle.getProducto().getCosto() != null
                ? detalle.getProducto().getCosto()
                : detalle.getPrecioUnitario().multiply(DEFAULT_COST_RATIO);
        return unitCost.multiply(BigDecimal.valueOf(detalle.getCantidad()));
    }

    private String normalizarMetodo(String raw) {
        if (raw == null || raw.isBlank()) return "YAPE";
        return raw.trim().toUpperCase(Locale.ROOT);
    }
}
