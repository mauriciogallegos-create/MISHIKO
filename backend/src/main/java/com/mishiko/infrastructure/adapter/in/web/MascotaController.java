package com.mishiko.infrastructure.adapter.in.web;

import com.mishiko.domain.model.PreferenciasMascota;
import com.mishiko.domain.port.in.MascotaUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/mascota")
@RequiredArgsConstructor
public class MascotaController {

    private final MascotaUseCase mascotaUseCase;

    @GetMapping("/preferencias")
    public ResponseEntity<?> getPreferencias() {
        String email = obtenerEmailAutenticado();
        PreferenciasMascota prefs = mascotaUseCase.getPreferencias(email);
        return ResponseEntity.ok(Map.of(
                "nombreMascota", prefs.getNombreMascota(),
                "colorPelaje", prefs.getColorPelaje(),
                "vozActiva", prefs.getVozActiva(),
                "vozSeleccionada", Objects.toString(prefs.getVozSeleccionada(), ""),
                "volumen", prefs.getVolumen(),
                "mostrarMascota", prefs.getMostrarMascota()
        ));
    }

    @PutMapping("/preferencias")
    public ResponseEntity<?> guardarPreferencias(@RequestBody Map<String, Object> body) {
        String email = obtenerEmailAutenticado();
        boolean persistido = mascotaUseCase.guardarPreferencias(email, body);
        String mensaje = persistido
                ? "Preferencias guardadas correctamente"
                : "Preferencias aplicadas localmente";
        return ResponseEntity.ok(Map.of("mensaje", mensaje));
    }

    private String obtenerEmailAutenticado() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return null;
        }
        return auth.getName();
    }
}
