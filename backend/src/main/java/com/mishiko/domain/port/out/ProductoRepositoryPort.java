package com.mishiko.domain.port.out;

import com.mishiko.domain.model.Producto;

import java.util.List;
import java.util.Optional;

public interface ProductoRepositoryPort {
    Producto save(Producto producto);
    Optional<Producto> findById(Long id);
    boolean existsById(Long id);
    void deleteById(Long id);
    List<Producto> findByRestauranteIdAndDisponibleTrue(Long restauranteId);
    List<Producto> findByDisponibleTrue();
    List<Producto> findByRestauranteIdAndNombreContainingIgnoreCase(Long restauranteId, String nombre);
    List<Producto> findByRestauranteId(Long restauranteId);
    List<Producto> findByRestauranteIdAndCategoriaActivaTrueOrderByOrdenDisplayAscIdAsc(Long restauranteId);
    boolean existsByCategoriaId(Long categoriaId);
}
