package com.mishiko.infrastructure.adapter.in.web;

import com.mishiko.domain.port.in.CajaUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class EventoController {

    private final SseSubscriptionGateway sseGateway;
    private final CajaUseCase cajaUseCase;

    @GetMapping(value = "/eventos/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamEventos() {
        return sseGateway.subscribe();
    }

    @PostMapping("/mesas/{mesaNumero}/llamar-mozo")
    public ResponseEntity<Map<String, Object>> llamarMozo(
            @PathVariable Integer mesaNumero,
            @RequestBody(required = false) Map<String, String> body,
            @RequestParam(defaultValue = "1") Long restauranteId) {
        String motivo = body != null ? body.get("motivo") : null;
        cajaUseCase.llamarMozo(mesaNumero, restauranteId, motivo);
        return ResponseEntity.ok(Map.of("ok", true, "mesaNumero", mesaNumero));
    }
}
