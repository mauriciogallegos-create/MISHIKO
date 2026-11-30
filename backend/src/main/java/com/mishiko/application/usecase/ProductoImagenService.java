package com.mishiko.application.usecase;

import com.mishiko.domain.exception.ReglaNegocioException;
import com.mishiko.domain.port.in.ProductoImagenUseCase;
import com.mishiko.domain.port.out.ImagenStoragePort;

import java.io.InputStream;

public class ProductoImagenService implements ProductoImagenUseCase {

    private static final long MAX_BYTES = 5L * 1024 * 1024;

    private final ImagenStoragePort imagenStoragePort;

    public ProductoImagenService(ImagenStoragePort imagenStoragePort) {
        this.imagenStoragePort = imagenStoragePort;
    }

    @Override
    public String subirImagen(InputStream contenido, long sizeBytes, boolean vacio) {
        if (vacio || sizeBytes > MAX_BYTES) {
            throw new ReglaNegocioException("La foto debe tener un tamaño de hasta 5 MB");
        }
        return imagenStoragePort.guardarImagenPng(contenido);
    }
}
