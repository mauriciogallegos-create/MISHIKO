package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.model.Categoria;
import com.mishiko.domain.port.out.CategoriaRepositoryPort;
import com.mishiko.infrastructure.adapter.out.persistence.entity.CategoriaEntity;
import com.mishiko.infrastructure.adapter.out.persistence.mapper.PersistenceMapper;
import com.mishiko.infrastructure.adapter.out.persistence.repository.CategoriaJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.ProductoJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.RestauranteJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class CategoriaPersistenceAdapter implements CategoriaRepositoryPort {

    private final CategoriaJpaRepository categoriaJpaRepository;
    private final ProductoJpaRepository productoJpaRepository;
    private final RestauranteJpaRepository restauranteJpaRepository;
    private final PersistenceMapper mapper;

    @Override
    public Categoria save(Categoria categoria) {
        CategoriaEntity entity;
        if (categoria.getId() != null) {
            entity = categoriaJpaRepository.findById(categoria.getId())
                    .orElseThrow(() -> new IllegalStateException("Categoría no encontrada: " + categoria.getId()));
        } else {
            entity = new CategoriaEntity();
        }
        entity.setNombre(categoria.getNombre());
        entity.setDescripcion(categoria.getDescripcion());
        entity.setImagenUrl(categoria.getImagenUrl());
        entity.setActiva(categoria.getActiva());
        entity.setOrdenDisplay(categoria.getOrdenDisplay());
        entity.setRestaurante(restauranteJpaRepository.getReferenceById(categoria.getRestaurante().getId()));
        CategoriaEntity saved = categoriaJpaRepository.save(entity);
        return toDomainWithCount(saved);
    }

    @Override
    public Optional<Categoria> findById(Long id) {
        return categoriaJpaRepository.findById(id).map(this::toDomainWithCount);
    }

    @Override
    public boolean existsById(Long id) {
        return categoriaJpaRepository.existsById(id);
    }

    @Override
    public void deleteById(Long id) {
        categoriaJpaRepository.deleteById(id);
    }

    @Override
    public List<Categoria> findByRestauranteIdAndActivaTrueOrderByOrdenDisplayAsc(Long restauranteId) {
        return categoriaJpaRepository.findByRestauranteIdAndActivaTrueOrderByOrdenDisplayAsc(restauranteId)
                .stream().map(this::toDomainWithCount).collect(Collectors.toList());
    }

    @Override
    public List<Categoria> findByRestauranteIdOrderByOrdenDisplayAscIdAsc(Long restauranteId) {
        return categoriaJpaRepository.findByRestauranteIdOrderByOrdenDisplayAscIdAsc(restauranteId)
                .stream().map(this::toDomainWithCount).collect(Collectors.toList());
    }

    @Override
    public boolean existsByRestauranteIdAndNombreIgnoreCase(Long restauranteId, String nombre) {
        return categoriaJpaRepository.existsByRestauranteIdAndNombreIgnoreCase(restauranteId, nombre);
    }

    @Override
    public boolean existsByRestauranteIdAndNombreIgnoreCaseAndIdNot(Long restauranteId, String nombre, Long id) {
        return categoriaJpaRepository.existsByRestauranteIdAndNombreIgnoreCaseAndIdNot(restauranteId, nombre, id);
    }

    private Categoria toDomainWithCount(CategoriaEntity entity) {
        long count = productoJpaRepository.countByCategoriaIdAndDisponibleTrue(entity.getId());
        return mapper.toDomain(entity, count);
    }
}
