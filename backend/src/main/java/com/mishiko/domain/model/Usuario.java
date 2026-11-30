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
public class Usuario {
    private Long id;
    private String nombre;
    private String apellido;
    private String email;
    private String password;
    private String telefono;
    private String fotoUrl;
    @Builder.Default
    private Boolean activo = true;
    private Rol rol;
    private Restaurante restaurante;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
