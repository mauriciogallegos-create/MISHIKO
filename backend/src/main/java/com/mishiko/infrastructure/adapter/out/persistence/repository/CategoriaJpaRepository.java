package com.mishiko.infrastructure.adapter.out.persistence.repository;

import com.mishiko.infrastructure.adapter.out.persistence.entity.CategoriaEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CategoriaJpaRepository extends JpaRepository<CategoriaEntity, Long> {
    List<CategoriaEntity> findByRestauranteIdAndActivaTrueOrderByOrdenDisplayAsc(Long restauranteId);
    List<CategoriaEntity> findByRestauranteIdOrderByOrdenDisplayAscIdAsc(Long restauranteId);
    List<CategoriaEntity> findByRestauranteId(Long restauranteId);
    boolean existsByRestauranteIdAndNombreIgnoreCase(Long restauranteId, String nombre);
    boolean existsByRestauranteIdAndNombreIgnoreCaseAndIdNot(Long restauranteId, String nombre, Long id);
}
