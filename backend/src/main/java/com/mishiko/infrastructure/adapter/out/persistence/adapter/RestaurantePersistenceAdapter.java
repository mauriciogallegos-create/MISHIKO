package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.model.Restaurante;
import com.mishiko.domain.port.out.RestauranteRepositoryPort;
import com.mishiko.infrastructure.adapter.out.persistence.mapper.PersistenceMapper;
import com.mishiko.infrastructure.adapter.out.persistence.repository.RestauranteJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
public class RestaurantePersistenceAdapter implements RestauranteRepositoryPort {

    private final RestauranteJpaRepository restauranteJpaRepository;
    private final PersistenceMapper mapper;

    @Override
    public Optional<Restaurante> findById(Long id) {
        return restauranteJpaRepository.findById(id).map(mapper::toDomain);
    }
}
