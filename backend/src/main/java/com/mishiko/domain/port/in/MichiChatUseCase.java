package com.mishiko.domain.port.in;

import com.mishiko.domain.model.Producto;

import java.util.List;

public interface MichiChatUseCase {

    record MichiChatCommand(String mensaje, Long restauranteId, String genero) {}

    record MichiChatResult(
            String intencion,
            String expresion,
            String mensajeMichi,
            String modelo,
            List<Producto> productosSugeridos
    ) {}

    MichiChatResult procesarMensaje(MichiChatCommand command);
}
