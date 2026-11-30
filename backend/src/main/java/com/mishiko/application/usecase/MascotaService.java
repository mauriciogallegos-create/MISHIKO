package com.mishiko.application.usecase;

import com.mishiko.domain.exception.RecursoNoEncontradoException;
import com.mishiko.domain.exception.ReglaNegocioException;
import com.mishiko.domain.model.PreferenciasMascota;
import com.mishiko.domain.model.Usuario;
import com.mishiko.domain.port.in.MascotaUseCase;
import com.mishiko.domain.port.out.PreferenciasMascotaRepositoryPort;
import com.mishiko.domain.port.out.TransactionPort;
import com.mishiko.domain.port.out.UsuarioRepositoryPort;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Objects;

public class MascotaService implements MascotaUseCase {

    private final PreferenciasMascotaRepositoryPort prefRepository;
    private final UsuarioRepositoryPort usuarioRepository;
    private final TransactionPort transactionPort;

    public MascotaService(
            PreferenciasMascotaRepositoryPort prefRepository,
            UsuarioRepositoryPort usuarioRepository,
            TransactionPort transactionPort) {
        this.prefRepository = prefRepository;
        this.usuarioRepository = usuarioRepository;
        this.transactionPort = transactionPort;
    }

    @Override
    public PreferenciasMascota getPreferencias(String emailUsuario) {
        if (emailUsuario == null) {
            return crearPorDefecto(null);
        }
        return transactionPort.executeReadOnly(() -> {
            Usuario usuario = usuarioRepository.findByEmail(emailUsuario)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado: " + emailUsuario));
            return prefRepository.findByUsuarioId(usuario.getId())
                    .orElseGet(() -> crearPorDefecto(usuario));
        });
    }

    @Override
    public boolean guardarPreferencias(String emailUsuario, Map<String, Object> body) {
        if (emailUsuario == null) {
            return false;
        }
        return transactionPort.execute(() -> {
            Usuario usuario = usuarioRepository.findByEmail(emailUsuario)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado: " + emailUsuario));

            PreferenciasMascota prefs = prefRepository.findByUsuarioId(usuario.getId())
                    .orElse(PreferenciasMascota.builder().usuario(usuario).build());

            if (body.containsKey("nombreMascota")) {
                prefs.setNombreMascota(body.get("nombreMascota").toString());
            }
            if (body.containsKey("colorPelaje")) {
                prefs.setColorPelaje(body.get("colorPelaje").toString());
            }
            if (body.containsKey("vozActiva")) {
                prefs.setVozActiva(Boolean.parseBoolean(body.get("vozActiva").toString()));
            }
            if (body.containsKey("volumen")) {
                prefs.setVolumen(new BigDecimal(body.get("volumen").toString()));
            }
            if (body.containsKey("mostrarMascota")) {
                prefs.setMostrarMascota(Boolean.parseBoolean(body.get("mostrarMascota").toString()));
            }
            if (body.containsKey("vozSeleccionada")) {
                String voz = Objects.toString(body.get("vozSeleccionada"), "").trim();
                if (voz.length() > 100) {
                    throw new ReglaNegocioException("La voz seleccionada no puede superar 100 caracteres");
                }
                prefs.setVozSeleccionada(voz.isEmpty() ? null : voz);
            }

            prefRepository.save(prefs);
            return true;
        });
    }

    private PreferenciasMascota crearPorDefecto(Usuario usuario) {
        return PreferenciasMascota.builder()
                .usuario(usuario)
                .nombreMascota("Michi")
                .colorPelaje("naranja")
                .vozActiva(true)
                .vozSeleccionada("")
                .volumen(new BigDecimal("0.9"))
                .mostrarMascota(true)
                .build();
    }
}
