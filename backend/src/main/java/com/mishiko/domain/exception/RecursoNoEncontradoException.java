package com.mishiko.domain.exception;

public class RecursoNoEncontradoException extends RuntimeException {
    public RecursoNoEncontradoException(String message) {
        super(message);
    }

    public RecursoNoEncontradoException(String resource, Long id) {
        super(resource + " no encontrado con id: " + id);
    }
}
