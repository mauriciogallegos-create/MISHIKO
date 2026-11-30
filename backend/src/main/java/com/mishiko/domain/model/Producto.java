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
public class Producto {
    private Long id;
    private String nombre;
    private String descripcion;
    private BigDecimal precio;
    private BigDecimal costo;
    private String imagenUrl;
    @Builder.Default
    private Boolean disponible = true;
    private Integer stockPorciones;
    private String estacion;
    private Integer tiempoPreparacion;
    @Builder.Default
    private Integer ordenDisplay = 0;
    private String alergenos;
    private Categoria categoria;
    private Restaurante restaurante;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public boolean descontarStock(int cantidad) {
        if (this.stockPorciones == null) {
            return false;
        }
        if (cantidad <= 0) {
            return false;
        }
        if (this.stockPorciones < cantidad) {
            throw new com.mishiko.domain.exception.ReglaNegocioException(
                    "Stock insuficiente para '" + this.nombre + "' (quedan " + this.stockPorciones + ")");
        }
        this.stockPorciones = this.stockPorciones - cantidad;
        if (this.stockPorciones == 0) {
            this.disponible = false;
        }
        return true;
    }
}
