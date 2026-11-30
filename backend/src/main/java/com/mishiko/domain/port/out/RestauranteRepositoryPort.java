package com.mishiko.domain.port.out;

import com.mishiko.domain.model.Restaurante;

import java.util.Optional;

public interface RestauranteRepositoryPort {
    Optional<Restaurante> findById(Long id);
}
