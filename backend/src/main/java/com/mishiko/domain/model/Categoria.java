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
public class Categoria {
    private Long id;
    private String nombre;
    private String descripcion;
    private String imagenUrl;
    @Builder.Default
    private Boolean activa = true;
    @Builder.Default
    private Integer ordenDisplay = 0;
    private Restaurante restaurante;
    @Builder.Default
    private long cantidadProductos = 0L;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public void alternarActiva() {
        this.activa = !Boolean.TRUE.equals(this.activa);
    }
}
