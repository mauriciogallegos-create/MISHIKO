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
public class Restaurante {
    private Long id;
    private String nombre;
    private String descripcion;
    private String direccion;
    private String telefono;
    private String email;
    private String logoUrl;
    @Builder.Default
    private Boolean activo = true;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
