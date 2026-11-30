package com.mishiko.infrastructure.adapter.in.web;

import com.mishiko.domain.port.in.ProductoUseCase;
import com.mishiko.infrastructure.adapter.in.web.dto.CategoriaResponse;
import com.mishiko.infrastructure.adapter.in.web.dto.ProductoResponse;
import com.mishiko.infrastructure.adapter.in.web.mapper.WebDtoMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminProductoController {

    private final ProductoUseCase productoUseCase;
    private final WebDtoMapper mapper;

    public record CrearCategoria(
            @NotNull Long restauranteId,
            @NotBlank @Size(max = 100) String nombre,
            String descripcion,
            Integer ordenDisplay) {}

    @GetMapping("/categorias")
    public ResponseEntity<List<CategoriaResponse>> getCategorias(
            @RequestParam(defaultValue = "1") Long restauranteId) {
        return ResponseEntity.ok(productoUseCase.getAllCategoriasAdmin(restauranteId)
                .stream().map(mapper::toCategoriaResponse).collect(Collectors.toList()));
    }

    @PostMapping("/categorias")
    public ResponseEntity<CategoriaResponse> crearCategoria(@Valid @RequestBody CrearCategoria request) {
        var categoria = productoUseCase.crearCategoria(
                request.restauranteId(),
                request.nombre(),
                request.descripcion(),
                request.ordenDisplay());
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toCategoriaResponse(categoria));
    }

    @PutMapping("/categorias/{id}")
    public ResponseEntity<CategoriaResponse> actualizarCategoria(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(mapper.toCategoriaResponse(productoUseCase.actualizarCategoria(id, body)));
    }

    @PatchMapping("/categorias/{id}/toggle")
    public ResponseEntity<CategoriaResponse> toggleCategoria(@PathVariable Long id) {
        return ResponseEntity.ok(mapper.toCategoriaResponse(productoUseCase.toggleActivaCategoria(id)));
    }

    @DeleteMapping("/categorias/{id}")
    public ResponseEntity<Void> eliminarCategoria(@PathVariable Long id) {
        productoUseCase.eliminarCategoria(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/productos")
    public ResponseEntity<ProductoResponse> crearProducto(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toProductoResponse(productoUseCase.crearProducto(body)));
    }

    @PutMapping("/productos/{id}")
    public ResponseEntity<ProductoResponse> actualizarProducto(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(mapper.toProductoResponse(productoUseCase.actualizarProducto(id, body)));
    }

    @DeleteMapping("/productos/{id}")
    public ResponseEntity<Void> eliminarProducto(@PathVariable Long id) {
        productoUseCase.eliminarProducto(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/productos")
    public ResponseEntity<List<ProductoResponse>> getAllProductos(
            @RequestParam(defaultValue = "1") Long restauranteId) {
        return ResponseEntity.ok(productoUseCase.getTodosProductos(restauranteId)
                .stream().map(mapper::toProductoResponse).collect(Collectors.toList()));
    }
}
