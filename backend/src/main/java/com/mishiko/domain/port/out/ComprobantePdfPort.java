package com.mishiko.domain.port.out;

import com.mishiko.domain.model.Comprobante;
import com.mishiko.domain.model.Pedido;

public interface ComprobantePdfPort {
    byte[] generarPdf(Comprobante comprobante, Pedido pedido);
}
