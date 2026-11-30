package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.model.Mesa;
import com.mishiko.domain.port.out.MesaRepositoryPort;
import com.mishiko.infrastructure.adapter.out.persistence.entity.MesaEntity;
import com.mishiko.infrastructure.adapter.out.persistence.mapper.PersistenceMapper;
import com.mishiko.infrastructure.adapter.out.persistence.repository.MesaJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.RestauranteJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class MesaPersistenceAdapter implements MesaRepositoryPort {

    private final MesaJpaRepository mesaJpaRepository;
    private final RestauranteJpaRepository restauranteJpaRepository;
    private final PersistenceMapper mapper;

    @Override
    public Mesa save(Mesa mesa) {
        MesaEntity entity;
        if (mesa.getId() != null) {
            entity = mesaJpaRepository.findById(mesa.getId())
                    .orElseThrow(() -> new IllegalStateException("Mesa no encontrada: " + mesa.getId()));
        } else {
            entity = new MesaEntity();
        }
        entity.setNumero(mesa.getNumero());
        entity.setDescripcion(mesa.getDescripcion());
        entity.setCapacidad(mesa.getCapacidad());
        entity.setDisponible(mesa.getDisponible());
        entity.setCodigoQr(mesa.getCodigoQr());
        entity.setRestaurante(restauranteJpaRepository.getReferenceById(mesa.getRestaurante().getId()));
        return mapper.toDomain(mesaJpaRepository.save(entity));
    }

    @Override
    public Optional<Mesa> findById(Long id) {
        return mesaJpaRepository.findById(id).map(mapper::toDomain);
    }

    @Override
    public boolean existsById(Long id) {
        return mesaJpaRepository.existsById(id);
    }

    @Override
    public void deleteById(Long id) {
        mesaJpaRepository.deleteById(id);
    }

    @Override
    public List<Mesa> findByRestauranteIdOrderByNumeroAsc(Long restauranteId) {
        return mesaJpaRepository.findByRestauranteIdOrderByNumeroAsc(restauranteId)
                .stream().map(mapper::toDomain).collect(Collectors.toList());
    }

    @Override
    public boolean existsByRestauranteIdAndNumero(Long restauranteId, Integer numero) {
        return mesaJpaRepository.existsByRestauranteIdAndNumero(restauranteId, numero);
    }

    @Override
    public boolean existsByRestauranteIdAndNumeroAndIdNot(Long restauranteId, Integer numero, Long id) {
        return mesaJpaRepository.existsByRestauranteIdAndNumeroAndIdNot(restauranteId, numero, id);
    }

    @Override
    public Optional<Mesa> buscarParaCrearPedido(Long id) {
        return mesaJpaRepository.buscarParaCrearPedido(id).map(mapper::toDomain);
    }
}
