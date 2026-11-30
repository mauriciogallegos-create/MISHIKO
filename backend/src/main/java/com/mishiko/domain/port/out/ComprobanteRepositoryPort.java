package com.mishiko.domain.port.out;

import com.mishiko.domain.model.Comprobante;

import java.util.Optional;

public interface ComprobanteRepositoryPort {
    Comprobante save(Comprobante comprobante);
    Optional<Comprobante> findByPedidoId(Long pedidoId);
    Long findMaxNumeroComprobante();
}
