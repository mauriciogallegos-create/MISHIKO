package com.mishiko.domain.port.out;

public interface QrCodePort {
    byte[] generarQrPng(String contenido, int ancho, int alto);
}
