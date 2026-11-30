package com.mishiko.infrastructure.adapter.out.persistence.repository;

import com.mishiko.infrastructure.adapter.out.persistence.entity.ProductoEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductoJpaRepository extends JpaRepository<ProductoEntity, Long> {
    List<ProductoEntity> findByRestauranteIdAndDisponibleTrue(Long restauranteId);
    List<ProductoEntity> findByDisponibleTrue();
    List<ProductoEntity> findByCategoriaId(Long categoriaId);
    List<ProductoEntity> findByRestauranteIdAndNombreContainingIgnoreCase(Long restauranteId, String nombre);
    List<ProductoEntity> findByRestauranteId(Long restauranteId);
    List<ProductoEntity> findByRestauranteIdAndCategoriaActivaTrueOrderByOrdenDisplayAscIdAsc(Long restauranteId);
    boolean existsByCategoriaId(Long categoriaId);
    long countByCategoriaId(Long categoriaId);
    long countByCategoriaIdAndDisponibleTrue(Long categoriaId);
}
