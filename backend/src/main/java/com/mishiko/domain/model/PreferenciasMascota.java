package com.mishiko.domain.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PreferenciasMascota {
    private Long id;
    @Builder.Default
    private String nombreMascota = "Michi";
    @Builder.Default
    private String colorPelaje = "naranja";
    private String vozSeleccionada;
    @Builder.Default
    private BigDecimal volumen = new BigDecimal("1.0");
    @Builder.Default
    private Boolean vozActiva = true;
    @Builder.Default
    private Boolean mostrarMascota = true;
    private Usuario usuario;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
