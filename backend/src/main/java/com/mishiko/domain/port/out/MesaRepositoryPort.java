package com.mishiko.domain.port.out;

import com.mishiko.domain.model.Mesa;

import java.util.List;
import java.util.Optional;

public interface MesaRepositoryPort {
    Mesa save(Mesa mesa);
    Optional<Mesa> findById(Long id);
    boolean existsById(Long id);
    void deleteById(Long id);
    List<Mesa> findByRestauranteIdOrderByNumeroAsc(Long restauranteId);
    boolean existsByRestauranteIdAndNumero(Long restauranteId, Integer numero);
    boolean existsByRestauranteIdAndNumeroAndIdNot(Long restauranteId, Integer numero, Long id);
    Optional<Mesa> buscarParaCrearPedido(Long id);
}
