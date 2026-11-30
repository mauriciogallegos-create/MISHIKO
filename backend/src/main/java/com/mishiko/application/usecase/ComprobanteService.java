package com.mishiko.application.usecase;

import com.mishiko.domain.exception.RecursoNoEncontradoException;
import com.mishiko.domain.model.Comprobante;
import com.mishiko.domain.model.Pedido;
import com.mishiko.domain.port.in.ComprobanteUseCase;
import com.mishiko.domain.port.out.ComprobantePdfPort;
import com.mishiko.domain.port.out.ComprobanteRepositoryPort;
import com.mishiko.domain.port.out.PedidoRepositoryPort;
import com.mishiko.domain.port.out.TransactionPort;

public class ComprobanteService implements ComprobanteUseCase {

    private final PedidoRepositoryPort pedidoRepository;
    private final ComprobanteRepositoryPort comprobanteRepository;
    private final ComprobantePdfPort comprobantePdfPort;
    private final TransactionPort transactionPort;

    public ComprobanteService(
            PedidoRepositoryPort pedidoRepository,
            ComprobanteRepositoryPort comprobanteRepository,
            ComprobantePdfPort comprobantePdfPort,
            TransactionPort transactionPort) {
        this.pedidoRepository = pedidoRepository;
        this.comprobanteRepository = comprobanteRepository;
        this.comprobantePdfPort = comprobantePdfPort;
        this.transactionPort = transactionPort;
    }

    @Override
    public Comprobante getComprobante(Long pedidoId) {
        return transactionPort.execute(() -> obtenerOCrearComprobante(pedidoId));
    }

    @Override
    public byte[] generarPdf(Long pedidoId) {
        return transactionPort.execute(() -> {
            Comprobante comp = obtenerOCrearComprobante(pedidoId);
            Pedido pedido = pedidoRepository.findById(pedidoId)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Pedido", pedidoId));
            return comprobantePdfPort.generarPdf(comp, pedido);
        });
    }

    private Comprobante obtenerOCrearComprobante(Long pedidoId) {
        return comprobanteRepository.findByPedidoId(pedidoId)
                .orElseGet(() -> crearComprobante(pedidoId));
    }

    private Comprobante crearComprobante(Long pedidoId) {
        Pedido pedido = pedidoRepository.findById(pedidoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Pedido", pedidoId));

        Long maxNum = comprobanteRepository.findMaxNumeroComprobante();
        long siguiente = (maxNum != null ? maxNum : 0L) + 1;
        String numeroComp = String.format("COMP%06d", siguiente);

        Comprobante comp = Comprobante.builder()
                .pedido(pedido)
                .numeroComprobante(numeroComp)
                .subtotal(pedido.getSubtotal())
                .igv(pedido.getIgv())
                .total(pedido.getTotal())
                .estadoPedido(pedido.getEstado().name())
                .build();

        return comprobanteRepository.save(comp);
    }
}
