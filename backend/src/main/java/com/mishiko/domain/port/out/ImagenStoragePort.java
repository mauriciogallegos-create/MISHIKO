package com.mishiko.domain.port.out;

import java.io.InputStream;

public interface ImagenStoragePort {
    String guardarImagenPng(InputStream contenido);
}
