package com.mishiko.domain.port.out;

import com.mishiko.domain.model.Categoria;

import java.util.List;
import java.util.Optional;

public interface CategoriaRepositoryPort {
    Categoria save(Categoria categoria);
    Optional<Categoria> findById(Long id);
    boolean existsById(Long id);
    void deleteById(Long id);
    List<Categoria> findByRestauranteIdAndActivaTrueOrderByOrdenDisplayAsc(Long restauranteId);
    List<Categoria> findByRestauranteIdOrderByOrdenDisplayAscIdAsc(Long restauranteId);
    boolean existsByRestauranteIdAndNombreIgnoreCase(Long restauranteId, String nombre);
    boolean existsByRestauranteIdAndNombreIgnoreCaseAndIdNot(Long restauranteId, String nombre, Long id);
}
