package com.mishiko.infrastructure.adapter.out.storage;

import com.mishiko.domain.exception.ReglaNegocioException;
import com.mishiko.domain.port.out.ImagenStoragePort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;
import java.util.UUID;

@Component
public class LocalImagenStorageAdapter implements ImagenStoragePort {

    private static final long MAX_PIXELES = 12_000_000;

    private final Path carpetaSubidas;

    public LocalImagenStorageAdapter(@Value("${mishiko.upload.dir}") String carpetaSubidas) {
        this.carpetaSubidas = Path.of(carpetaSubidas).toAbsolutePath().normalize();
    }

    @Override
    public String guardarImagenPng(InputStream contenido) {
        try {
            BufferedImage imagen = leerImagen(contenido);
            Files.createDirectories(carpetaSubidas);
            String nombre = UUID.randomUUID() + ".png";
            Path destino = carpetaSubidas.resolve(nombre);
            try {
                if (!ImageIO.write(imagen, "png", destino.toFile())) {
                    throw new IOException("No se pudo guardar la foto");
                }
            } catch (IOException e) {
                Files.deleteIfExists(destino);
                throw e;
            }
            return "/uploads/" + nombre;
        } catch (IOException e) {
            throw new RuntimeException("No se pudo almacenar la imagen", e);
        }
    }

    private BufferedImage leerImagen(InputStream contenido) {
        try (ImageInputStream imagen = ImageIO.createImageInputStream(contenido)) {
            Iterator<ImageReader> lectores = ImageIO.getImageReaders(imagen);
            if (!lectores.hasNext()) {
                throw new ReglaNegocioException("Selecciona una imagen PNG o JPEG válida");
            }
            ImageReader lector = lectores.next();
            try {
                String formato = lector.getFormatName();
                if (!"PNG".equalsIgnoreCase(formato) && !"JPEG".equalsIgnoreCase(formato)) {
                    throw new ReglaNegocioException("Selecciona una imagen PNG o JPEG válida");
                }
                lector.setInput(imagen, true, true);
                long pixeles = (long) lector.getWidth(0) * lector.getHeight(0);
                if (pixeles > MAX_PIXELES) {
                    throw new ReglaNegocioException("La foto no puede superar los 12 megapíxeles");
                }
                return lector.read(0);
            } finally {
                lector.dispose();
            }
        } catch (IOException e) {
            throw new ReglaNegocioException("No se pudo leer la foto");
        }
    }
}
