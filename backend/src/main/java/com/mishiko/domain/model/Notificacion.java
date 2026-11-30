package com.mishiko.domain.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Notificacion {
    private Long id;
    private String titulo;
    private String mensaje;
    private String tipo;
    @Builder.Default
    private Boolean leida = false;
    private Long referenciaId;
    private String referenciaTipo;
    private Usuario usuario;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
