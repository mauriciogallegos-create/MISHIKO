package com.mishiko.application.usecase;

import com.mishiko.domain.exception.RecursoNoEncontradoException;
import com.mishiko.domain.exception.ReglaNegocioException;
import com.mishiko.domain.model.Mesa;
import com.mishiko.domain.model.Restaurante;
import com.mishiko.domain.port.in.MesaUseCase;
import com.mishiko.domain.port.out.MesaRepositoryPort;
import com.mishiko.domain.port.out.PedidoRepositoryPort;
import com.mishiko.domain.port.out.QrCodePort;
import com.mishiko.domain.port.out.RestauranteRepositoryPort;
import com.mishiko.domain.port.out.TransactionPort;

import java.util.List;
import java.util.Map;

public class MesaService implements MesaUseCase {

    private static final int QR_SIZE = 240;

    private final MesaRepositoryPort mesaRepository;
    private final RestauranteRepositoryPort restauranteRepository;
    private final PedidoRepositoryPort pedidoRepository;
    private final QrCodePort qrCodePort;
    private final TransactionPort transactionPort;

    public MesaService(
            MesaRepositoryPort mesaRepository,
            RestauranteRepositoryPort restauranteRepository,
            PedidoRepositoryPort pedidoRepository,
            QrCodePort qrCodePort,
            TransactionPort transactionPort) {
        this.mesaRepository = mesaRepository;
        this.restauranteRepository = restauranteRepository;
        this.pedidoRepository = pedidoRepository;
        this.qrCodePort = qrCodePort;
        this.transactionPort = transactionPort;
    }

    @Override
    public List<Mesa> getMesasByRestaurante(Long restauranteId) {
        return transactionPort.executeReadOnly(() ->
                mesaRepository.findByRestauranteIdOrderByNumeroAsc(restauranteId));
    }

    @Override
    public Mesa getMesaById(Long id) {
        return transactionPort.executeReadOnly(() ->
                mesaRepository.findById(id)
                        .orElseThrow(() -> new RecursoNoEncontradoException("Mesa", id)));
    }

    @Override
    public Mesa crearMesa(Map<String, Object> body) {
        return transactionPort.execute(() -> {
            Long restauranteId = Long.parseLong(body.getOrDefault("restauranteId", "1").toString());
            Integer numero = Integer.parseInt(body.get("numero").toString());
            String descripcion = body.containsKey("descripcion") && body.get("descripcion") != null
                    ? body.get("descripcion").toString().trim() : null;
            Integer capacidad = body.containsKey("capacidad") && body.get("capacidad") != null
                    ? Integer.parseInt(body.get("capacidad").toString()) : 4;
            Boolean disponible = !body.containsKey("disponible") || Boolean.parseBoolean(body.get("disponible").toString());

            Restaurante restaurante = restauranteRepository.findById(restauranteId)
                    .filter(r -> Boolean.TRUE.equals(r.getActivo()))
                    .orElseThrow(() -> new RecursoNoEncontradoException("Restaurante", restauranteId));

            if (mesaRepository.existsByRestauranteIdAndNumero(restauranteId, numero)) {
                throw new ReglaNegocioException("Ya existe una mesa con el número " + numero);
            }

            Mesa mesa = Mesa.builder()
                    .numero(numero)
                    .descripcion(descripcion)
                    .capacidad(capacidad)
                    .disponible(disponible)
                    .codigoQr("/api/mesas/" + numero + "/qr")
                    .restaurante(restaurante)
                    .build();

            return mesaRepository.save(mesa);
        });
    }

    @Override
    public Mesa actualizarMesa(Long id, Map<String, Object> body) {
        return transactionPort.execute(() -> {
            Mesa mesa = mesaRepository.findById(id)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Mesa", id));

            if (body.containsKey("numero")) {
                Integer nuevoNumero = Integer.parseInt(body.get("numero").toString());
                if (mesaRepository.existsByRestauranteIdAndNumeroAndIdNot(
                        mesa.getRestaurante().getId(), nuevoNumero, id)) {
                    throw new ReglaNegocioException("Ya existe otra mesa con el número " + nuevoNumero);
                }
                mesa.setNumero(nuevoNumero);
            }
            if (body.containsKey("descripcion")) {
                mesa.setDescripcion(body.get("descripcion") != null
                        ? body.get("descripcion").toString().trim() : null);
            }
            if (body.containsKey("capacidad")) {
                mesa.setCapacidad(Integer.parseInt(body.get("capacidad").toString()));
            }
            if (body.containsKey("disponible")) {
                mesa.setDisponible(Boolean.parseBoolean(body.get("disponible").toString()));
            }

            return mesaRepository.save(mesa);
        });
    }

    @Override
    public Mesa toggleDisponibilidad(Long id) {
        return transactionPort.execute(() -> {
            Mesa mesa = mesaRepository.findById(id)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Mesa", id));
            mesa.alternarDisponibilidad();
            return mesaRepository.save(mesa);
        });
    }

    @Override
    public void eliminarMesa(Long id) {
        transactionPort.executeVoid(() -> {
            if (!mesaRepository.existsById(id)) {
                throw new RecursoNoEncontradoException("Mesa", id);
            }
            if (pedidoRepository.existsByMesaId(id)) {
                throw new ReglaNegocioException("No se puede eliminar la mesa porque tiene pedidos registrados. Puedes marcarla como 'No disponible'.");
            }
            mesaRepository.deleteById(id);
        });
    }

    @Override
    public byte[] generarQrMesa(Long id, String baseContextUrl) {
        Mesa mesa = transactionPort.executeReadOnly(() ->
                mesaRepository.findById(id)
                        .filter(m -> Boolean.TRUE.equals(m.getDisponible())
                                && m.getRestaurante() != null
                                && Boolean.TRUE.equals(m.getRestaurante().getActivo()))
                        .orElseThrow(() -> new RecursoNoEncontradoException("Mesa", id)));

        String base = baseContextUrl.endsWith("/")
                ? baseContextUrl.substring(0, baseContextUrl.length() - 1)
                : baseContextUrl;
        String menuUrl = base + "/menu.html?restauranteId=" + mesa.getRestaurante().getId()
                + "&mesa=" + mesa.getNumero()
                + "&mesaId=" + mesa.getId();

        return qrCodePort.generarQrPng(menuUrl, QR_SIZE, QR_SIZE);
    }
}
