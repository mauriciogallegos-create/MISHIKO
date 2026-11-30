package com.mishiko.infrastructure.adapter.in.web;

import com.mishiko.domain.port.in.MesaUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequiredArgsConstructor
public class MesaQrController {

    private final MesaUseCase mesaUseCase;

    @GetMapping("/mesas/{id}/qr")
    public ResponseEntity<byte[]> generarQr(@PathVariable Long id) {
        String baseUrl = ServletUriComponentsBuilder.fromCurrentContextPath().build().toUriString();
        byte[] qrPng = mesaUseCase.generarQrMesa(id, baseUrl);
        return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG).body(qrPng);
    }
}
