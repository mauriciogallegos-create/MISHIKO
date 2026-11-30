package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.model.Comprobante;
import com.mishiko.domain.port.out.ComprobanteRepositoryPort;
import com.mishiko.infrastructure.adapter.out.persistence.entity.ComprobanteEntity;
import com.mishiko.infrastructure.adapter.out.persistence.mapper.PersistenceMapper;
import com.mishiko.infrastructure.adapter.out.persistence.repository.ComprobanteJpaRepository;
import com.mishiko.infrastructure.adapter.out.persistence.repository.PedidoJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
public class ComprobantePersistenceAdapter implements ComprobanteRepositoryPort {

    private final ComprobanteJpaRepository comprobanteJpaRepository;
    private final PedidoJpaRepository pedidoJpaRepository;
    private final PersistenceMapper mapper;

    @Override
    public Comprobante save(Comprobante comprobante) {
        ComprobanteEntity entity;
        if (comprobante.getId() != null) {
            entity = comprobanteJpaRepository.findById(comprobante.getId())
                    .orElseThrow(() -> new IllegalStateException("Comprobante no encontrado: " + comprobante.getId()));
        } else {
            entity = new ComprobanteEntity();
        }
        entity.setNumeroComprobante(comprobante.getNumeroComprobante());
        entity.setTipoComprobante(comprobante.getTipoComprobante());
        entity.setSubtotal(comprobante.getSubtotal());
        entity.setIgv(comprobante.getIgv());
        entity.setTotal(comprobante.getTotal());
        entity.setMetodoPago(comprobante.getMetodoPago());
        entity.setEstadoPedido(comprobante.getEstadoPedido());
        entity.setPdfUrl(comprobante.getPdfUrl());
        entity.setNombreCliente(comprobante.getNombreCliente());
        entity.setPedido(pedidoJpaRepository.getReferenceById(comprobante.getPedido().getId()));
        return mapper.toDomain(comprobanteJpaRepository.save(entity));
    }

    @Override
    public Optional<Comprobante> findByPedidoId(Long pedidoId) {
        return comprobanteJpaRepository.findByPedidoId(pedidoId).map(mapper::toDomain);
    }

    @Override
    public Long findMaxNumeroComprobante() {
        return comprobanteJpaRepository.findMaxNumeroComprobante();
    }
}
