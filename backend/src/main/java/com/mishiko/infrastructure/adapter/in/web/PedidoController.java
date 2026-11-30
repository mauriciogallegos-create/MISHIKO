package com.mishiko.infrastructure.adapter.in.web;

import com.mishiko.domain.port.in.PedidoUseCase;
import com.mishiko.infrastructure.adapter.in.web.dto.ActualizarEstadoRequest;
import com.mishiko.infrastructure.adapter.in.web.dto.CrearPedidoRequest;
import com.mishiko.infrastructure.adapter.in.web.dto.PedidoResponse;
import com.mishiko.infrastructure.adapter.in.web.mapper.WebDtoMapper;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequiredArgsConstructor
public class PedidoController {

    private final PedidoUseCase pedidoUseCase;
    private final WebDtoMapper mapper;

    @PostMapping("/pedidos")
    public ResponseEntity<PedidoResponse> crearPedido(@Valid @RequestBody CrearPedidoRequest request) {
        var items = request.getItems().stream()
                .map(i -> new PedidoUseCase.ItemCommand(i.getProductoId(), i.getCantidad(), i.getObservaciones()))
                .collect(Collectors.toList());
        var command = new PedidoUseCase.CrearPedidoCommand(
                request.getMesaId(),
                request.getRestauranteId(),
                request.getSolicitudId(),
                request.getNombreCliente(),
                request.getObservaciones(),
                items
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toPedidoResponse(pedidoUseCase.crearPedido(command)));
    }

    @GetMapping("/pedidos/{id}")
    public ResponseEntity<PedidoResponse> getPedidoById(@PathVariable Long id) {
        return ResponseEntity.ok(mapper.toPedidoResponse(pedidoUseCase.getPedidoById(id)));
    }

    @GetMapping("/pedidos/numero/{numeroPedido}")
    public ResponseEntity<PedidoResponse> getPedidoByNumero(@PathVariable String numeroPedido) {
        return ResponseEntity.ok(mapper.toPedidoResponse(pedidoUseCase.getPedidoByNumero(numeroPedido)));
    }

    @PutMapping("/pedidos/{id}/estado")
    public ResponseEntity<PedidoResponse> actualizarEstado(
            @PathVariable Long id,
            @Valid @RequestBody ActualizarEstadoRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth != null ? auth.getName() : "sistema";
        var command = new PedidoUseCase.ActualizarEstadoCommand(request.getEstado(), request.getObservacion(), email);
        return ResponseEntity.ok(mapper.toPedidoResponse(pedidoUseCase.actualizarEstado(id, command)));
    }

    @GetMapping("/admin/pedidos")
    public ResponseEntity<List<PedidoResponse>> getPedidosByRestaurante(
            @RequestParam(defaultValue = "1") Long restauranteId) {
        return ResponseEntity.ok(pedidoUseCase.getPedidosByRestaurante(restauranteId)
                .stream().map(mapper::toPedidoResponse).collect(Collectors.toList()));
    }

    @GetMapping("/cocina/pedidos")
    public ResponseEntity<List<PedidoResponse>> getPedidosActivos() {
        return ResponseEntity.ok(pedidoUseCase.getPedidosActivos()
                .stream().map(mapper::toPedidoResponse).collect(Collectors.toList()));
    }
}
