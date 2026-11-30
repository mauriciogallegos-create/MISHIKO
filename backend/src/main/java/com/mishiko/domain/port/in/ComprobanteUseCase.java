package com.mishiko.domain.port.in;

import com.mishiko.domain.model.Comprobante;

public interface ComprobanteUseCase {

    Comprobante getComprobante(Long pedidoId);

    byte[] generarPdf(Long pedidoId);
}
