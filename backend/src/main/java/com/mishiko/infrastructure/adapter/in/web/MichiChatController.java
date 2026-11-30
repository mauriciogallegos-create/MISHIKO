package com.mishiko.infrastructure.adapter.in.web;

import com.mishiko.domain.model.Producto;
import com.mishiko.domain.port.in.MichiChatUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/michi")
@RequiredArgsConstructor
public class MichiChatController {

    private final MichiChatUseCase michiChatUseCase;

    public record MichiChatRequest(String mensaje, Long restauranteId, String genero) {}

    public record MichiChatResponse(
            String intencion,
            String expresion,
            String mensajeMichi,
            String modelo,
            List<Map<String, Object>> productosSugeridos
    ) {}

    @PostMapping("/chat")
    public ResponseEntity<MichiChatResponse> procesarMensaje(@RequestBody MichiChatRequest request) {
        var result = michiChatUseCase.procesarMensaje(new MichiChatUseCase.MichiChatCommand(
                request.mensaje(),
                request.restauranteId(),
                request.genero()
        ));

        List<Map<String, Object>> sugeridos = result.productosSugeridos().stream()
                .map(this::mapProducto)
                .collect(Collectors.toList());

        return ResponseEntity.ok(new MichiChatResponse(
                result.intencion(),
                result.expresion(),
                result.mensajeMichi(),
                result.modelo(),
                sugeridos
        ));
    }

    private Map<String, Object> mapProducto(Producto p) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", p.getId());
        map.put("nombre", p.getNombre());
        map.put("precio", p.getPrecio());
        map.put("categoria", p.getCategoria() != null ? p.getCategoria().getNombre() : "");
        map.put("imagenUrl", p.getImagenUrl());
        return map;
    }
}
