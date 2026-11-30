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
public class Mesa {
    private Long id;
    private Integer numero;
    private String descripcion;
    @Builder.Default
    private Integer capacidad = 4;
    @Builder.Default
    private Boolean disponible = true;
    private String codigoQr;
    private Restaurante restaurante;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public void alternarDisponibilidad() {
        this.disponible = !Boolean.TRUE.equals(this.disponible);
    }
}
