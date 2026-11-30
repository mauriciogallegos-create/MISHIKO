package com.mishiko.domain.port.in;

import java.io.InputStream;

public interface ProductoImagenUseCase {

    String subirImagen(InputStream contenido, long sizeBytes, boolean vacio);
}
