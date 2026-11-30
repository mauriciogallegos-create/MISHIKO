package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.model.Producto;
import com.mishiko.domain.port.out.ProductoRepositoryPort;
import com.mishiko.infrastructure.adapter.out.persistence.entity.ProductoEntity;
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
public class ProductoPersistenceAdapter implements ProductoRepositoryPort {

    private final ProductoJpaRepository productoJpaRepository;
    private final CategoriaJpaRepository categoriaJpaRepository;
    private final RestauranteJpaRepository restauranteJpaRepository;
    private final PersistenceMapper mapper;

    @Override
    public Producto save(Producto producto) {
        ProductoEntity entity;
        if (producto.getId() != null) {
            entity = productoJpaRepository.findById(producto.getId())
                    .orElseThrow(() -> new IllegalStateException("Producto no encontrado: " + producto.getId()));
        } else {
            entity = new ProductoEntity();
        }
        entity.setNombre(producto.getNombre());
        entity.setDescripcion(producto.getDescripcion());
        entity.setPrecio(producto.getPrecio());
        entity.setCosto(producto.getCosto());
        entity.setImagenUrl(producto.getImagenUrl());
        entity.setDisponible(producto.getDisponible());
        entity.setStockPorciones(producto.getStockPorciones());
        entity.setEstacion(producto.getEstacion());
        entity.setTiempoPreparacion(producto.getTiempoPreparacion());
        entity.setOrdenDisplay(producto.getOrdenDisplay());
        entity.setAlergenos(producto.getAlergenos());
        entity.setCategoria(categoriaJpaRepository.getReferenceById(producto.getCategoria().getId()));
        entity.setRestaurante(restauranteJpaRepository.getReferenceById(producto.getRestaurante().getId()));
        return mapper.toDomain(productoJpaRepository.save(entity));
    }

    @Override
    public Optional<Producto> findById(Long id) {
        return productoJpaRepository.findById(id).map(mapper::toDomain);
    }

    @Override
    public boolean existsById(Long id) {
        return productoJpaRepository.existsById(id);
    }

    @Override
    public void deleteById(Long id) {
        productoJpaRepository.deleteById(id);
    }

    @Override
    public List<Producto> findByRestauranteIdAndDisponibleTrue(Long restauranteId) {
        return productoJpaRepository.findByRestauranteIdAndDisponibleTrue(restauranteId)
                .stream().map(mapper::toDomain).collect(Collectors.toList());
    }

    @Override
    public List<Producto> findByDisponibleTrue() {
        return productoJpaRepository.findByDisponibleTrue()
                .stream().map(mapper::toDomain).collect(Collectors.toList());
    }

    @Override
    public List<Producto> findByRestauranteIdAndNombreContainingIgnoreCase(Long restauranteId, String nombre) {
        return productoJpaRepository.findByRestauranteIdAndNombreContainingIgnoreCase(restauranteId, nombre)
                .stream().map(mapper::toDomain).collect(Collectors.toList());
    }

    @Override
    public List<Producto> findByRestauranteId(Long restauranteId) {
        return productoJpaRepository.findByRestauranteId(restauranteId)
                .stream().map(mapper::toDomain).collect(Collectors.toList());
    }

    @Override
    public List<Producto> findByRestauranteIdAndCategoriaActivaTrueOrderByOrdenDisplayAscIdAsc(Long restauranteId) {
        return productoJpaRepository.findByRestauranteIdAndCategoriaActivaTrueOrderByOrdenDisplayAscIdAsc(restauranteId)
                .stream().map(mapper::toDomain).collect(Collectors.toList());
    }

    @Override
    public boolean existsByCategoriaId(Long categoriaId) {
        return productoJpaRepository.existsByCategoriaId(categoriaId);
    }
}
