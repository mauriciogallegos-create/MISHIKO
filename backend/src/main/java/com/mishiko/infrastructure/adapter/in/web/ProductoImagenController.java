package com.mishiko.infrastructure.adapter.in.web;

import com.mishiko.domain.port.in.ProductoImagenUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class ProductoImagenController {

    private final ProductoImagenUseCase productoImagenUseCase;

    @PostMapping("/admin/productos/imagen")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> subirImagen(@RequestParam MultipartFile archivo) throws IOException {
        try (InputStream contenido = archivo.getInputStream()) {
            String imagenUrl = productoImagenUseCase.subirImagen(contenido, archivo.getSize(), archivo.isEmpty());
            return Map.of("imagenUrl", imagenUrl);
        }
    }
}
