package com.mishiko.domain.port.in;

import com.mishiko.domain.model.PreferenciasMascota;

import java.util.Map;

public interface MascotaUseCase {

    PreferenciasMascota getPreferencias(String emailUsuario);

    boolean guardarPreferencias(String emailUsuario, Map<String, Object> body);
}
