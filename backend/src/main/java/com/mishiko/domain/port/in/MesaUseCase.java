package com.mishiko.domain.port.in;

import com.mishiko.domain.model.Mesa;

import java.util.List;
import java.util.Map;

public interface MesaUseCase {

    List<Mesa> getMesasByRestaurante(Long restauranteId);

    Mesa getMesaById(Long id);

    Mesa crearMesa(Map<String, Object> body);

    Mesa actualizarMesa(Long id, Map<String, Object> body);

    Mesa toggleDisponibilidad(Long id);

    void eliminarMesa(Long id);

    byte[] generarQrMesa(Long id, String baseContextUrl);
}
